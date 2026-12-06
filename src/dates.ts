/** Local-date helpers. All dates are local "YYYY-MM-DD" strings. */
export function toDateStr(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
export function parseDate(s: string): Date {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
}
export function addDays(s: string, n: number): string {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return toDateStr(d);
}
/** 0 = Monday ... 6 = Sunday */
export function weekdayIndex(s: string): number {
  return (parseDate(s).getDay() + 6) % 7;
}
/** Monday of the week containing s */
export function weekStart(s: string): string {
  return addDays(s, -weekdayIndex(s));
}
export function today(now = new Date()): string {
  return toDateStr(now);
}
export const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
