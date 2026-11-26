import {
  isExpenseCategoryId,
  isIncomeCategoryId,
  type CategoryId,
} from '@/constants/categories';
import type {
  ExpenseTransaction,
  IncomeTransaction,
  IsoDate,
  Transaction,
  TransactionType,
} from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { isValidIsoDate } from '@/utils/date';
import { centsToInputString, parseAmountToCents, type AmountParseError } from '@/utils/money';

export const MAX_DESCRIPTION_LENGTH = 80;

/**
 * What the form holds: raw, unvalidated user input. Note `amountText` is a
 * STRING. We keep exactly what the user typed ("12.", "0.5") and only
 * convert to cents on submit. Converting on every keystroke would fight the
 * user (typing "12." would snap back to "12").
 */
export interface TransactionFormValues {
  type: TransactionType;
  amountText: string;
  description: string;
  categoryId: CategoryId | null;
  date: string;
}

export type TransactionField = 'amount' | 'description' | 'categoryId' | 'date';
export type TransactionFieldErrors = Partial<Record<TransactionField, string>>;

type MetaKeys = 'id' | 'createdAt' | 'updatedAt';

/**
 * A validated transaction minus the fields the system assigns.
 *
 * Why not `Omit<Transaction, MetaKeys>`? `Omit` is not "distributive". On a
 * union it merges the members first, losing the link between `type` and
 * `categoryId`. Omitting from each member separately keeps the union intact.
 */
export type TransactionDraft = Omit<ExpenseTransaction, MetaKeys> | Omit<IncomeTransaction, MetaKeys>;

const AMOUNT_MESSAGES: Record<AmountParseError, string> = {
  empty: 'Enter an amount.',
  invalid_format: 'Enter a valid amount, like 12.50.',
  too_many_decimals: 'Use at most 2 decimal places.',
  too_large: 'That amount is too large.',
};

/**
 * Checks every field and collects ALL errors at once (not just the first),
 * so the user can fix everything in one pass.
 *
 * `today` is a parameter, not `new Date()` inside, so tests are deterministic
 * and the function stays pure.
 */
export function validateTransaction(
  values: TransactionFormValues,
  today: IsoDate,
): Result<TransactionDraft, TransactionFieldErrors> {
  const errors: TransactionFieldErrors = {};

  const amount = parseAmountToCents(values.amountText);
  if (!amount.ok) errors.amount = AMOUNT_MESSAGES[amount.error];
  else if (amount.data === 0) errors.amount = 'Amount must be greater than zero.';

  const description = values.description.trim();
  if (description === '') errors.description = 'Enter a description.';
  else if (description.length > MAX_DESCRIPTION_LENGTH) {
    errors.description = `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`;
  }

  const date = values.date.trim();
  if (!isValidIsoDate(date)) errors.date = 'Enter a real date as YYYY-MM-DD.';
  else if (date > today) errors.date = "Date can't be in the future."; // ISO strings compare correctly

  const { categoryId } = values;
  const categoryMatchesType =
    values.type === 'expense' ? isExpenseCategoryId(categoryId) : isIncomeCategoryId(categoryId);
  if (!categoryMatchesType) errors.categoryId = 'Choose a category.';

  if (Object.keys(errors).length > 0 || !amount.ok) return err(errors);

  // Build the draft per branch so TypeScript can prove the category matches the type.
  if (values.type === 'expense' && isExpenseCategoryId(categoryId)) {
    return ok({ type: 'expense', categoryId, amountCents: amount.data, description, date });
  }
  if (values.type === 'income' && isIncomeCategoryId(categoryId)) {
    return ok({ type: 'income', categoryId, amountCents: amount.data, description, date });
  }
  return err({ categoryId: 'Choose a category.' }); // unreachable; satisfies the compiler
}

/** Blank form for "add". Defaults to an expense dated today (the most common case). */
export function emptyTransactionForm(today: IsoDate): TransactionFormValues {
  return { type: 'expense', amountText: '', description: '', categoryId: null, date: today };
}

/** Pre-filled form for "edit". */
export function transactionToForm(t: Transaction): TransactionFormValues {
  return {
    type: t.type,
    amountText: centsToInputString(t.amountCents),
    description: t.description,
    categoryId: t.categoryId,
    date: t.date,
  };
}
