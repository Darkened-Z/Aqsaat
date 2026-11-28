// How much of the running installment book sits on phones without a lock, for the
// Device Lock tab. A plan counts as locked while a claimed, active/lost phone is linked.

const pktToday = now => new Date(now + 5 * 3600000).toISOString().slice(0, 10);
const days = (a, b) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);
const amt = v => Math.round(Number(v) || 0);

export function lockCoverage(shopData, devices, now = Date.now()) {
  const today = pktToday(now);
  const locked = new Set((devices || [])
    .filter(d => d.claimed && ['active', 'lost'].includes(d.status) && d.plan_id).map(d => d.plan_id));
  const customers = shopData.customers || [];
  const out = {
    locked: { count: 0, remaining: 0 },
    unlocked: { count: 0, remaining: 0 },
    lateUnlocked: { count: 0, remaining: 0, overdue: 0 },
    lateLocked: { count: 0 },
    late: [],
  };
  for (const pl of shopData.plans || []) {
    if (!pl || pl._deleted || pl.status === 'completed') continue;
    const unpaid = (pl.schedule || []).filter(s => s && !s.paid);
    const remaining = unpaid.reduce((t, s) => t + amt(s.amount), 0);
    if (remaining <= 0) continue;
    const due = unpaid.filter(s => s.dueDate && s.dueDate < today);
    const isLocked = locked.has(pl.id);
    const g = isLocked ? out.locked : out.unlocked;
    g.count++; g.remaining += remaining;
    if (!due.length) continue;
    if (isLocked) { out.lateLocked.count++; continue; }
    const overdue = due.reduce((t, s) => t + amt(s.amount), 0);
    out.lateUnlocked.count++; out.lateUnlocked.remaining += remaining; out.lateUnlocked.overdue += overdue;
    const c = customers.find(x => x && x.id === pl.customerId);
    out.late.push({ planId: pl.id, voucherNo: pl.voucherNo || '', customer: c ? c.name : '', overdue,
      daysLate: Math.max(...due.map(s => days(today, s.dueDate))) });
  }
  out.late.sort((a, b) => b.overdue - a.overdue);
  out.late = out.late.slice(0, 8);
  return out;
}
