const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Due dates are calendar dates stored as UTC midnight (e.g. 2025-03-14T00:00:00Z).
 * Given the client's timezone offset (minutes, as returned by `Date#getTimezoneOffset()`),
 * returns UTC midnight of the client's *local* calendar date for "today".
 */
export function startOfClientDay(tzOffsetMinutes: number, now = new Date()): Date {
  const local = new Date(now.getTime() - tzOffsetMinutes * 60_000);
  return new Date(Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate()));
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * DAY_MS);
}

/** Real instant at which the client's current week (Monday 00:00 local) started. */
export function startOfClientWeek(tzOffsetMinutes: number, now = new Date()): Date {
  const today = startOfClientDay(tzOffsetMinutes, now);
  const daysSinceMonday = (today.getUTCDay() + 6) % 7;
  const mondayLocalMidnightAsUtc = addDays(today, -daysSinceMonday);
  return new Date(mondayLocalMidnightAsUtc.getTime() + tzOffsetMinutes * 60_000);
}

export function escapeRegex(input: string): string {
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
