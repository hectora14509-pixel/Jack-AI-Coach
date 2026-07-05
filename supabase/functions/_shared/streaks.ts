// Deno port of src/features/habits/streaks.ts's calculateDailyStreak — Deno
// Edge Functions and the Expo app can't share modules, so this pure function
// is deliberately duplicated here (see AGENTS.md convention). Keep both copies
// in sync if the streak rule ever changes.

function toDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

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
