import { startOfWeek, toDateString } from '@/utils/date';

/**
 * Consecutive-day streak ending today. If today hasn't been logged yet, the
 * streak isn't considered broken (the day isn't over) — counting starts from
 * yesterday instead.
 */
export function calculateDailyStreak(loggedDates: Set<string>, today: Date = new Date()): number {
  let streak = 0;
  const cursor = new Date(today);
  let checkDate = toDateString(cursor);

  if (!loggedDates.has(checkDate)) {
    cursor.setDate(cursor.getDate() - 1);
    checkDate = toDateString(cursor);
  }

  while (loggedDates.has(checkDate)) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
    checkDate = toDateString(cursor);
  }

  return streak;
}

function hasLogInWeek(loggedDates: Set<string>, weekStart: Date): boolean {
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  for (const dateStr of loggedDates) {
    const date = new Date(dateStr);
    if (date >= weekStart && date < weekEnd) return true;
  }
  return false;
}

/**
 * Consecutive-week streak (at least one log per week) ending this week. Like
 * the daily streak, an incomplete current week doesn't break it.
 */
export function calculateWeeklyStreak(loggedDates: Set<string>, today: Date = new Date()): number {
  let streak = 0;
  const cursor = startOfWeek(today);

  if (!hasLogInWeek(loggedDates, cursor)) {
    cursor.setDate(cursor.getDate() - 7);
  }

  while (hasLogInWeek(loggedDates, cursor)) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 7);
  }

  return streak;
}

export function countLogsThisWeek(loggedDates: Set<string>, today: Date = new Date()): number {
  const weekStart = startOfWeek(today);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 7);

  let count = 0;
  for (const dateStr of loggedDates) {
    const date = new Date(dateStr);
    if (date >= weekStart && date < weekEnd) count += 1;
  }
  return count;
}
