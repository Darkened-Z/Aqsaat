// Fake data only. Run: npm run test:wa
const assert = require('assert');
const { buildQueue, pkMobile, udharText } = require('../lib/waAutomation');

const pk = (d, h = 11, m = 0) => Date.parse(`${d}T00:00:00Z`) - 5 * 3600000 + h * 3600000 + m * 60000;
const row = (n, dueDate, o = {}) => ({ n, dueDate, amount: 5000, paid: false, ...o });
const paid = (n, dueDate, paidDate, amountPaid = 5000) => row(n, dueDate, { paid: true, paidDate, amountPaid });
const plan = (schedule, o = {}) => ({ id: 'pl_test', customerId: 'c1', productId: 'p1', voucherNo: 'V1', down: 10000, status: 'active', schedule, ...o });
const shop = (plans, waAuto = {}, extra = {}) => ({
  customers: [{ id: 'c1', name: 'Test Customer', phone: '0300 0000001' }], products: [{ id: 'p1', name: 'Phone X' }], plans,
  settings: { businessName: 'Test Shop ', waAuto: { enabled: true, early: true, ownerPhone: '03000000009', ...waAuto } }, ...extra,
});
const nights = Object.fromEntries(Array.from({ length: 60 }, (_, i) => ['owner:' + new Date(Date.UTC(2026, 11, 1 + i)).toISOString().slice(0, 10), '2027-01-10']));
delete nights['owner:2027-01-10'];
const live = { baseline: true, sent: nights };
const run = (s, now, state = live, opt) => buildQueue(s, state, now, opt);
const kinds = r => r.messages.map(m => m.kind);
const mark = r => { r.messages.forEach(m => m.keys.forEach(k => { r.state.sent[k] = '2027-01-10'; })); return r.state; };

const tests = {
  'off sends nothing'() { assert.deepEqual(run(shop([plan([row(1, '2027-01-10')])], { enabled: false }), pk('2027-01-10')).messages, []); },
  'reminders go 3 days before, on the day and 3 days late, once each'() {
    const s = shop([plan([row(1, '2027-01-10')])], { ownerSummary: false });
    let state = live; const seen = [];
    for (let i = 4; i <= 20; i++) for (const h of [7, 11, 15]) {
      const r = run(s, pk(`2027-01-${String(i).padStart(2, '0')}`, h), state);
      r.messages.forEach(m => seen.push(`${i}:${m.kind}`)); state = mark(r);
    }
    assert.deepEqual(seen, ['7:due3', '10:due0', '13:late3']);
  },
  'with early reminders off only the due day and 3 days late go out'() {
    const pl = plan([row(1, '2027-01-10')]); const on = d => kinds(run(shop([pl], { ownerSummary: false, early: false }), pk('2027-01-' + d)));
    assert.deepEqual(['07', '08', '09', '10', '13'].map(on), [[], [], [], ['due0'], ['late3']]);
    const s = shop([pl], { ownerSummary: false }); delete s.settings.waAuto.early; assert.deepEqual(kinds(run(s, pk('2027-01-08'))), []);
  },
  'a missed day is caught up with the true day count'() {
    const r = run(shop([plan([row(1, '2027-01-10')])]), pk('2027-01-08'));
    assert.deepEqual(kinds(r), ['due3']); assert.match(r.messages[0].text, /میں 2 دن باقی/);
  },
  'a new due date is reminded again'() {
    const st = mark(run(shop([plan([row(1, '2027-01-10')])]), pk('2027-01-10')));
    assert.deepEqual(kinds(run(shop([plan([row(1, '2027-01-12')])]), pk('2027-01-12'), st)), ['due0']);
  },
  'an older unpaid installment does not hide the current one'() {
    const r = run(shop([plan([row(1, '2026-12-10'), row(2, '2027-01-10')])]), pk('2027-01-10'));
    assert.deepEqual(kinds(r), ['due0']); assert.match(r.messages[0].text, /قسط: 2 /); assert.match(r.messages[0].text, /ایک قسط بھی باقی ہے: 5,000/);
  },
  'Pakistan date is used just after midnight'() {
    const r = run(shop([plan([row(1, '2027-01-10')])]), pk('2027-01-10', 0, 30), live, { anyHour: true });
    assert.deepEqual(kinds(r).filter(k => k !== 'owner'), ['due0']);
  },
  'reminders run from their start hour to midnight, receipts at any hour'() {
    const s = shop([plan([paid(1, '2027-01-10', '2027-01-10'), row(2, '2027-01-11')])]);
    const at = h => kinds(run(s, pk('2027-01-10', h))).filter(k => k !== 'owner').sort();
    assert.deepEqual(at(23), ['due3', 'receipt']); assert.deepEqual(at(10), ['due3', 'receipt']); assert.deepEqual(at(9), ['receipt']); assert.deepEqual(at(1), ['receipt']);
  },
  'first run sends no old receipts'() {
    const r = run(shop([plan([paid(1, '2027-01-10', '2027-01-10')])]), pk('2027-01-10'), null);
    assert.deepEqual(kinds(r), []); assert.ok(r.state.baseline);
  },
  'short paid receipt shows the cash and what is left'() {
    const t = run(shop([plan([paid(1, '2027-01-10', '2027-01-10', 3000), row(2, '2027-02-10')])]), pk('2027-01-10')).messages[0].text;
    assert.match(t, /وصول شدہ رقم: 3,000/); assert.match(t, /ابھی باقی: 2,000/); assert.match(t, /کل باقی رقم: 7,000/);
  },
  'last installment paid short is not called complete'() {
    const pl = o => plan([paid(1, '2027-01-10', '2027-01-10', o)], { status: 'completed' });
    const short = run(shop([pl(3000)]), pk('2027-01-10')).messages[0].text;
    assert.doesNotMatch(short, /مکمل/); assert.match(short, /کل باقی رقم: 2,000/);
    assert.match(run(shop([pl(5000)]), pk('2027-01-10')).messages[0].text, /مکمل ہو گئی/);
  },
  'paid with no cash gets no receipt'() { assert.deepEqual(kinds(run(shop([plan([paid(1, '2027-01-10', '2027-01-10', 0)])]), pk('2027-01-10'))), []); },
  'old or future paid dates get no receipt'() {
    assert.deepEqual(kinds(run(shop([plan([paid(1, '2027-01-01', '2027-01-05'), paid(2, '2027-01-10', '2027-01-11')])]), pk('2027-01-10'))), []);
  },
  'installments paid together share one receipt'() {
    const s = shop([plan([paid(1, '2027-01-01', '2027-01-10'), paid(2, '2027-01-10', '2027-01-10'), row(3, '2027-02-10')])]);
    const r = run(s, pk('2027-01-10'));
    assert.equal(r.messages.length, 1); assert.match(r.messages[0].text, /وصول شدہ رقم: 10,000/); assert.equal(r.messages[0].keys.length, 2);
    assert.deepEqual(kinds(run(s, pk('2027-01-10', 12), mark(r))), []);
  },
  'receipt waits 10 minutes, and an undone payment can be receipted later'() {
    const s = o => shop([plan([o], { updatedAt: new Date(pk('2027-01-10', 11)).toISOString() })]);
    const p = paid(1, '2027-01-20', '2027-01-10');
    assert.deepEqual(kinds(run(s(p), pk('2027-01-10', 11, 5))), []);
    const st = mark(run(s(p), pk('2027-01-10', 11, 15))); assert.ok(st.sent['rcpt:pl_test:1']);
    const undone = run(s(row(1, '2027-01-20')), pk('2027-01-10', 12), st).state; assert.ok(!undone.sent['rcpt:pl_test:1']);
    assert.deepEqual(kinds(run(s(p), pk('2027-01-10', 13), undone)), ['receipt']);
  },
  'deleted and completed plans, deleted customers and bad numbers are skipped'() {
    const due = [row(1, '2027-01-10')];
    const at = pk('2027-01-10');
    assert.deepEqual(kinds(run(shop([plan(due, { _deleted: true }), plan(due, { status: 'completed' })]), at)), []);
    assert.deepEqual(kinds(run(shop([plan(due)], {}, { customers: [{ id: 'c1', name: 'x', phone: '03000000001', _deleted: true }] }), at)), []);
    assert.deepEqual(kinds(run(shop([plan(due)], {}, { customers: [{ id: 'c1', name: 'x', phone: '0419999999' }] }), at)), []);
  },
  'monthly statement once, matches the plan page totals'() {
    const s = shop([plan([paid(1, '2026-11-20', '2026-11-20', 4000), row(2, '2026-12-20'), row(3, '2027-01-20')])]);
    const r = run(s, pk('2027-01-01')); assert.deepEqual(kinds(r), ['monthly']);
    const t = r.messages[0].text;
    assert.match(t, /کل قیمت: 25,000/); assert.match(t, /ایڈوانس: 10,000/); assert.match(t, /ادا: 4,000/); assert.match(t, /باقی رقم: 11,000/); assert.match(t, /اگلی قسط: 5,000 روپے، 20 جنوری 2027/);
    const st = mark(r);
    assert.deepEqual(kinds(run(s, pk('2027-01-02'), st)), []); assert.deepEqual(kinds(run(s, pk('2027-01-03'))), ['monthly']); assert.deepEqual(kinds(run(s, pk('2027-01-04'))), []);
  },
  'owner summary adds the cash, not the face value'() {
    const s = shop([plan([paid(1, '2027-01-10', '2027-01-10', 3000), row(2, '2027-01-11'), row(3, '2027-02-11')]), plan([row(1, '2027-01-02')], { id: 'pl_b' })]);
    const t = run(s, pk('2027-01-10', 21)).messages.find(m => m.kind === 'owner').text;
    assert.match(t, /collected: Rs 3,000 \(1\)/); assert.match(t, /Overdue: 1 plans, Rs 5,000/); assert.match(t, /next day: 1, Rs 5,000/);
  },
  'a missed owner summary comes next morning, but not on the first run'() {
    const s = shop([plan([paid(1, '2027-01-10', '2027-01-10', 3000)])], { receipts: false });
    const r = run(s, pk('2027-01-11', 9)); assert.deepEqual(kinds(r), ['owner']); assert.match(r.messages[0].text, /summary, 2027-01-10/); assert.match(r.messages[0].text, /Rs 3,000/);
    assert.deepEqual(kinds(run(s, pk('2027-01-11', 10), mark(r))), []); assert.deepEqual(kinds(run(s, pk('2027-01-11', 9), null)), []);
  },
  'Udhar reminders only on Monday, net balance, right person'() {
    const u = (person, direction, amount, o = {}) => ({ person, direction, amount, returned: false, ...o });
    const s = shop([], { udhar: true }, {
      customers: [{ id: 'a', name: 'Ali', phone: '03000000002' }, { id: 'b', name: 'Bilal', phone: '03000000003' }],
      udpiEntries: [u('Ali', 'lent', 5000, { dueDate: '2027-01-01', returnedAmount: 1000 }), u('ali ', 'borrowed', 500), u('Bilal', 'lent', 900), u('Ali Raza', 'lent', 700, { dueDate: '2027-01-01' })],
    });
    const r = run(s, pk('2027-01-04')); assert.deepEqual(kinds(r), ['udhar']); assert.match(r.messages[0].text, /3,500/);
    assert.deepEqual(kinds(run(s, pk('2027-01-05'))), []); assert.deepEqual(kinds(run(s, pk('2027-01-04', 12), mark(r))), []);
  },
  'a run is capped and the rest is reported'() {
    const plans = Array.from({ length: 50 }, (_, i) => plan([row(1, '2027-01-10')], { id: 'pl_' + i }));
    const r = run(shop(plans), pk('2027-01-10')); assert.equal(r.messages.length, 40); assert.equal(r.pending, 50);
    assert.equal(run(shop(plans), pk('2027-01-10', 12), mark(r)).messages.length, 10);
  },
  'phone formats'() {
    for (const p of ['03001234567', '0300-1234567', '+92 300 1234567', '00923001234567', '3001234567']) assert.equal(pkMobile(p), '923001234567');
    for (const p of ['', null, '0411234567', '030012345']) assert.equal(pkMobile(p), '');
  },
  'customer texts have no emojis or dashes and no extra charges'() {
    const s = shop([plan([paid(1, '2027-01-01', '2027-01-01', 3000), row(2, '2027-01-04'), row(3, '2027-01-01'), row(4, '2026-12-29')], { voucherNo: '' })]);
    const all = run(s, pk('2027-01-01')).messages.filter(m => m.kind !== 'owner').map(m => m.text).concat([5000, -5000].map(balance => udharText({ shopName: 'Test Shop', name: 'A', balance })));
    assert.equal(all.length, 7);
    all.forEach(t => { assert.doesNotMatch(t, /\p{Extended_Pictographic}|[-–—]|undefined|NaN|null/u); assert.doesNotMatch(t, /جرمانہ|سود|لیٹ فیس/); });
    if (process.argv.includes('--show')) console.log(all.join('\n\n==========\n\n'));
  },
};
let bad = 0;
for (const [name, fn] of Object.entries(tests)) { try { fn(); console.log('ok   ' + name); } catch (e) { bad++; console.log('FAIL ' + name + '\n     ' + e.message.split('\n').slice(0, 6).join('\n     ')); } }
console.log(`${Object.keys(tests).length - bad} passed, ${bad} failed`);
process.exit(bad ? 1 : 0);
