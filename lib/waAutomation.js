// WhatsApp automation pack: decides which messages are due right now. Pure: the
// sender records what went out; the /automation page uses the same function to
// preview, and the manual buttons use the same texts. Times are Pakistan time
// (UTC+5, no DST).

const DEFAULTS = {
  enabled: false,
  reminders: true,      // 3 days before, on the due date, and 3 days late
  receipts: true,       // when an installment is marked paid
  monthly: true,        // statement to every active customer on the 1st
  ownerSummary: true,   // nightly summary to the owner
  udhar: false,         // Mondays, to people with a reminder date or a late entry
  ownerPhone: '',
  reminderHour: 10,
  summaryHour: 21,
  maxPerRun: 40,
  maxPerDay: 100,       // a small shop's pace; the rest waits for the next day
};

// Customers are only messaged between these hours.
const FIRST_HOUR = 8;
const LAST_HOUR = 22;
const SETTLE_MS = 10 * 60000;

const PK_OFFSET = 5 * 3600000;
const pkDate = ms => new Date(ms + PK_OFFSET).toISOString().slice(0, 10);
const pkHour = ms => new Date(ms + PK_OFFSET).getUTCHours();
const day = v => String(v || '').slice(0, 10);
const addDays = (ymd, n) => new Date(Date.parse(ymd + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10);
const daysBetween = (a, b) => Math.round((Date.parse(day(b) + 'T00:00:00Z') - Date.parse(day(a) + 'T00:00:00Z')) / 86400000);
const num = n => Math.round(Number(n) || 0).toLocaleString('en-US');
const fmt = n => 'Rs ' + num(n);
const rs = n => num(n) + ' روپے';

const MONTHS_UR = ['جنوری', 'فروری', 'مارچ', 'اپریل', 'مئی', 'جون', 'جولائی', 'اگست', 'ستمبر', 'اکتوبر', 'نومبر', 'دسمبر'];
const dateUr = ymd => { const [y, m, d] = day(ymd).split('-').map(Number); return `${d} ${MONTHS_UR[m - 1]} ${y}`; };

function config(settings) {
  return { ...DEFAULTS, ...((settings && settings.waAuto) || {}) };
}

const shopNameOf = settings => String((settings && (settings.businessName || settings.shopName)) || 'Warraich Corporation').trim();

// 923xxxxxxxxx, or '' when it is not a Pakistani mobile number.
function pkMobile(raw) {
  const m = /^(?:0092|92|0)?(3\d{9})$/.exec(String(raw || '').replace(/\D/g, ''));
  return m ? '92' + m[1] : '';
}

function planCreatedMs(pl) {
  if (pl.createdAt) return Date.parse(pl.createdAt);
  const m = /^pl_([0-9a-z]+)$/.exec(pl.id || '');
  return m ? parseInt(m[1], 36) : 0;
}

// Marked paid is not always fully paid: amountPaid holds the cash that came.
const cashOf = s => (s.amountPaid != null ? Number(s.amountPaid) || 0 : Number(s.amount) || 0);
const sum = (a, f) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const byDue = pl => (pl.schedule || []).filter(Boolean).slice().sort((a, b) => day(a.dueDate).localeCompare(day(b.dueDate)) || a.n - b.n);

// Same totals as the plan page: the advance is part of the price.
function planMoney(pl) {
  const sched = byDue(pl);
  const paidRows = sched.filter(s => s.paid);
  const down = Number(pl.down) || 0;
  const total = down + sum(sched, s => s.amount);
  const cash = sum(paidRows, cashOf);
  return { total, down, cash, remaining: Math.max(0, total - down - cash), paidCount: paidRows.length, count: sched.length };
}

const lines = a => a.filter(x => x != null && x !== false).join('\n');
const hello = name => `السلام علیکم ${String(name || '').trim()}`.trim();
const planLines = (product, plan) => [
  product && product.name && !product.missing ? `چیز: ${product.name}` : null,
  plan.voucherNo ? `وؤچر نمبر: ${plan.voucherNo}` : null,
];

function reminderText({ shopName, customer, product, plan, s, today }) {
  const d = daysBetween(today, s.dueDate);
  const older = byDue(plan).filter(x => !x.paid && x.n !== s.n && x.dueDate && day(x.dueDate) < today && day(x.dueDate) < day(s.dueDate));
  const when = d > 1 ? `قسط کی تاریخ میں ${d} دن باقی ہیں۔` : d === 1 ? 'قسط کی تاریخ کل ہے۔' : d === 0 ? 'قسط کی تاریخ آج ہے۔'
    : d === -1 ? 'قسط کی تاریخ کل گزر چکی ہے۔' : `قسط کی تاریخ کو ${-d} دن گزر چکے ہیں۔`;
  return lines([
    hello(customer && customer.name),
    `${shopName} کی طرف سے قسط کی یاد دہانی۔`,
    '',
    ...planLines(product, plan),
    `قسط: ${s.n} (کل ${(plan.schedule || []).length})`,
    `رقم: ${rs(s.amount)}`,
    `تاریخ: ${dateUr(s.dueDate)}`,
    '',
    when,
    older.length ? `اس سے پہلے کی ${older.length === 1 ? 'ایک قسط' : older.length + ' قسطیں'} بھی باقی ${older.length === 1 ? 'ہے' : 'ہیں'}: ${rs(sum(older, x => x.amount))}` : null,
    'اگر آپ ادائیگی کر چکے ہیں تو اس پیغام کو نظر انداز کر دیں۔',
    'شکریہ',
  ]);
}

function receiptText({ shopName, customer, product, plan, items }) {
  const m = planMoney(plan);
  const short = Math.min(m.remaining, sum(items, s => Math.max(0, (Number(s.amount) || 0) - cashOf(s))));
  const next = byDue(plan).find(x => !x.paid);
  return lines([
    hello(customer.name),
    `${shopName} کو آپ کی ادائیگی مل گئی ہے۔`,
    '',
    ...planLines(product, plan),
    `قسط: ${items.map(s => s.n).join('، ')} (کل ${m.count})`,
    `وصول شدہ رقم: ${rs(sum(items, cashOf))}`,
    `تاریخ: ${dateUr(items[0].paidDate)}`,
    short > 0 ? `اس ادائیگی میں سے ابھی باقی: ${rs(short)}` : null,
    '',
    m.remaining > 0 ? `کل باقی رقم: ${rs(m.remaining)}` : null,
    next && next.dueDate ? `اگلی قسط: ${rs(next.amount)}، ${dateUr(next.dueDate)}` : null,
    !next && !m.remaining ? 'آپ کی تمام قسطیں مکمل ہو گئی ہیں۔' : null,
    'شکریہ',
  ]);
}

function statementText({ shopName, customer, product, plan, today }) {
  const m = planMoney(plan);
  const unpaid = byDue(plan).filter(x => !x.paid && x.dueDate);
  const late = unpaid.filter(x => day(x.dueDate) < today);
  const next = unpaid.find(x => day(x.dueDate) >= today);
  return lines([
    hello(customer.name),
    `${shopName} کی طرف سے آپ کا حساب، ${dateUr(today)}`,
    '',
    ...planLines(product, plan),
    `کل قیمت: ${rs(m.total)}`,
    m.down ? `ایڈوانس: ${rs(m.down)}` : null,
    `قسطوں میں ادا: ${rs(m.cash)} (قسط ${m.paidCount}، کل ${m.count})`,
    `باقی رقم: ${rs(m.remaining)}`,
    late.length ? `جن قسطوں کی تاریخ گزر گئی: ${late.length}، رقم ${rs(sum(late, x => x.amount))}` : null,
    next ? `اگلی قسط: ${rs(next.amount)}، ${dateUr(next.dueDate)}` : null,
    'شکریہ',
  ]);
}

// balance > 0: the person owes the shop. It is the net of money given and taken.
function udharText({ shopName, name, balance }) {
  if (balance < 0) return lines([hello(name), `${shopName} کی طرف سے ادھار کا حساب۔`, '', `ہمارے ذمے آپ کی رقم: ${rs(-balance)}`, 'شکریہ']);
  return lines([
    hello(name),
    `${shopName} کی طرف سے ادھار کی یاد دہانی۔`,
    '',
    `آپ کے ذمے باقی رقم: ${rs(balance)}`,
    'اگر آپ ادائیگی کر چکے ہیں تو اس پیغام کو نظر انداز کر دیں۔',
    'شکریہ',
  ]);
}

// Who should get an Udhar reminder: a reminder date that has come, or a late entry.
function udharDue(shop, today) {
  const settings = shop.settings || {};
  const metaAll = settings.udharMeta || {};
  const people = new Map();
  for (const u of shop.udpiEntries || []) {
    if (!u || u._deleted || u.returned || !String(u.person || '').trim()) continue;
    const name = u.person.trim();
    const p = people.get(name.toLowerCase()) || { name, balance: 0, late: false };
    const left = (Number(u.amount) || 0) - (Number(u.returnedAmount) || 0);
    p.balance += u.direction === 'lent' ? left : -left;
    if (u.direction === 'lent' && u.dueDate && day(u.dueDate) < today) p.late = true;
    people.set(name.toLowerCase(), p);
  }
  return [...people.entries()].map(([key, p]) => {
    const meta = metaAll[p.name] || {};
    const c = (shop.customers || []).find(x => x && !x._deleted && x.phone && String(x.name || '').trim().toLowerCase() === key);
    return { key, name: p.name, balance: p.balance, phone: pkMobile(meta.phone || (c && c.phone)), due: p.late || !!(meta.reminderDate && day(meta.reminderDate) <= today) };
  }).filter(p => p.balance > 0 && p.due && p.phone)
    .map(p => ({ ...p, text: udharText({ shopName: shopNameOf(settings), name: p.name, balance: p.balance }) }));
}

function ownerText({ shopName, plans, today }) {
  const rows = plans.flatMap(pl => (pl.schedule || []).filter(Boolean).map(s => ({ pl, s })));
  const got = rows.filter(({ s }) => s.paid && day(s.paidDate) === today);
  const late = rows.filter(({ pl, s }) => !s.paid && s.dueDate && day(s.dueDate) < today && pl.status !== 'completed');
  const tomorrow = rows.filter(({ pl, s }) => !s.paid && day(s.dueDate) === addDays(today, 1) && pl.status !== 'completed');
  const made = plans.filter(pl => { const t = planCreatedMs(pl); return t && pkDate(t) === today; });
  return lines([
    `${shopName}: daily summary, ${today}`,
    '',
    `Installments collected: ${fmt(sum(got, x => cashOf(x.s)))} (${got.length})`,
    `New plans: ${made.length}${made.length ? `, advance ${fmt(sum(made, p => p.down))}` : ''}`,
    `Overdue: ${new Set(late.map(x => x.pl.id)).size} plans, ${fmt(sum(late, x => x.s.amount))}`,
    `Due the next day: ${tomorrow.length}, ${fmt(sum(tomorrow, x => x.s.amount))}`,
  ]);
}

/**
 * `anyHour` is for the preview: it shows the whole day's messages at once.
 * @returns {{ messages: {key,keys,kind,phone,text}[], state, pending }} state is the
 * updated sent log minus pruned keys; the caller marks every one of a message's
 * `keys` sent, and only after a successful send.
 */
function buildQueue(shop, prevState, now = Date.now(), { anyHour = false } = {}) {
  const settings = shop.settings || {};
  const cfg = config(settings);
  const state = { baseline: !!(prevState && prevState.baseline), sent: { ...((prevState && prevState.sent) || {}) } };
  const messages = [];
  if (!cfg.enabled) return { messages, state, pending: 0 };

  const today = pkDate(now);
  const hour = pkHour(now);
  const from = h => anyHour || hour >= h;
  const awake = anyHour || (hour >= FIRST_HOUR && hour < LAST_HOUR);
  const shopName = shopNameOf(settings);
  const customers = new Map((shop.customers || []).filter(c => c && !c._deleted).map(c => [c.id, c]));
  const products = new Map((shop.products || []).filter(p => p && !p._deleted).map(p => [p.id, p]));
  const plans = (shop.plans || []).filter(p => p && !p._deleted);
  const reach = plans.map(plan => {
    const customer = customers.get(plan.customerId);
    return { plan, customer, product: products.get(plan.productId), phone: customer ? pkMobile(customer.phone) : '' };
  }).filter(r => r.phone);
  const active = reach.filter(r => r.plan.status !== 'completed');
  const push = (keys, kind, phone, text) => messages.push({ key: keys[0], keys, kind, phone, text });

  // First run: everything already paid counts as receipted, so turning the pack on
  // doesn't send receipts for the shop's whole history. A payment that was undone is
  // forgotten, so the customer gets a receipt when it is really paid.
  plans.forEach(pl => (pl.schedule || []).filter(Boolean).forEach(s => {
    const key = `rcpt:${pl.id}:${s.n}`;
    if (!s.paid) delete state.sent[key];
    else if (!state.baseline) state.sent[key] = today;
  }));
  if (!state.baseline) state.sent[`owner:${addDays(today, -1)}`] = today;
  state.baseline = true;

  if (cfg.ownerSummary) {
    const phone = pkMobile(cfg.ownerPhone);
    // The shop PC may be off by the summary hour; then it goes out next morning.
    const nights = [!anyHour && awake && addDays(today, -1), from(cfg.summaryHour) && today].filter(Boolean);
    for (const d of nights) if (phone && !state.sent[`owner:${d}`]) push([`owner:${d}`], 'owner', phone, ownerText({ shopName, plans, today: d }));
  }

  if (cfg.receipts && awake) {
    for (const r of reach) {
      // A plan changed minutes ago may still be corrected or undone at the counter.
      const changed = Date.parse(r.plan.updatedAt || '');
      if (!anyHour && changed <= now && now - changed < SETTLE_MS) continue;
      const byDate = new Map();
      for (const s of byDue(r.plan)) {
        if (!s.paid || !s.paidDate || !(cashOf(s) > 0) || state.sent[`rcpt:${r.plan.id}:${s.n}`]) continue;
        const ago = daysBetween(s.paidDate, today);
        if (!(ago >= 0 && ago <= 3)) continue;
        byDate.set(day(s.paidDate), [...(byDate.get(day(s.paidDate)) || []), s]);
      }
      for (const items of byDate.values()) push(items.map(s => `rcpt:${r.plan.id}:${s.n}`), 'receipt', r.phone, receiptText({ ...r, shopName, items }));
    }
  }

  if (cfg.reminders && awake && from(cfg.reminderHour)) {
    for (const r of active) {
      for (const s of byDue(r.plan)) {
        if (s.paid || !s.dueDate) continue;
        // A day or two of grace, so a missed run or a full queue doesn't lose it.
        const d = daysBetween(today, s.dueDate);
        const kind = d >= 1 && d <= 3 ? 'due3' : d === 0 ? 'due0' : d <= -3 && d >= -5 ? 'late3' : null;
        const key = `${kind}:${r.plan.id}:${s.n}:${day(s.dueDate)}`;
        if (kind && !state.sent[key]) push([key], kind, r.phone, reminderText({ ...r, shopName, s, today }));
      }
    }
  }

  if (cfg.monthly && awake && today.slice(8) <= '03' && from(cfg.reminderHour)) {
    for (const r of active) {
      const key = `stmt:${r.plan.id}:${today.slice(0, 7)}`;
      if (!state.sent[key] && planMoney(r.plan).remaining) push([key], 'monthly', r.phone, statementText({ ...r, shopName, today }));
    }
  }

  if (cfg.udhar && awake && from(cfg.reminderHour) && new Date(today + 'T00:00:00Z').getUTCDay() === 1) {
    for (const p of udharDue(shop, today)) {
      const key = `udhar:${p.key}:${today}`;
      if (!state.sent[key]) push([key], 'udhar', p.phone, p.text);
    }
  }

  // Forget keys older than 60 days; nothing that old can qualify again.
  const cutoff = addDays(today, -60);
  for (const k of Object.keys(state.sent)) if (state.sent[k] < cutoff) delete state.sent[k];

  // On a full day the ones that cannot wait until tomorrow go first.
  const rank = m => ({ owner: 0, receipt: 1, due0: 2 }[m.kind] ?? 3);
  messages.sort((a, b) => rank(a) - rank(b));

  return { messages: messages.slice(0, cfg.maxPerRun), state, pending: messages.length };
}

module.exports = { buildQueue, config, DEFAULTS, pkDate, pkMobile, shopNameOf, reminderText, udharText, udharDue };
