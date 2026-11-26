import type { Cents } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { parseAmountToCents, type AmountParseError } from '@/utils/money';

const MESSAGES: Record<AmountParseError, string> = {
  empty: 'Enter a monthly amount.',
  invalid_format: 'Enter a valid amount, like 400 or 400.00.',
  too_many_decimals: 'Use at most 2 decimal places.',
  too_large: 'That amount is too large.',
};

/**
 * Validates the monthly limit typed by the user. Reuses the same money parser
 * as transactions, so "$1,200.50" works in both places.
 *
 * Zero is rejected on purpose: a $0 budget is almost always a mistake, and
 * "stop tracking this category" has its own explicit Remove action.
 */
export function validateBudgetAmount(text: string): Result<Cents, string> {
  const parsed = parseAmountToCents(text);
  if (!parsed.ok) return err(MESSAGES[parsed.error]);
  if (parsed.data === 0) return err('Budget must be greater than zero. To stop tracking, remove the budget.');
  return ok(parsed.data);
}
