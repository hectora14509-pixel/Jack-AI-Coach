/** Monday 00:00 local time of the week containing `date` (defaults to now). */
export function startOfWeek(date: Date = new Date()): Date {
  const result = new Date(date);
  const day = result.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  result.setDate(result.getDate() + diff);
  result.setHours(0, 0, 0, 0);
  return result;
}

export function getTimeOfDayGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 18) return 'Good afternoon';
  return 'Good evening';
}

/** Midnight local time of `date` (defaults to now). */
export function startOfDay(date: Date = new Date()): Date {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
}

/** Midnight local time of the day after `date` (defaults to now). */
export function startOfNextDay(date: Date = new Date()): Date {
  const result = startOfDay(date);
  result.setDate(result.getDate() + 1);
  return result;
}

/** YYYY-MM-DD for `date` in local time (defaults to now) — matches Postgres `date` columns. */
export function toDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}
