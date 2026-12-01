import { supabaseAdmin, SHOP_ID } from '../../../lib/serverAuth';
import { requireRole, audit, LOGIN_DOMAIN, PASS_SUFFIX } from '../../../lib/staff';
import { MODULE_KEYS, ROLES as ROLE_INFO, effectiveModules } from '../../../lib/modules';
import { validPin, hashPin } from '../../../lib/staffPin';

const USERNAME = /^[a-z0-9._!-]{3,30}$/;
const pinFields = (pin) => pin ? { pin_hash: hashPin(pin), pin_len: String(pin).length, pin_fails: 0, pin_block_until: null } : { pin_hash: null, pin_len: null, pin_fails: 0, pin_block_until: null };

const ROLES = Object.keys(ROLE_INFO);
// Partners and salesmen use the main app, so they need shop membership; agents don't.
const inApp = (role) => role !== 'agent';
const cleanModules = (m) => Array.isArray(m) ? MODULE_KEYS.filter(k => m.includes(k)) : null;
const setMembership = async (uid, on) => on
  ? supabaseAdmin.from('shop_members').upsert({ shop_id: SHOP_ID, user_id: uid })
  : supabaseAdmin.from('shop_members').delete().eq('shop_id', SHOP_ID).eq('user_id', uid);
const BAN = '876000h'; // ~100 years: Supabase's way to disable a login

// Owner-only: staff logins. A salesman is a shop member (uses the main app); an
// agent is not, and only reaches the recovery endpoints.
export default async function handler(req, res) {
  const me = await requireRole(req, res, ['owner']);
  if (!me) return;

  if (req.method === 'GET') {
    const { data, error } = await supabaseAdmin.from('shop_staff').select('user_id, username, name, role, active, created_at, modules, pin_len, staff_id')
      .eq('shop_id', SHOP_ID).order('created_at');
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ staff: (data || []).map(({ pin_len, ...s }) => ({ ...s, hasPin: !!pin_len, modules: effectiveModules(s.role, s.modules) })) });
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const b = req.body || {};
  if (b.action === 'create') {
    const username = String(b.username || '').trim().toLowerCase();
    const name = String(b.name || '').trim();
    if (!USERNAME.test(username)) return res.status(400).json({ error: 'Username: 3–30 letters/numbers, no spaces' });
    if (b.pin && !validPin(b.pin)) return res.status(400).json({ error: 'PIN: 4 to 6 digits' });
    if (!name) return res.status(400).json({ error: 'Name required' });
    if (!ROLES.includes(b.role)) return res.status(400).json({ error: 'Pick a role' });
    if (String(b.password || '').length < 4) return res.status(400).json({ error: 'Password: at least 4 characters' });
    const { data: created, error } = await supabaseAdmin.auth.admin.createUser({
      email: username + LOGIN_DOMAIN, password: b.password + PASS_SUFFIX, email_confirm: true,
    });
    if (error) return res.status(400).json({ error: /already/i.test(error.message) ? 'That username is taken' : error.message });
    const uid = created.user.id;
    const modules = b.role === 'agent' ? null : cleanModules(b.modules);
    const { error: e2 } = await supabaseAdmin.from('shop_staff').insert({ user_id: uid, shop_id: SHOP_ID, username, name, role: b.role, active: true, modules, staff_id: b.staffId ? String(b.staffId) : null, ...pinFields(b.pin) });
    if (e2) { await supabaseAdmin.auth.admin.deleteUser(uid); return res.status(500).json({ error: e2.message }); }
    if (inApp(b.role)) await setMembership(uid, true);
    await audit(me, [{ action: 'staff-create', entity: 'login', entity_id: username, summary: `Created ${b.role} login "${username}" for ${name}` + (modules ? ` with ${modules.length} modules` : '') }]);
    return res.json({ ok: true });
  }

  const { data: st } = await supabaseAdmin.from('shop_staff').select('*').eq('user_id', b.userId || '').eq('shop_id', SHOP_ID).maybeSingle();
  if (!st) return res.status(404).json({ error: 'Staff login not found' });

  if (b.action === 'disable' || b.action === 'enable') {
    const on = b.action === 'enable';
    await supabaseAdmin.auth.admin.updateUserById(st.user_id, { ban_duration: on ? 'none' : BAN });
    await supabaseAdmin.from('shop_staff').update({ active: on }).eq('user_id', st.user_id);
    if (inApp(st.role)) await setMembership(st.user_id, on);
    await audit(me, [{ action: 'staff-' + b.action, entity: 'login', entity_id: st.username, summary: `${on ? 'Enabled' : 'Disabled'} login "${st.username}" (${st.name})` }]);
    return res.json({ ok: true });
  }
  if (b.action === 'access') {
    if (!ROLES.includes(b.role)) return res.status(400).json({ error: 'Pick a role' });
    const modules = b.role === 'agent' ? null : cleanModules(b.modules);
    const { error } = await supabaseAdmin.from('shop_staff').update({ role: b.role, modules }).eq('user_id', st.user_id);
    if (error) return res.status(500).json({ error: error.message });
    if (st.active && inApp(b.role) !== inApp(st.role)) await setMembership(st.user_id, inApp(b.role));
    await audit(me, [{ action: 'staff-access', entity: 'login', entity_id: st.username, summary: `Set "${st.username}" to ${b.role}` + (modules ? `: ${modules.join(', ') || 'no modules'}` : '') }]);
    return res.json({ ok: true });
  }
  if (b.action === 'link') {
    const { error } = await supabaseAdmin.from('shop_staff').update({ staff_id: b.staffId ? String(b.staffId) : null, ...(b.name ? { name: String(b.name).trim() } : {}) }).eq('user_id', st.user_id);
    if (error) return res.status(500).json({ error: error.message });
    return res.json({ ok: true });
  }
  if (b.action === 'pin') {
    if (b.pin && !validPin(b.pin)) return res.status(400).json({ error: 'PIN: 4 to 6 digits' });
    const { error } = await supabaseAdmin.from('shop_staff').update(pinFields(b.pin)).eq('user_id', st.user_id);
    if (error) return res.status(500).json({ error: error.message });
    await audit(me, [{ action: 'staff-pin', entity: 'login', entity_id: st.username, summary: b.pin ? `Set PIN for "${st.username}"` : `Removed PIN for "${st.username}"` }]);
    return res.json({ ok: true });
  }
  if (b.action === 'username') {
    const username = String(b.username || '').trim().toLowerCase();
    if (!USERNAME.test(username)) return res.status(400).json({ error: 'Username: 3–30 letters/numbers, no spaces' });
    if (username === st.username) return res.json({ ok: true });
    const { error } = await supabaseAdmin.auth.admin.updateUserById(st.user_id, { email: username + LOGIN_DOMAIN, email_confirm: true });
    if (error) return res.status(400).json({ error: /already|registered|exists/i.test(error.message) ? 'That username is taken' : error.message });
    const { error: e2 } = await supabaseAdmin.from('shop_staff').update({ username }).eq('user_id', st.user_id);
    if (e2) return res.status(500).json({ error: e2.message });
    await audit(me, [{ action: 'staff-username', entity: 'login', entity_id: username, summary: `Renamed login "${st.username}" to "${username}"` }]);
    return res.json({ ok: true });
  }
  if (b.action === 'password') {
    if (String(b.password || '').length < 4) return res.status(400).json({ error: 'Password: at least 4 characters' });
    const { error } = await supabaseAdmin.auth.admin.updateUserById(st.user_id, { password: b.password + PASS_SUFFIX });
    if (error) return res.status(500).json({ error: error.message });
    await audit(me, [{ action: 'staff-password', entity: 'login', entity_id: st.username, summary: `Reset password for "${st.username}"` }]);
    return res.json({ ok: true });
  }
  res.status(400).json({ error: 'unknown action' });
}
