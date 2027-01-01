// The queue and the shop-PC bot against an in-memory database and a fake WhatsApp.
// Needs Node 24. Run: npm run test:wa
const assert = require('assert');
const { registerHooks } = require('module');
const { pathToFileURL } = require('url');
const path = require('path');
const { createBot } = require('../public/bot/bot.js');

const db = { shops: [], wa_bot: [], wa_messages: [] };
let seq = 0, failInsert = false;
class Query {
  constructor(t) { this.t = t; this.f = []; }
  select(c, o) { this.sel = c; this.o = o || {}; return this; }
  update(v) { this.op = 'update'; this.v = v; return this; }
  insert(v) { this.op = 'insert'; this.v = v; return this; }
  upsert(v) { this.op = 'upsert'; this.v = v; return this; }
  add(fn) { this.f.push(fn); return this; }
  eq(k, v) { return this.add(r => r[k] === v); }
  neq(k, v) { return this.add(r => r[k] !== v); }
  in(k, a) { return this.add(r => a.includes(r[k])); }
  lt(k, v) { return this.add(r => r[k] != null && r[k] < v); }
  gte(k, v) { return this.add(r => r[k] >= v); }
  order(k, o) { this.ord = [k, o && o.ascending === false]; return this; }
  limit(n) { this.n = n; return this; }
  single() { this.one = true; return this; }
  maybeSingle() { this.one = true; return this; }
  then(ok) { ok(this.run()); }
  run() {
    if (this.op === 'insert') {
      if (failInsert) return { error: { message: 'down' } };
      db[this.t].push(...[].concat(this.v).map(v => ({ id: ++seq, keys: [], status: 'queued', created_at: new Date(clock).toISOString(), ...v })));
      return { data: null };
    }
    if (this.op === 'upsert') { db[this.t] = [{ state: {}, built_at: '1970-01-01T00:00:00.000Z', built_from: null, ...db[this.t][0], ...this.v }]; return { data: null }; }
    let rows = db[this.t].filter(r => this.f.every(fn => fn(r)));
    if (this.op === 'update') rows.forEach(r => Object.assign(r, this.v));
    if (this.ord) rows = rows.slice().sort((a, b) => (a[this.ord[0]] - b[this.ord[0]]) * (this.ord[1] ? -1 : 1));
    if (this.n) rows = rows.slice(0, this.n);
    if (this.o && this.o.head) return { count: rows.length };
    rows = structuredClone(rows);
    if (this.t === 'shops' && /data->/.test(this.sel || '')) rows = rows.map(r => r.data);
    return { data: this.one ? rows[0] || null : rows };
  }
}
let clock = 0;
globalThis.__waLog = [];
globalThis.__waShops = () => db.shops;
globalThis.__waTestDb = { from: t => new Query(t) };
registerHooks({
  resolve(s, ctx, next) {
    if (/^\.\.\/\.\.\/lib\/(staff|shopData)$/.test(s)) return { url: 'fake:' + s.split('/').pop(), shortCircuit: true };
    if (/\/serverAuth$/.test(s)) return { url: 'fake:auth', shortCircuit: true };
    return next(/^\.\.?\//.test(s) && !path.extname(s) ? s + '.js' : s, ctx);
  },
  load(u, ctx, next) {
    if (u === 'fake:auth') return { format: 'module', shortCircuit: true, source: "export const SHOP_ID = 'aqsat-main'; export const supabaseAdmin = globalThis.__waTestDb;" };
    if (u === 'fake:staff') return { format: 'module', shortCircuit: true, source: "const me = { role: 'owner', name: 'Owner' }; export const whoAmI = async () => ({ ...me, modules: [] }); export const requireModule = async () => me; export const requireRole = async () => me; export const audit = async (m, e) => { globalThis.__waLog.push(...e.map(x => x.action + ' | ' + x.summary)); return { ok: true }; };" };
    if (u === 'fake:shopData') return { format: 'module', shortCircuit: true, source: "export const updateShopData = async f => { const s = globalThis.__waShops()[0]; s.data = f(s.data); return { ok: true }; };" };
    return next(u, u.endsWith('/lib/waBot.js') || u.includes('/pages/api/') ? { ...ctx, format: 'module' } : ctx);
  },
});

const pk = (d, h = 11, m = 0) => Date.parse(`${d}T00:00:00Z`) + (h - 5) * 3600000 + m * 60000;
const plan = (i, o = {}) => ({ id: 'pl_' + i, customerId: 'c1', status: 'active', down: 0, schedule: [{ n: 1, amount: 5000, dueDate: '2027-01-10', paid: false }], ...o });
let touch = 0;
function setShop(plans, waAuto = {}) {
  db.shops = [{ id: 'aqsat-main', updated_at: new Date(1e12 + ++touch).toISOString(), data: { customers: [{ id: 'c1', name: 'Test', phone: '03000000001' }], products: [], plans, udpiEntries: [], settings: { waAuto: { enabled: true, early: true, ownerSummary: false, ...waAuto } } } }];
}

(async () => {
  const lib = await import(pathToFileURL(path.join(__dirname, '../lib/waBot.js')));
  const token = async () => { db.wa_bot = []; db.wa_messages = []; return lib.newToken(); };
  const poll = async (t, body, at) => { clock = at; return lib.poll(await lib.botByToken(t), body, at); };
  const ready = (results) => ({ status: 'ready', results });
  const by = s => db.wa_messages.filter(m => m.status === s).length;

  const tests = {
    async 'a wrong or replaced code is refused'() {
      const a = await token(); assert.ok(await lib.botByToken(a)); assert.equal(await lib.botByToken('x'), null); assert.equal(await lib.botByToken(''), null);
      const b = await lib.newToken(); assert.equal(await lib.botByToken(a), null); assert.ok(await lib.botByToken(b));
      assert.ok(!JSON.stringify(db.wa_bot).includes(b));
    },
    async 'nothing is queued until WhatsApp is linked, or while automation is off'() {
      const t = await token(); setShop([plan(1)]);
      assert.deepEqual((await poll(t, { status: 'qr', qr: 'abc' }, pk('2027-01-10'))).messages, []); assert.equal(db.wa_messages.length, 0);
      setShop([plan(1)], { enabled: false });
      assert.deepEqual((await poll(t, ready(), pk('2027-01-10'))).messages, []); assert.equal(db.wa_messages.length, 0);
    },
    async 'each message goes to the PC once'() {
      const t = await token(); setShop([plan(1)]);
      const r = await poll(t, ready(), pk('2027-01-10')); assert.equal(r.messages.length, 1); assert.equal(r.messages[0].phone, '923000000001');
      assert.equal((await poll(t, ready(), pk('2027-01-10', 11, 1))).messages.length, 0);
      await poll(t, ready([{ id: r.messages[0].id, ok: true }]), pk('2027-01-10', 11, 2)); assert.equal(by('sent'), 1);
      setShop([plan(1)]); assert.equal((await poll(t, ready(), pk('2027-01-10', 12))).messages.length, 0);
    },
    async 'a PC that dies mid-send never causes a repeat'() {
      const t = await token(); setShop([plan(1)]);
      await poll(t, ready(), pk('2027-01-10'));
      setShop([plan(1)]); assert.equal((await poll(t, ready(), pk('2027-01-10', 13))).messages.length, 0); assert.equal(by('unknown'), 1);
    },
    async 'a message left waiting is rewritten, not sent late'() {
      const t = await token(); setShop(Array.from({ length: 8 }, (_, i) => plan(i)));
      const r = await poll(t, ready(), pk('2027-01-10', 21)); assert.equal(r.messages.length, 5);
      const n = await poll(t, ready(r.messages.map(m => ({ id: m.id, ok: true }))), pk('2027-01-11', 9)); assert.equal(n.messages.length, 0); assert.equal(by('expired'), 3);
      setShop(Array.from({ length: 8 }, (_, i) => plan(i)));
      const l = await poll(t, ready(), pk('2027-01-13', 11)); assert.equal(l.messages.length, 5); assert.match(l.messages[0].text, /3 دن گزر/);
    },
    async 'no more than 100 automatic messages a day'() {
      const t = await token(); setShop(Array.from({ length: 130 }, (_, i) => plan(i)));
      let got = 0;
      for (let m = 0; m < 120; m++) { const at = pk('2027-01-08', 11, m); if (m % 16 === 0) db.shops[0].updated_at = new Date(1e12 + ++touch).toISOString(); const r = await poll(t, ready(), at); got += r.messages.length; await poll(t, ready(r.messages.map(x => ({ id: x.id, ok: true }))), at + 20000).then(x => { got += x.messages.length; }); }
      assert.equal(got, 100);
      let next = 0; for (let m = 0; m < 60; m++) { const r = await poll(t, ready(), pk('2027-01-09', 11, m)); next += r.messages.length; } assert.equal(next, 30);
    },
    async 'the version and log are kept, and a late check-in cannot undo the sent list'() {
      const t = await token(); setShop([plan(1)]); const late = await lib.botByToken(t);
      const info = { version: 'v1', log: ['hello'] };
      assert.equal((await poll(t, { ...ready(), info }, pk('2027-01-10'))).messages.length, 1);
      assert.equal(db.wa_bot[0].state.info.version, 'v1'); assert.ok(db.wa_bot[0].state.sent['due0:pl_1:1:2027-01-10']);
      await lib.poll(late, { status: 'qr', info: { version: 'v0', log: [] } }, pk('2027-01-10', 11, 1));
      assert.ok(db.wa_bot[0].state.sent['due0:pl_1:1:2027-01-10']); assert.equal(db.wa_bot[0].state.info.version, 'v1');
      assert.equal((await lib.botStatus(pk('2027-01-10', 11, 1))).status, 'qr');
    },
    async 'accepted messages are counted by Pakistan month, and in all'() {
      await token(); const add = (at, status) => db.wa_messages.push({ id: ++seq, shop_id: 'aqsat-main', status, created_at: new Date(at).toISOString() });
      assert.deepEqual(await lib.monthlyUsage(pk('2027-02-15')), { total: 0, months: [{ month: '2027-02', count: 0 }] });
      add(pk('2026-12-31', 23, 59), 'sent'); add(pk('2027-02-01', 0, 1), 'delivered'); add(pk('2027-02-10'), 'sent');
      ['failed', 'expired', 'cancelled', 'queued', 'unknown'].forEach(s => add(pk('2027-02-10'), s));
      assert.deepEqual(await lib.monthlyUsage(pk('2027-02-15')), { total: 3, months: [{ month: '2027-02', count: 2 }, { month: '2027-01', count: 0 }, { month: '2026-12', count: 1 }] });
      const later = await lib.monthlyUsage(pk('2029-02-15')); assert.equal(later.months.length, 12); assert.equal(later.total, 3);
    },
    async 'a dead WhatsApp page is noticed, nothing is lost or doubled, and the bot restarts'() {
      const run = async (over, during) => {
        const on = {}, calls = [], out = []; let reply = { messages: [{ id: 1, phone: 'a', text: 'x' }, { id: 2, phone: 'b', text: 'x' }] };
        const client = { on: (e, f) => { on[e] = f; }, getState: async () => 'CONNECTED', getNumberId: async p => ({ _serialized: p }), sendMessage: async to => { out.push(to); return { ack: 1, id: { _serialized: to } }; }, ...over };
        const bot = createBot({ client, gap: 0, ackMs: 50, probeMs: 50, offlineMs: 50, call: async b => { calls.push(structuredClone(b)); const r = b.status === 'ready' ? reply : { messages: [] }; if (b.status === 'ready') reply = { messages: [] }; return r; } });
        on.ready(); const steps = []; for (let i = 0; i < 4 && steps.at(-1) !== 'reload'; i++) { steps.push(await bot.step()); if (during) await new Promise(r => setTimeout(r, 40)); }
        return { calls, steps, out };
      };
      const boom = m => async () => { throw new Error(m); };
      const gone = "Attempted to use detached Frame 'D1'.";
      let r = await run({ getState: boom(gone) }); assert.equal(r.calls[0].status, 'starting'); assert.deepEqual(r.steps, ['reload']);
      r = await run({ getState: () => new Promise(() => {}) }); assert.deepEqual(r.steps, ['reload']);
      r = await run({ getNumberId: boom(gone) }); assert.deepEqual(r.calls[1].results, [{ id: 1, retry: true }, { id: 2, retry: true }]); assert.deepEqual(r.steps, ['again', 'reload']); assert.equal(r.out.length, 0);
      r = await run({ sendMessage: boom(gone) }); assert.ok(r.calls[1].results.every(x => x.retry));
      r = await run({ sendMessage: boom('Execution context was destroyed.') }); assert.ok(r.calls[1].results[0].unconfirmed); assert.ok(r.calls[1].results[1].retry);
      r = await run({ getNumberId: boom('wid error: invalid wid') }); assert.ok(r.calls[1].results.every(x => x.ok === false)); assert.ok(!r.steps.includes('reload'));
      r = await run({ getState: async () => 'OPENING' }, true); assert.ok(r.calls.every(c => c.status === 'starting')); assert.equal(r.steps.at(-1), 'reload'); assert.equal(r.out.length, 0);
      r = await run({ getState: async () => null }); assert.equal(r.out.length, 2);
    },
    async 'pressing the button again does not send the same text again'() {
      const t = await token(); setShop([]); const at = pk('2027-01-10'); await poll(t, ready(), at); const m = [{ phone: '03000000001', text: 'x' }];
      for (let i = 0; i < 4; i++) assert.ok((await lib.enqueue(m, at + i * 400)).ok);
      assert.equal(db.wa_messages.length, 1);
      await lib.enqueue([{ phone: '03000000001', text: 'y' }, { phone: '03000000002', text: 'x' }], at); assert.equal(db.wa_messages.length, 3);
      const id = db.wa_messages[0].id; await poll(t, ready([]), at + 1000); await poll(t, ready([{ id, ok: false, error: 'e' }]), at + 2000);
      await lib.enqueue(m, at + 3000); assert.equal(db.wa_messages.length, 4);
      await poll(t, ready(), at + 11 * 60000); await lib.enqueue(m, at + 11 * 60000); assert.equal(db.wa_messages.length, 5);
    },
    async 'on a full day the due today reminders go first'() {
      const t = await token(); const due = (i, d) => plan(i, { schedule: [{ n: 1, amount: 5000, dueDate: d, paid: false }] });
      setShop([...Array.from({ length: 50 }, (_, i) => due(i, '2027-01-12')), ...Array.from({ length: 30 }, (_, i) => due(100 + i, '2027-01-10'))]);
      await poll(t, ready(), pk('2027-01-10')); assert.equal(db.wa_messages.length, 40);
      assert.ok(db.wa_messages.slice(0, 30).every(m => m.kind === 'due0')); assert.equal(db.wa_messages.filter(m => m.kind === 'due0').length, 30);
    },
    async 'messages go out until midnight, and none with the wrong day after it'() {
      const t = await token(); const due = (i, d) => plan(i, { schedule: [{ n: 1, amount: 5000, dueDate: d, paid: false }] });
      setShop([...Array.from({ length: 6 }, (_, i) => due(i, '2027-01-10')), due(50, '2027-01-12')]);
      assert.equal((await poll(t, ready(), pk('2027-01-10', 23, 50))).messages.length, 5);
      await lib.enqueue([{ phone: '03000000009', text: 'by hand' }], pk('2027-01-10', 23, 50));
      const after = await poll(t, ready(), pk('2027-01-11', 0, 1));
      assert.deepEqual(after.messages.map(m => m.text), ['by hand']); assert.equal(by('expired'), 2);
      const next = await poll(t, ready(), pk('2027-01-11', 10, 5));
      assert.equal(next.messages.length, 1); assert.match(next.messages[0].text, /قسط کی تاریخ (میں 1 دن|میں ایک دن|کل)/);
    },
    async 'hand-sent messages and setting changes are in the activity log'() {
      const api = async (name, body) => { const m = await import(pathToFileURL(path.join(__dirname, `../pages/api/${name}.js`))); let out; const res = { status() { return res; }, json(j) { out = j; return res; } }; await (m.default.default || m.default)({ method: 'POST', headers: {}, body }, res); return out; };
      const t = await token(); setShop([], { reminderHour: 10 }); const log = globalThis.__waLog; log.length = 0;
      const msg = { phone: '03000000001', message: 'السلام علیکم Ali\nقسط کی یاد دہانی۔\nx' };
      assert.ok((await api('whatsapp-send', msg)).error); assert.equal(log.length, 0);
      clock = Date.now(); await lib.poll(await lib.botByToken(t), ready(), Date.now());
      assert.ok((await api('whatsapp-send', msg)).ok); assert.ok((await api('whatsapp-send', msg)).ok);
      assert.deepEqual(log, ['whatsapp | WhatsApp message to Ali: قسط کی یاد دہانی۔']); log.length = 0;
      const cfg = { enabled: true, reminders: true, early: true, receipts: true, monthly: true, ownerSummary: false, udhar: false, ownerPhone: '', reminderHour: 10, summaryHour: 21 };
      await api('automation', cfg); assert.equal(log.length, 0);
      await api('automation', { ...cfg, enabled: false, reminderHour: 9 });
      assert.deepEqual(log, ['whatsapp | WA Automation: Automatic messages ON → OFF, Reminders from 10:00 → 9:00']); log.length = 0;
      await api('whatsapp-status', { action: 'disconnect' }); await api('whatsapp-status', { action: 'new-token' }); assert.equal(log.length, 2);
    },
    async 'ticks that came while the PC was off are looked up later'() {
      const t = await token(); setShop([plan(1)]); const r = await poll(t, ready(), pk('2027-01-10')); const m = r.messages[0];
      await poll(t, ready([{ id: m.id, ok: true }]), pk('2027-01-10', 11, 1));
      assert.equal((await poll(t, ready(), pk('2027-01-10', 11, 2))).check, undefined);
      const c = (await poll(t, { ...ready(), check: true }, pk('2027-01-10', 11, 2))).check; assert.deepEqual(c, [{ ...c[0], id: m.id, phone: m.phone, text: m.text }]);
      assert.equal((await poll(t, { ...ready(), check: true }, pk('2027-01-14', 11))).check?.length || 0, 0);
      const on = {}, calls = [], logs = []; const acks = { a: 2, b: 1, c: 0 }; const list = [...'abcde'].map((p, i) => ({ id: i + 1, phone: p, text: 'hi\n' }));
      const client = { on: (e, f) => { on[e] = f; }, getState: async () => 'CONNECTED', getNumberId: async p => ({ _serialized: p }), sendMessage: async () => assert.fail('must not send'), getChatById: async p => { if (p === 'e') throw new Error('odd'); return { fetchMessages: async () => (p === 'd' ? [{ body: 'other', ack: 3 }] : [{ body: 'hi', ack: acks[p] }, { body: 'x', ack: 3 }]) }; } };
      const bot = createBot({ client, gap: 0, log: x => logs.push(x), call: async b => { calls.push(structuredClone(b)); return { messages: [], check: b.check ? list : undefined }; } });
      assert.equal(await bot.step(), 'wait'); assert.ok(!calls[0].check); on.ready(); assert.equal(await bot.step(), 'again'); assert.equal(await bot.step(), 'wait');
      assert.deepEqual(calls.map(x => x.check), [false, true, false]); assert.deepEqual(calls[2].results, [{ id: 1, delivered: true }]);
      assert.deepEqual(logs.slice(1), ['Message 1: delivered', 'Message 2: not on the phone yet', 'Message 3: never left this PC', 'Message 4: not found in WhatsApp', 'Message 5: could not be looked up, odd']);
    },
    async 'if queueing fails the message is lost, never doubled'() {
      const t = await token(); setShop([plan(1)]); failInsert = true;
      await assert.rejects(poll(t, ready(), pk('2027-01-10'))); failInsert = false;
      setShop([plan(1)]); assert.equal((await poll(t, ready(), pk('2027-01-10', 12))).messages.length, 0);
    },
    async 'hand-pressed messages need the PC on'() {
      const t = await token(); setShop([], { enabled: false });
      assert.match((await lib.enqueue([{ phone: '03000000001', text: 'x' }])).error, /shop PC/);
      await poll(t, ready(), Date.now());
      assert.match((await lib.enqueue([{ phone: '0411', text: 'x' }])).error, /mobile/);
      assert.ok((await lib.enqueue([{ phone: '03000000001', text: 'x' }])).ok);
      assert.equal((await poll(t, ready(), Date.now())).messages.length, 1);
    },
    async 'switching off cancels waiting automatic messages only'() {
      await token(); db.wa_messages = [{ id: 1, shop_id: 'aqsat-main', kind: 'due0', status: 'queued' }, { id: 2, shop_id: 'aqsat-main', kind: 'manual', status: 'queued' }];
      await lib.dropAutomatic(); assert.deepEqual(db.wa_messages.map(m => m.status), ['cancelled', 'queued']);
    },
    async 'the bot sends, reports, and handles bad numbers, a lost link and a dead site'() {
      const on = {}; const out = []; let online = true;
      const client = { on: (e, f) => { on[e] = f; }, getState: async () => 'CONNECTED', getNumberId: async p => (p.endsWith('2') ? null : { _serialized: p + '@c.us' }), sendMessage: async (to, x) => { out.push([to, x]); return { ack: 1, id: { _serialized: 'm' } }; }, logout: async () => out.push('logout') };
      const calls = []; let reply = { messages: [] };
      const bot = createBot({ client, gap: 0, call: async b => { if (!online) throw new Error('down'); calls.push(structuredClone(b)); const r = reply; reply = { messages: [] }; return r; } });
      on.qr('Q'); await bot.step(); assert.equal(calls[0].status, 'qr'); assert.equal(calls[0].qr, 'Q');
      on.ready(); reply = { messages: [{ id: 1, phone: '1', text: 'a' }, { id: 2, phone: '2', text: 'b' }] };
      assert.equal(await bot.step(), 'again'); assert.deepEqual(out, [['1@c.us', 'a']]);
      online = false; await assert.rejects(bot.step()); online = true;
      assert.equal(await bot.step(), 'wait'); assert.deepEqual(calls.at(-1).results.map(r => [r.id, !!r.ok]), [[1, true], [2, false]]); assert.equal(calls.at(-1).qr, null);
      await bot.step(); assert.deepEqual(calls.at(-1).results, []);
      bot.st.status = 'starting'; reply = { messages: [{ id: 3, phone: '1', text: 'c' }] }; await bot.step(); assert.deepEqual(bot.st.results, [{ id: 3, retry: true }]);
      reply = { logout: true }; assert.equal(await bot.step(), 'restart'); assert.equal(out.at(-1), 'logout');
    },
    async 'sent means WhatsApp accepted it, and delivery is reported after'() {
      const on = {}; let n = 0; const calls = []; let reply = { messages: [] };
      const client = { on: (e, f) => { on[e] = f; }, getState: async () => 'CONNECTED', getNumberId: async p => ({ _serialized: p }), sendMessage: async to => { const id = { _serialized: 'w' + ++n }; if (to !== 'none') setTimeout(() => on.message_ack({ id }, to === 'bad' ? -1 : 1), 20); return { ack: 0, id }; } };
      const bot = createBot({ client, gap: 0, ackMs: 300, call: async b => { calls.push(structuredClone(b)); const r = reply; reply = { messages: [] }; return r; } });
      on.ready(); reply = { messages: [{ id: 1, phone: 'good' }, { id: 2, phone: 'none' }, { id: 3, phone: 'bad' }] }; await bot.step(); await bot.step();
      assert.deepEqual(calls.at(-1).results.map(r => (r.ok ? 'ok' : r.unconfirmed ? 'unconfirmed' : 'failed')), ['ok', 'unconfirmed', 'failed']);
      on.message_ack({ id: { _serialized: 'w1' } }, 2); on.message_ack({ id: { _serialized: 'w1' } }, 3); on.message_ack({ id: { _serialized: 'other' } }, 2); await bot.step();
      assert.deepEqual(calls.at(-1).results, [{ id: 1, delivered: true }]);
      const t = await token(); setShop([plan(1)]); const r = await poll(t, ready(), pk('2027-01-10')); const id = r.messages[0].id;
      await poll(t, ready([{ id, unconfirmed: true, error: 'x' }]), pk('2027-01-10', 11, 1)); assert.equal(by('unknown'), 1);
      await poll(t, ready([{ id, delivered: true }]), pk('2027-01-10', 11, 2)); assert.equal(by('delivered'), 1);
      await poll(t, ready([{ id, ok: true }]), pk('2027-01-10', 11, 3)); assert.equal(by('delivered'), 1);
    },
  };
  let bad = 0;
  for (const [name, fn] of Object.entries(tests)) { try { await fn(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + String(e.stack).split('\n').slice(0, 9).join('\n     ')); } }
  console.log(`${Object.keys(tests).length - bad} passed, ${bad} failed`);
  process.exit(bad ? 1 : 0);
})();
