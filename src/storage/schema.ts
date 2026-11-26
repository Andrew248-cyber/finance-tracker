import { isExpenseCategoryId, isIncomeCategoryId } from '@/constants/categories';
import type { Budget, Transaction } from '@/types/finance';
import { isValidIsoDate } from '@/utils/date';
import { MAX_AMOUNT_CENTS } from '@/utils/money';

/**
 * Runtime validation for data loaded from storage.
 *
 * TypeScript types disappear when the app is compiled. `JSON.parse` returns
 * `any`, and if we just cast it (`as Transaction[]`), a corrupted or
 * outdated record would flow through the app and crash somewhere far away.
 * Type guards check the actual values, and TypeScript trusts them afterwards.
 */

type UnknownRecord = Record<string, unknown>;

export function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidAmount(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0 && value <= MAX_AMOUNT_CENTS;
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0;
}

export function isTransaction(value: unknown): value is Transaction {
  if (!isRecord(value)) return false;
  const base =
    isNonEmptyString(value.id) &&
    isValidAmount(value.amountCents) &&
    typeof value.description === 'string' &&
    typeof value.date === 'string' &&
    isValidIsoDate(value.date) &&
    isNonEmptyString(value.createdAt) &&
    isNonEmptyString(value.updatedAt);
  if (!base) return false;

  if (value.type === 'expense') return isExpenseCategoryId(value.categoryId);
  if (value.type === 'income') return isIncomeCategoryId(value.categoryId);
  return false;
}

export function isBudget(value: unknown): value is Budget {
  if (!isRecord(value)) return false;
  return (
    isExpenseCategoryId(value.categoryId) &&
    typeof value.monthlyLimitCents === 'number' &&
    Number.isSafeInteger(value.monthlyLimitCents) &&
    value.monthlyLimitCents >= 0 &&
    value.monthlyLimitCents <= MAX_AMOUNT_CENTS &&
    isNonEmptyString(value.updatedAt)
  );
}
