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

/** The longest streak in `days`. @param {string[]} days */
export function longestOf(days) {
  const run = {};
  // In order, each day continues the run that ended the day before.
  for (const day of [...new Set(days)].sort())
    run[day] = (run[dayBefore(day)] ?? 0) + 1;
  return Math.max(0, ...Object.values(run));
}

/** What an oscillator keeps of its amplitude from one day to the next. */
const KEPT = 0.85;

/**
 * The streak as resonance: an oscillator with damping, pushed in step once per
 * active day. Its amplitude after each day, from 0 (at rest) towards 1.
 * @param {boolean[]} active
 */
export function amplitudesOf(active) {
  let amplitude = 0;
  return active.map(
    (pushed) => (amplitude = KEPT * amplitude + (pushed ? 1 - KEPT : 0))
  );
}
