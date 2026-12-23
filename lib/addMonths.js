// The same day `n` months on, kept inside the month: 31 Jan → 28 Feb → 31 Mar.
// setMonth alone rolls 31 Jan over to 3 Mar and leaves February without a date.
// `day` is the plan's own due day, so a clamped 28 Feb goes back to 31 in March.
export function addMonths(date, n, day = new Date(date).getDate()) {
  const d = new Date(date);
  d.setDate(1);
  d.setMonth(d.getMonth() + n);
  d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate()));
  return d;
}

// The due day to continue from `last`: the start date's day when `last` was only
// clamped to a short month, otherwise the day `last` really falls on.
export function dueDay(start, last) {
  const l = new Date(last), s = new Date(start).getDate();
  const monthEnd = new Date(l.getFullYear(), l.getMonth() + 1, 0).getDate();
  return l.getDate() === monthEnd && s > monthEnd ? s : l.getDate();
}
