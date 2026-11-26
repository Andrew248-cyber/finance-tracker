import type { TextColor } from './AppText';

/**
 * Color for a signed net amount: gain = green, loss = red, zero = neutral grey.
 * One function so every screen applies the same rule. Before Phase 7, four
 * screens each had their own (inconsistent) version of this.
 */
export function netAmountColor(cents: number): TextColor {
  if (cents > 0) return 'income';
  if (cents < 0) return 'expense';
  return 'muted';
}
