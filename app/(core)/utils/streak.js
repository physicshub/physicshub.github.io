// Days in a row, on the reader's own calendar. Days are YYYY-MM-DD strings.

/** @param {Date} [date] */
export const dayOf = (date = new Date()) =>
  [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0"))
    .join("-");

// In UTC, where every day lasts 24 hours.
const dayBefore = (day) =>
  new Date(Date.parse(`${day}T00:00:00Z`) - 86_400_000)
    .toISOString()
    .slice(0, 10);

/**
 * The streak that reaches today. One that stops yesterday still counts: there
 * is time until midnight to continue it.
 * @param {string[]} days
 * @param {string} today
 */
export function streakOf(days, today) {
  const active = new Set(days);
  let day = active.has(today) ? today : dayBefore(today);
  let count = 0;
  while (active.has(day)) {
    count += 1;
    day = dayBefore(day);
  }
  return count;
}

/**
 * `count` days in order, `today` last.
 * @param {string} today
 * @param {number} count
 */
export function lastDays(today, count) {
  const days = [today];
  while (days.length < count) days.unshift(dayBefore(days[0]));
  return days;
}
