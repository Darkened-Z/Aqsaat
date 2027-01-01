import crypto from 'crypto';
import { supabaseAdmin, SHOP_ID } from './serverAuth';
import { buildQueue, config, pkDate, pkMobile } from './waAutomation';

const LIVE_MS = 2 * 60000;       // the bot polls every 30 s
const BUILD_MS = 15 * 60000;
const STALE_MS = 3 * 3600000;    // "due today" must not go out tomorrow
const STUCK_MS = 15 * 60000;
const BATCH = 5;
const REPEAT_MS = 10 * 60000;

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const must = r => { if (r.error) throw new Error(r.error.message); return r.data; };
const bots = () => supabaseAdmin.from('wa_bot');
const msgs = () => supabaseAdmin.from('wa_messages');
const ago = (now, ms) => new Date(now - ms).toISOString();

export async function newToken() {
  const token = crypto.randomBytes(24).toString('hex');
  must(await bots().upsert({ shop_id: SHOP_ID, token_hash: sha(token), status: 'new', qr: null, seen_at: null, logout: false }));
  return token;
}

export async function botByToken(token) {
  if (!token) return null;
  return must(await bots().select('*').eq('shop_id', SHOP_ID).eq('token_hash', sha(token)).maybeSingle());
}

export async function botStatus(now = Date.now()) {
  const { data: b, error } = await bots().select('status, qr, seen_at, info:state->info').eq('shop_id', SHOP_ID).maybeSingle();
  if (error) return { status: 'disconnected', setUp: false, message: error.message };
  const live = !!(b && b.seen_at && now - Date.parse(b.seen_at) < LIVE_MS);
  return { status: live ? b.status : b && b.seen_at ? 'offline' : 'disconnected', setUp: !!(b && b.seen_at), seenAt: b ? b.seen_at : null, qr: live && b.status === 'qr' ? b.qr : null, info: (b && b.info) || null };
}

export async function askLogout() { must(await bots().update({ logout: true }).eq('shop_id', SHOP_ID)); }

export async function recent(limit = 40) {
  return must(await msgs().select('id, kind, phone, text, status, error, created_at, done_at').eq('shop_id', SHOP_ID).order('id', { ascending: false }).limit(limit));
}

// Messages WhatsApp accepted, per Pakistan month, newest first, and in all.
export async function monthlyUsage(now = Date.now(), months = 12) {
  const accepted = q => q.eq('shop_id', SHOP_ID).in('status', ['sent', 'delivered']);
  const count = async (from, to) => {
    let q = accepted(msgs().select('id', { count: 'exact', head: true }));
    if (from) q = q.gte('created_at', from).lt('created_at', to);
    const { count: n, error } = await q;
    if (error) throw new Error(error.message);
    return n;
  };
  const first = must(await accepted(msgs().select('created_at')).order('id').limit(1))[0];
  const [y, m] = pkDate(now).split('-').map(Number);
  const start = i => new Date(Date.UTC(y, m - 1 - i, 1) - 5 * 3600000).toISOString();
  const list = [...Array(months).keys()].filter(i => i === 0 || (first && Date.parse(start(i - 1)) > Date.parse(first.created_at)));
  const [total, ...counts] = await Promise.all([count(), ...list.map(i => count(start(i), start(i - 1)))]);
  return { total, months: list.map((i, k) => ({ month: new Date(Date.UTC(y, m - 1 - i, 1)).toISOString().slice(0, 7), count: counts[k] })) };
}

/** Queues hand-pressed messages. Refused while the PC is off, so nothing goes out hours later. */
export async function enqueue(list, now = Date.now()) {
  const { status } = await botStatus(now);
  if (status !== 'ready') return { error: 'WhatsApp not connected. The shop PC must be on and linked.', status };
  const rows = list.map(m => ({ shop_id: SHOP_ID, kind: m.kind || 'manual', phone: pkMobile(m.phone), text: String(m.text).slice(0, 4000) })).filter(m => m.phone);
  if (!rows.length) return { error: 'Not a Pakistani mobile number' };
  // The button pressed again and again must not send the same text again and again.
  const lately = must(await msgs().select('phone, text').eq('shop_id', SHOP_ID).in('status', ['queued', 'sending', 'sent', 'delivered', 'unknown']).in('phone', rows.map(m => m.phone)).gte('created_at', ago(now, REPEAT_MS)));
  const seen = new Set(lately.map(m => m.phone + m.text));
  const fresh = rows.filter(m => !seen.has(m.phone + m.text) && seen.add(m.phone + m.text));
  if (fresh.length) must(await msgs().insert(fresh));
  return { ok: true, queued: fresh.length };
}

export async function dropAutomatic() {
  must(await msgs().update({ status: 'cancelled', error: 'automation switched off', done_at: new Date().toISOString() }).eq('shop_id', SHOP_ID).eq('status', 'queued').neq('kind', 'manual'));
}

// Not sent and not going to be: forget the keys so a fresh text is made if still due.
async function expire(bot, now) {
  const expired = { status: 'expired', error: 'waited too long, the shop PC was off or busy', done_at: ago(now, 0) };
  const waiting = () => msgs().update(expired).eq('shop_id', SHOP_ID).eq('status', 'queued');
  const midnight = new Date(Date.parse(pkDate(now) + 'T00:00:00Z') - 5 * 3600000).toISOString();
  const old = [
    ...must(await waiting().lt('created_at', ago(now, STALE_MS)).select('keys')),
    // The texts say today or 3 days left, which is wrong after midnight.
    ...must(await waiting().neq('kind', 'manual').lt('created_at', midnight).select('keys')),
  ];
  // Handed to the PC but never reported: it may have gone out, so it is not repeated.
  must(await msgs().update({ status: 'unknown', error: 'the PC did not report back', done_at: ago(now, 0) })
    .eq('shop_id', SHOP_ID).eq('status', 'sending').lt('taken_at', ago(now, STUCK_MS)));
  const keys = old.flatMap(m => m.keys);
  if (!keys.length) return;
  const sent = { ...(bot.state.sent || {}) };
  keys.forEach(k => delete sent[k]);
  bot.state = { ...bot.state, sent };
  must(await bots().update({ state: bot.state, built_from: null }).eq('shop_id', SHOP_ID).eq('built_at', bot.built_at));
  bot.built_from = null;
}

async function build(bot, now) {
  if (now - Date.parse(bot.built_at) < BUILD_MS) return;
  const { updated_at } = must(await supabaseAdmin.from('shops').select('updated_at').eq('id', SHOP_ID).single());
  const sameHour = Math.floor(Date.parse(bot.built_at) / 3600000) === Math.floor(now / 3600000);
  // The shop data is a few MB, so it is only read when something could have changed.
  if (sameHour && bot.built_from && Date.parse(bot.built_from) === Date.parse(updated_at)) return;
  const shop = must(await supabaseAdmin.from('shops')
    .select('customers:data->customers, products:data->products, plans:data->plans, udpiEntries:data->udpiEntries, settings:data->settings').eq('id', SHOP_ID).single());

  const { messages, state } = buildQueue(shop, bot.state, now);
  state.info = bot.state.info;
  const dayStart = new Date(Date.parse(pkDate(now) + 'T00:00:00Z') - 5 * 3600000).toISOString();
  const { count, error } = await msgs().select('id', { count: 'exact', head: true }).eq('shop_id', SHOP_ID).neq('kind', 'manual').in('status', ['queued', 'sending', 'sent', 'delivered', 'unknown']).gte('created_at', dayStart);
  if (error) throw new Error(error.message);
  const go = messages.slice(0, Math.max(0, config(shop.settings).maxPerDay - count));
  go.forEach(m => m.keys.forEach(k => { state.sent[k] = pkDate(now); }));

  // Marked first and queued second: a failure in between loses a message, never repeats one.
  const won = must(await bots().update({ state, built_at: ago(now, 0), built_from: updated_at })
    .eq('shop_id', SHOP_ID).eq('built_at', bot.built_at).select('shop_id'));
  if (!won.length || !go.length) return;
  must(await msgs().insert(go.map(m => ({ shop_id: SHOP_ID, keys: m.keys, kind: m.kind, phone: m.phone, text: m.text, created_at: ago(now, 0) }))));
}

async function take(now) {
  const next = must(await msgs().select('id').eq('shop_id', SHOP_ID).eq('status', 'queued').order('id').limit(BATCH));
  if (!next.length) return [];
  return must(await msgs().update({ status: 'sending', taken_at: ago(now, 0) }).in('id', next.map(m => m.id)).eq('status', 'queued').select('id, phone, text'))
    .sort((a, b) => a.id - b.id);
}

/** One poll from the PC: stores what it reports and returns what to do next. */
export async function poll(bot, { status, qr, results, info, check }, now = Date.now()) {
  for (const r of (results || []).slice(0, 50)) {
    const to = r.delivered ? 'delivered' : r.ok ? 'sent' : r.unconfirmed ? 'unknown' : 'failed';
    const back = r.retry ? { status: 'queued', taken_at: null } : { status: to, error: r.ok || r.delivered ? null : String(r.error || 'failed').slice(0, 300), done_at: ago(now, 0) };
    must(await msgs().update(back).eq('shop_id', SHOP_ID).eq('id', Number(r.id) || 0).in('status', r.delivered ? ['sending', 'unknown', 'sent'] : ['sending', 'unknown']));
  }
  const st = ['starting', 'qr', 'ready'].includes(status) ? status : 'starting';
  // Kept beside the sent log: the running version and its last log lines.
  if (info && Array.isArray(info.log)) {
    const next = { version: String(info.version || '').slice(0, 20), number: String(info.number || '').replace(/\D/g, '').slice(0, 15), log: info.log.slice(-20).map(l => String(l).slice(0, 200)) };
    if (JSON.stringify(next) !== JSON.stringify(bot.state.info)) {
      bot.state = { ...bot.state, info: next };
      // Only if no other check-in has queued anything since, or its sent log would be lost.
      must(await bots().update({ state: bot.state }).eq('shop_id', SHOP_ID).eq('built_at', bot.built_at));
    }
  }
  must(await bots().update({ status: st, qr: st === 'qr' && qr ? String(qr).slice(0, 1000) : null, seen_at: ago(now, 0), logout: false }).eq('shop_id', SHOP_ID));
  if (bot.logout) return { logout: true, messages: [] };
  if (st !== 'ready') return { messages: [] };
  await expire(bot, now);
  await build(bot, now);
  const messages = await take(now);
  if (!check || messages.length) return { messages };
  return { messages, check: must(await msgs().select('id, phone, text').eq('shop_id', SHOP_ID).eq('status', 'sent').gte('created_at', ago(now, 3 * 86400000)).order('id', { ascending: false }).limit(20)) };
}
