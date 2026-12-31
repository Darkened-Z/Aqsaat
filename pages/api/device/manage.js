import { supabaseAdmin, SHOP_ID } from '../../../lib/serverAuth';
import { requireModule } from '../../../lib/staff';
import { evaluate, lockedWithoutDues, unlockCode, UNLOCK_CODE_KINDS, LATEST_APP_VERSION } from '../../../lib/deviceLock';
import { pokeDevices } from '../../../lib/fcm';
import { SIM_MODES, simLabels, cleanSimNumber, simChanged } from '../../../lib/simLock';
import { newCommand, pending } from '../../../lib/deviceCommands';
import { lockCoverage } from '../../../lib/lockCoverage';
import { lockBillMonth } from '../../../lib/closing';
import { checkinMinutes } from '../../../lib/lockPro';

// Owner-only. GET lists devices with live status + today's unlock code.
// POST applies an action to one device.
export default async function handler(req, res) {
  const me = await requireModule(req, res, 'devices');
  if (!me) return;

  if (req.method === 'GET' && req.query.history) {
    const { data } = await supabaseAdmin.from('device_locations').select('at, lat, lng, acc')
      .eq('device_id', String(req.query.history)).order('at', { ascending: false }).limit(300);
    return res.json({ points: data || [] });
  }
  if (req.method === 'GET') {
    const { data: devices } = await supabaseAdmin
      .from('devices').select('*').eq('shop_id', SHOP_ID).order('created_at', { ascending: false });
    const { data: shop } = await supabaseAdmin.from('shops').select('data').eq('id', SHOP_ID).single();
    const d = (shop && shop.data) || {};
    const custName = id => (d.customers || []).find(c => c.id === id)?.name || '';
    const planLabel = id => { const p = (d.plans || []).find(x => x.id === id); return p ? (p.voucherNo || p.id) : ''; };

    const list = (devices || []).map(dev => ({
      id: dev.id, label: dev.label, status: dev.status, lockMode: dev.lock_mode,
      customer: custName(dev.customer_id), plan: planLabel(dev.plan_id),
      lastCheckin: dev.last_checkin, lastAction: dev.last_action,
      current: evaluate(dev, d).action, noDues: lockedWithoutDues(dev, d),
      unlockCode: unlockCode(dev.secret),
      unlockCodes: UNLOCK_CODE_KINDS.map(([k, label]) => ({ label, code: unlockCode(dev.secret, undefined, k) })),
      unlockUntil: dev.unlock_until && Date.parse(dev.unlock_until) > Date.now() ? dev.unlock_until : null,
      lat: dev.last_lat, lng: dev.last_lng, locAcc: dev.last_loc_acc, locAt: dev.last_loc_at,
      callMode: dev.call_mode || 'open', allowNumber: dev.allow_number || '',
      created: dev.created_at, claimed: dev.claimed,
      billMonth: lockBillMonth(dev.created_at, (d.plans || []).find(x => x.id === dev.plan_id), (d.settings || {}).closings),
      planId: dev.plan_id, customerId: dev.customer_id, planHidden: !!dev.plan_hidden,
      appVersion: dev.app_version, locPerm: dev.loc_perm, instant: !!dev.push_token,
      simMode: dev.sim_mode || 'lock', simBaseline: dev.sim_baseline || [], simCurrent: dev.sim_current || null,
      simChangedAt: dev.sim_changed_at,
      // Truth from the stored report, not only the timestamp: a change is pending
      // whenever the SIM in the phone now doesn't match the registered one.
      simMismatch: simChanged(dev.sim_baseline, dev.sim_current) === true,
      checkinMins: checkinMinutes(dev),
      simLabels: dev.sim_labels || {}, info: dev.device_info || null, infoAt: dev.info_at, commands: dev.commands || [],
    }));
    return res.json({ devices: list, latestVersion: LATEST_APP_VERSION, coverage: lockCoverage(d, devices || []) });
  }

  if (req.method === 'POST') {
    // Lock/unlock/release/delete: owner or a partner given Device Lock, never a salesman.
    if (!['owner', 'system', 'partner'].includes(me.role)) return res.status(403).json({ error: 'Owner only' });
    const { deviceId, action, value } = req.body || {};
    if (!deviceId || !action) return res.status(400).json({ error: 'deviceId and action required' });
    if (action === 'rename') {
      const { error } = await supabaseAdmin.from('devices')
        .update({ label: String(value || '').trim() || null })
        .eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true });
    }
    if (action === 'checkin') {
      const [r] = await pokeDevices({ deviceId });
      const res2 = r ? r.res : 'no-token';
      if (res2 !== 'sent') return res.status(409).json({ error: res2 === 'disabled' ? 'Instant push is not set up on the server.' : 'This phone has no instant-push link (old app or no Google services). It checks in on its own schedule; or open Device Lock on the phone and tap Check now.' });
      return res.json({ ok: true });
    }
    if (action === 'simmode') {
      if (!SIM_MODES.includes(value)) return res.status(400).json({ error: 'mode must be lock, alert or off' });
      const { error } = await supabaseAdmin.from('devices').update({ sim_mode: value }).eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true, push: await pokeDevices({ deviceId }) });
    }
    if (action === 'command' || action === 'uncommand') {
      const { data: dev } = await supabaseAdmin.from('devices').select('commands').eq('id', deviceId).eq('shop_id', SHOP_ID).single();
      if (!dev) return res.status(404).json({ error: 'unknown device' });
      let commands;
      if (action === 'uncommand') commands = pending(dev.commands, [value]);
      else {
        const { cmd, error } = newCommand(value && value.op, value && value.arg);
        if (error) return res.status(400).json({ error });
        commands = [...pending(dev.commands, []), cmd].slice(-10);
      }
      const { error } = await supabaseAdmin.from('devices').update({ commands }).eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true, push: action === 'command' ? await pokeDevices({ deviceId }) : [] });
    }
    if (action === 'simnumber') {
      const iccid = String((value && value.iccid) || '');
      const number = cleanSimNumber(value && value.number);
      if (number === null) return res.status(400).json({ error: 'Enter a Pakistani mobile number like 03XXXXXXXXX' });
      const { data: dev } = await supabaseAdmin.from('devices').select('sim_labels').eq('id', deviceId).eq('shop_id', SHOP_ID).single();
      if (!dev) return res.status(404).json({ error: 'unknown device' });
      const labels = { ...(dev.sim_labels || {}) };
      if (!labels[iccid]) return res.status(404).json({ error: 'unknown SIM' });
      labels[iccid] = { ...labels[iccid], number };
      const { error } = await supabaseAdmin.from('devices').update({ sim_labels: labels }).eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true });
    }
    if (action === 'simaccept') {
      // Register the SIM(s) in the phone now as its own (customer changed number with the shop's OK).
      const { data: dev } = await supabaseAdmin.from('devices').select('sim_current, sim_labels').eq('id', deviceId).eq('shop_id', SHOP_ID).single();
      const cur = dev && dev.sim_current;
      if (!cur || !cur.readable || !(cur.iccids || []).length) return res.status(409).json({ error: 'The phone has not reported a readable SIM yet. Wait for it to check in with the new SIM inserted.' });
      const { error } = await supabaseAdmin.from('devices').update({ sim_baseline: cur.iccids, sim_changed_at: null, sim_labels: simLabels(dev.sim_labels, cur) }).eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true, push: await pokeDevices({ deviceId }) });
    }
    if (action === 'planhidden') {
      const { error } = await supabaseAdmin.from('devices').update({ plan_hidden: !!value }).eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true, push: await pokeDevices({ deviceId }) });
    }
    if (action === 'callshop') {
      const num = String(value || '').trim();
      const { error } = await supabaseAdmin.from('devices')
        .update({ call_mode: 'shop_only', allow_number: num || null })
        .eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true, push: await pokeDevices({ deviceId }) });
    }
    const mins = { 30: 30, 120: 120, 4320: 4320 }[value];
    const patch = {
      lock:     { lock_mode: 'force_lock', unlock_until: null },
      unlock:   { lock_mode: 'force_unlock', unlock_until: null },
      auto:     { lock_mode: 'auto', unlock_until: null },
      unlockfor: mins ? { lock_mode: 'auto', unlock_until: new Date(Date.now() + mins * 60000).toISOString() } : null,
      lost:     { status: 'lost', unlock_until: null },
      release:  { status: 'released', lock_mode: 'force_unlock', call_mode: 'open' },
      active:   { status: 'active', lock_mode: 'auto' },
      delete:   { status: 'deleted' },   // soft delete; restore via 'active'
      callopen: { call_mode: 'open' },
    }[action];
    if (action === 'purge') {
      const { error } = await supabaseAdmin.from('devices').delete().eq('id', deviceId).eq('shop_id', SHOP_ID);
      if (error) return res.status(500).json({ error: error.message });
      return res.json({ ok: true });
    }
    if (!patch) return res.status(400).json({ error: 'unknown action' });
    if (action === 'delete') {
      // A claimed phone that hasn't run its release would stay managed and then
      // offline-lock once the server starts rejecting it.
      const { data: dev } = await supabaseAdmin.from('devices').select('claimed, last_action')
        .eq('id', deviceId).eq('shop_id', SHOP_ID).single();
      if (dev && dev.claimed && dev.last_action !== 'release') {
        return res.status(409).json({ error: 'Release this phone first and wait for it to check in before deleting.' });
      }
    }
    const { error } = await supabaseAdmin.from('devices').update(patch).eq('id', deviceId).eq('shop_id', SHOP_ID);
    if (error) return res.status(500).json({ error: error.message });
    // Deleted phones are rejected at check-in, so waking them is pointless.
    const push = action === 'delete' ? [] : await pokeDevices({ deviceId });
    return res.json({ ok: true, push });
  }

  res.status(405).json({ error: 'Method not allowed' });
}
