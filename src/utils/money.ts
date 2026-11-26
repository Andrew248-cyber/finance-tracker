import type { Cents } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';

/** $100,000,000.00. Comfortably below Number.MAX_SAFE_INTEGER (~9e15). */
export const MAX_AMOUNT_CENTS: Cents = 10_000_000_000;

export type AmountParseError = 'empty' | 'invalid_format' | 'too_many_decimals' | 'too_large';

// Digits with optional thousands commas ("1,234"), or plain digits ("1234").
const WHOLE_PART = /^(\d{1,3}(,\d{3})+|\d+)$/;

/**
 * Converts user text like "12.5", "$1,234.56" or ".99" into integer cents.
 *
 * Why not `Math.round(parseFloat(text) * 100)`? Floats can't represent most
 * decimals exactly: 1.005 * 100 === 100.49999999999999. Rounding then gives
 * the wrong cent. Instead we split the *string* on "." and build the integer
 * from the digits, so no floating-point math ever happens.
 *
 * Negative input is rejected: the sign of a transaction comes from its type.
 */
export function parseAmountToCents(input: string): Result<Cents, AmountParseError> {
  const cleaned = input.trim().replace(/^\$/, '').trim();
  if (cleaned === '') return err('empty');

  const parts = cleaned.split('.');
  if (parts.length > 2) return err('invalid_format');

  const wholeRaw = parts[0] ?? '';
  const fractionRaw = parts[1];

  // Allow ".5" (empty whole part) but not "." alone.
  const whole = wholeRaw === '' ? '0' : wholeRaw;
  if (!WHOLE_PART.test(whole)) return err('invalid_format');

  let fraction = '00';
  if (fractionRaw !== undefined) {
    if (!/^\d*$/.test(fractionRaw)) return err('invalid_format');
    if (fractionRaw.length > 2) return err('too_many_decimals');
    if (wholeRaw === '' && fractionRaw === '') return err('invalid_format');
    fraction = fractionRaw.padEnd(2, '0'); // "5" -> "50", "" -> "00"
  }

  const wholeDigits = whole.replace(/,/g, '');
  // Reject absurdly long input before converting, so Number() stays exact.
  if (wholeDigits.replace(/^0+/, '').length > 12) return err('too_large');

  const cents = Number(wholeDigits) * 100 + Number(fraction);
  if (cents > MAX_AMOUNT_CENTS) return err('too_large');
  return ok(cents);
}

/** Adds thousands separators to a string of digits: "1234567" -> "1,234,567". */
function groupThousands(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export interface FormatOptions {
  /** Prefix positive values with "+" (useful for income rows). */
  showPlus?: boolean;
}

/**
 * Formats cents as USD: 123456 -> "$1,234.56", -500 -> "-$5.00".
 *
 * We format by hand instead of `Intl.NumberFormat` so output is identical on
 * iOS, Android and in Jest. JS engines differ slightly in Intl support.
 */
export function formatCents(cents: Cents, options: FormatOptions = {}): string {
  assertIntegerCents(cents);
  const abs = Math.abs(cents);
  const dollars = Math.trunc(abs / 100);
  const remainder = abs % 100;
  const body = `$${groupThousands(String(dollars))}.${String(remainder).padStart(2, '0')}`;

  if (cents < 0) return `-${body}`;
  if (cents > 0 && options.showPlus) return `+${body}`;
  return body;
}

/**
 * Short labels for chart axes, where space is tight:
 * 85000 -> "$850", 125000 -> "$1.3k", 2500000 -> "$25k", 150000000 -> "$1.5M".
 * Integer math only, so results are identical on every device.
 */
export function formatCompactCents(cents: Cents): string {
  assertIntegerCents(cents);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  const withTenths = (tenths: number, suffix: string) =>
    `${sign}$${Math.floor(tenths / 10)}${tenths % 10 === 0 ? '' : `.${tenths % 10}`}${suffix}`;

  const dollars = Math.round(abs / 100);
  if (dollars < 1000) return `${sign}$${dollars}`;

  const thousandTenths = Math.round(abs / 10_000); // 1 tenth of $1k = $100 = 10,000 cents
  if (thousandTenths < 10_000) return withTenths(thousandTenths, 'k');

  return withTenths(Math.round(abs / 10_000_000), 'M'); // 1 tenth of $1M = 10,000,000 cents
}

/**
 * Cents -> plain editable text for pre-filling a form: 1250 -> "12.50".
 * No "$" or commas, so it round-trips through parseAmountToCents.
 */
export function centsToInputString(cents: Cents): string {
  assertIntegerCents(cents);
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}${Math.trunc(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function sumCents(values: readonly Cents[]): Cents {
  return values.reduce((total, value) => total + value, 0);
}

/**
 * Integer percentage of `part` relative to `whole`, rounded to the nearest
 * whole percent. Returns 0 when `whole` is 0 (avoids division by zero / NaN).
 * May exceed 100 (e.g. 150% of a budget spent).
 */
export function percentOf(part: Cents, whole: Cents): number {
  if (whole === 0) return 0;
  return Math.round((part / whole) * 100);
}

/**
 * Defensive check: a non-integer here means a bug upstream (someone did float
 * math on money). Failing loudly in development beats silently showing $0.1.
 */
function assertIntegerCents(cents: number): void {
  if (!Number.isSafeInteger(cents)) {
    throw new Error(`Expected integer cents, received ${cents}`);
  }
}
