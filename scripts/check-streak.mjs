// node scripts/check-streak.mjs — the streak's arithmetic (utils/streak.js).
import assert from "node:assert/strict";
import {
  amplitudesOf,
  dayOf,
  lastDays,
  longestOf,
  streakOf,
} from "../app/(core)/utils/streak.js";

assert.equal(dayOf(new Date(2027, 0, 5, 23, 59)), "2027-01-05");
assert.equal(streakOf([], "2027-01-01"), 0);
assert.equal(streakOf(["2027-01-01"], "2027-01-01"), 1);
// Across a year, in any order, with repeats.
assert.equal(
  streakOf(
    ["2026-12-30", "2027-01-01", "2026-12-31", "2027-01-01"],
    "2027-01-01"
  ),
  3
);
// Not yet continued today, then broken.
assert.equal(streakOf(["2026-12-31", "2026-12-30"], "2027-01-01"), 2);
assert.equal(streakOf(["2026-12-30"], "2027-01-01"), 0);
// Across the days when the clocks change.
assert.equal(streakOf(["2027-03-27", "2027-03-28"], "2027-03-29"), 2);
assert.deepEqual(lastDays("2027-01-02", 3), [
  "2026-12-31",
  "2027-01-01",
  "2027-01-02",
]);

assert.equal(longestOf([]), 0);
// Unsorted, with a repeat, across a year; the longest is not the last.
assert.equal(
  longestOf([
    "2027-01-01",
    "2027-01-05",
    "2026-12-31",
    "2026-12-30",
    "2027-01-01",
  ]),
  3
);

// Grows with every push, never past 1, and dies down without.
const swing = amplitudesOf([...Array(100).fill(true), false]);
assert.ok(swing[0] > 0 && swing[1] > swing[0] && swing[99] <= 1);
assert.ok(swing[100] < swing[99]);
assert.deepEqual(amplitudesOf([false, false]), [0, 0]);
console.log("streak: ok");
