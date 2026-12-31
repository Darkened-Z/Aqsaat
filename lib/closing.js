// Monthly and yearly closing: what the shop had, what came in and went out, what was
// not done, and what it has now. A closing is a saved copy, so editing an old entry
// later never changes a closed month.

const day = v => String(v || '').slice(0, 10);
const sum = (a, f) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const pad = n => String(n).padStart(2, '0');
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export const isYear = key => String(key).length === 4;

export function periodOf(key) {
  const [y, m] = String(key).split('-').map(Number);
  if (isYear(key)) return { key, kind: 'year', from: y + '-01-01', to: y + '-12-31', label: String(y) };
  return { key, kind: 'month', from: key + '-01', to: key + '-' + pad(new Date(y, m, 0).getDate()), label: MONTHS[m - 1] + ' ' + y };
}

// The closed month or year a day falls in, if any.
export const closedOn = (closings, d) => (closings || []).map(c => c && c.key && periodOf(c.key)).find(p => p && d >= p.from && d <= p.to) || null;

// The day a new entry belongs to: once a period is closed, the first day after it.
export function bookDay(closings, date) {
  let d = day(date);
  for (let p = closedOn(closings, d); p; p = closedOn(closings, d)) {
    const [y, m, n] = p.to.split('-').map(Number);
    const x = new Date(y, m - 1, n + 1);
    d = x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  }
  return d;
}

// The month a phone's lock is billed in: its plan's month when that was moved, else the
// month it was registered, or the next open one if that month had already been closed.
export function lockBillMonth(created, plan, closings) {
  const at = Date.parse(created);
  const reg = new Date(at + 5 * 3600000).toISOString().slice(0, 10);
  const booked = bookDay((closings || []).filter(c => Date.parse(c.closedAt) < at), reg);
  return [booked, day(plan && plan.bookDate)].sort()[1].slice(0, 7);
}

// Newest first, from the first month with any record up to this month.
export function periodKeys(firstDay, today, kind) {
  const out = [];
  let [y, m] = today.split('-').map(Number);
  const start = day(firstDay) && day(firstDay) <= today ? day(firstDay) : today;
  if (kind === 'year') { for (; y >= Number(start.slice(0, 4)); y--) out.push(String(y)); return out; }
  while (y + '-' + pad(m) >= start.slice(0, 7)) { out.push(y + '-' + pad(m)); m--; if (!m) { m = 12; y--; } }
  return out;
}

export const linesTotal = lines => sum(lines || [], l => l.amount);
export const hasLines = lines => (lines || []).some(l => l.amount != null);

// The last closing before this period: what it ended with is what this one starts with.
export function openingFor(closings, key) {
  const { from } = periodOf(key);
  const prev = (closings || []).filter(c => hasLines(c.lines) && periodOf(c.key).to < from)
    .sort((a, b) => periodOf(b.key).to.localeCompare(periodOf(a.key).to) || String(b.closedAt).localeCompare(String(a.closedAt)))[0];
  return prev ? { key: prev.key, label: periodOf(prev.key).label, lines: prev.lines, total: linesTotal(prev.lines) } : null;
}

/**
 * d = { plans, customers, ledger, udhar } without deleted rows; ledger without the
 * Udhar and plan rows, which are counted from their own books.
 * fn = { created, profitDay, profit, cash } so every figure follows the app's own rules.
 */
export function closingFigures(d, key, today, fn) {
  const p = periodOf(key);
  const end = p.to < today ? p.to : today;
  const inP = x => day(x) >= p.from && day(x) <= end;
  const name = new Map((d.customers || []).map(c => [c.id, c.name]));

  const sold = d.plans.filter(pl => { const x = day(fn.profitDay(pl)); return x >= p.from && x <= p.to; });
  const made = d.plans.filter(pl => inP(fn.created(pl)));
  const paidNow = [];
  const due = { count: 0, amount: 0, paidCount: 0, paid: 0, missCount: 0, miss: 0, short: 0 };
  const late = {};
  let left = 0;
  d.plans.forEach(pl => {
    const exists = day(fn.created(pl)) <= end;
    (pl.schedule || []).forEach(s => {
      const paid = s.paid && day(s.paidDate) <= end;
      if (paid && inP(s.paidDate)) paidNow.push(fn.cash(s));
      if (exists) left += s.amount - (paid ? fn.cash(s) : 0);
      if (!inP(s.dueDate)) return;
      due.count++; due.amount += s.amount;
      if (paid) { due.paidCount++; due.paid += Math.min(s.amount, fn.cash(s)); due.short += Math.max(0, s.amount - fn.cash(s)); return; }
      due.missCount++; due.miss += s.amount;
      const l = late[pl.id] || (late[pl.id] = { name: String(name.get(pl.customerId) || 'Unknown customer').trim(), voucher: pl.voucherNo || '', count: 0, amount: 0 });
      l.count++; l.amount += s.amount;
    });
  });

  const led = d.ledger.filter(l => inP(l.date));
  const cats = {};
  led.filter(l => l.type === 'expense').forEach(l => { const c = String(l.category || 'Other').trim(); cats[c] = (cats[c] || 0) + (Number(l.amount) || 0); });
  const all = Object.entries(cats).map(([label, amount]) => ({ label, amount })).sort((a, b) => b.amount - a.amount);
  const top = all.slice(0, 10), rest = all.slice(10);
  if (rest.length) top.push({ label: rest.length + ' other categories', amount: sum(rest, r => r.amount) });

  const ud = d.udhar.filter(u => inP(u.date));
  const profit = sum(sold, fn.profit);
  const expense = sum(led.filter(l => l.type === 'expense'), l => l.amount);
  const income = sum(led.filter(l => l.type === 'income'), l => l.amount);
  const lateList = Object.values(late).sort((a, b) => b.amount - a.amount);
  return {
    until: end,
    sold: { count: sold.length, value: sum(sold, pl => (pl.down || 0) + sum(pl.schedule || [], s => s.amount)), profit },
    installments: { count: paidNow.length, amount: sum(paidNow, x => x) },
    advance: sum(made, pl => pl.down),
    income, expense, expenses: top,
    net: profit + income - expense,
    due, late: lateList.slice(0, 10), lateMore: { count: Math.max(0, lateList.length - 10), amount: sum(lateList.slice(10), l => l.amount) },
    left,
    udhar: { given: sum(ud.filter(u => u.direction === 'lent'), u => u.amount), got: sum(ud.filter(u => u.direction === 'borrowed'), u => u.amount) },
  };
}

export function closingReport(d, key, today, fn) {
  const r = closingFigures(d, key, today, fn);
  if (!isYear(key)) return r;
  const last = today.slice(0, 4) === key ? Number(today.slice(5, 7)) : 12;
  r.months = [];
  for (let m = 1; m <= last; m++) {
    const f = closingFigures(d, key + '-' + pad(m), today, fn);
    if (f.sold.count || f.installments.amount || f.expense || f.income) {
      r.months.push({ label: MONTHS[m - 1], sold: f.sold.count, profit: f.sold.profit, got: f.installments.amount + f.advance, spent: f.expense, net: f.net });
    }
  }
  return r;
}

// What moved since the closing was saved, so an old entry edited later is noticed.
export function changedSince(saved, live) {
  return [
    ['Profit on sales', saved.sold.profit, live.sold.profit],
    ['Installments received', saved.installments.amount, live.installments.amount],
    ['Advance received', saved.advance, live.advance],
    ['Other income', saved.income, live.income],
    ['Expenses', saved.expense, live.expense],
  ].filter(([, a, b]) => Math.round(a) !== Math.round(b)).map(([label, was, now]) => ({ label, was, now }));
}
