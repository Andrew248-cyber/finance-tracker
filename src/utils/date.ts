import type { IsoDate, MonthKey } from '@/types/finance';

/**
 * Dates are stored as "YYYY-MM-DD" strings, not Date objects or timestamps.
 *
 * A Date is an instant in time. "Lunch on Nov 26" saved as an instant at
 * 11pm in New York becomes Nov 27 when viewed from London. A calendar-date
 * string has no timezone, so it can never shift. Bonus: the format sorts
 * correctly with plain string comparison ("2026-02-01" < "2026-11-26").
 *
 * When we must do arithmetic, we use UTC methods, which have no daylight-
 * saving jumps, so "add 1 day" is always exactly one calendar day.
 */

const MONTH_NAMES_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
] as const;

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;
const MONTH_KEY_PATTERN = /^(\d{4})-(\d{2})$/;

const pad2 = (n: number): string => String(n).padStart(2, '0');

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function daysInMonth(year: number, month: number): number {
  const days = [31, isLeapYear(year) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
  return days[month - 1] ?? 0;
}

/** True only for real calendar dates: rejects "2026-02-30" and "2026-13-01". */
export function isValidIsoDate(value: string): value is IsoDate {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return year >= 1900 && year <= 9999 && month >= 1 && month <= 12 && day >= 1 && day <= daysInMonth(year, month);
}

export function isValidMonthKey(value: string): value is MonthKey {
  const match = MONTH_KEY_PATTERN.exec(value);
  if (!match) return false;
  const month = Number(match[2]);
  return Number(match[1]) >= 1900 && month >= 1 && month <= 12;
}

/** Local calendar date of a Date object (what the user sees on their clock). */
export function toIsoDate(date: Date): IsoDate {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** `now` is injectable so tests don't depend on the real clock. */
export function todayIso(now: Date = new Date()): IsoDate {
  return toIsoDate(now);
}

function parseParts(iso: IsoDate): { year: number; month: number; day: number } {
  if (!isValidIsoDate(iso)) throw new Error(`Invalid ISO date: ${iso}`);
  const [year, month, day] = iso.split('-').map(Number) as [number, number, number];
  return { year, month, day };
}

export function addDays(iso: IsoDate, days: number): IsoDate {
  const { year, month, day } = parseParts(iso);
  // Date.UTC normalizes overflow: Nov 31 -> Dec 1, day 0 -> last day of prev month.
  const shifted = new Date(Date.UTC(year, month - 1, day + days));
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Days left in the month, counting today: Nov 26 -> 5 (26, 27, 28, 29, 30). */
export function daysLeftInMonth(today: IsoDate): number {
  const { year, month, day } = parseParts(today);
  return daysInMonth(year, month) - day + 1;
}

export function monthKeyOf(iso: IsoDate): MonthKey {
  return iso.slice(0, 7);
}

export function currentMonthKey(now: Date = new Date()): MonthKey {
  return monthKeyOf(toIsoDate(now));
}

export function addMonths(monthKey: MonthKey, months: number): MonthKey {
  if (!isValidMonthKey(monthKey)) throw new Error(`Invalid month key: ${monthKey}`);
  const [year, month] = monthKey.split('-').map(Number) as [number, number];
  // Work in "months since year 0" so the math is plain integers.
  const total = year * 12 + (month - 1) + months;
  return `${Math.floor(total / 12)}-${pad2((total % 12 + 12) % 12 + 1)}`;
}

/** Inclusive list of months, oldest first: ("2026-11", 3) -> ["2026-09","2026-10","2026-11"]. */
export function lastNMonths(endMonth: MonthKey, count: number): MonthKey[] {
  return Array.from({ length: count }, (_, i) => addMonths(endMonth, i - (count - 1)));
}

/** "2026-11" -> "Nov 2026" */
export function formatMonthLabel(monthKey: MonthKey): string {
  const [year, month] = monthKey.split('-').map(Number) as [number, number];
  return `${MONTH_NAMES_SHORT[month - 1] ?? '???'} ${year}`;
}

/** "2026-11" -> "Nov" (compact chart axis labels) */
export function formatMonthShort(monthKey: MonthKey): string {
  const month = Number(monthKey.slice(5, 7));
  return MONTH_NAMES_SHORT[month - 1] ?? '???';
}

/** "Today", "Yesterday", or "Nov 26, 2026". `today` is passed in so this stays pure/testable. */
export function formatRelativeDay(iso: IsoDate, today: IsoDate): string {
  if (iso === today) return 'Today';
  if (iso === addDays(today, -1)) return 'Yesterday';
  return formatDisplayDate(iso);
}

/** "2026-11-26" -> "Nov 26, 2026" */
export function formatDisplayDate(iso: IsoDate): string {
  const { year, month, day } = parseParts(iso);
  return `${MONTH_NAMES_SHORT[month - 1]} ${day}, ${year}`;
}
