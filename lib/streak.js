/**
 * Days are plain "YYYY-MM-DD" strings in the learner's own time zone, so that
 * studying at 1am in India counts for that day and not the one before.
 */
const DAY_MS = 24 * 60 * 60 * 1000;
const DAY_FORMAT = /^\d{4}-\d{2}-\d{2}$/;

/** Today in the browser's time zone. */
export function localDay(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** The day `amount` days after (or before, if negative) `day`. */
export function addDays(day, amount) {
  return new Date(Date.parse(`${day}T00:00:00Z`) + amount * DAY_MS).toISOString().slice(0, 10);
}

/**
 * The day sent by a browser, if it could really be "today" somewhere on Earth.
 * Otherwise today in UTC, so nobody can fill in a streak for days gone by.
 */
export function cleanDay(value) {
  const today = new Date().toISOString().slice(0, 10);
  if (typeof value !== "string" || !DAY_FORMAT.test(value)) return today;
  return [addDays(today, -1), today, addDays(today, 1)].includes(value) ? value : today;
}

/**
 * Current and longest run of days in a row. A streak is still alive until the
 * end of the day after the last active one.
 */
export function computeStreak(days, today) {
  const active = new Set(days);

  let longest = 0;
  let run = 0;
  let previous = null;
  for (const day of [...active].sort()) {
    run = previous && addDays(previous, 1) === day ? run + 1 : 1;
    longest = Math.max(longest, run);
    previous = day;
  }

  const activeToday = active.has(today);
  let current = 0;
  let day = activeToday ? today : addDays(today, -1);
  while (active.has(day)) {
    current += 1;
    day = addDays(day, -1);
  }

  return { current, longest, activeToday };
}
