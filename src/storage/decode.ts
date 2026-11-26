import type { Budget, FinanceData, Transaction } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { migrateToCurrent } from './migrations';
import { isBudget, isTransaction } from './schema';

export type DecodeError = 'not_finance_data' | 'newer_version';

export interface Decoded {
  data: FinanceData;
  /** Records skipped because they were invalid or duplicated. */
  droppedRecords: number;
}

/**
 * Turns untrusted parsed JSON into valid FinanceData. Shared by two callers:
 *   - the repository, when loading from device storage
 *   - backup restore, when reading a file the user picked
 *
 * Steps: migrate old versions -> keep only valid records -> drop duplicates.
 * Invalid records are skipped (and counted) rather than failing everything.
 */
export function decodeFinanceData(raw: unknown): Result<Decoded, DecodeError> {
  const migrated = migrateToCurrent(raw);
  if (!migrated.ok) return err(migrated.error === 'newer_version' ? 'newer_version' : 'not_finance_data');

  const rawTransactions: unknown[] = Array.isArray(migrated.data.transactions) ? migrated.data.transactions : [];
  const rawBudgets: unknown[] = Array.isArray(migrated.data.budgets) ? migrated.data.budgets : [];

  // The reducer assumes ids (and budget categories) are unique, so enforce it here.
  const transactions = uniqueBy(rawTransactions.filter(isTransaction), (t: Transaction) => t.id);
  const budgets = uniqueBy(rawBudgets.filter(isBudget), (b: Budget) => b.categoryId);

  const droppedRecords = rawTransactions.length - transactions.length + (rawBudgets.length - budgets.length);
  return ok({ data: { transactions, budgets }, droppedRecords });
}

/** Keeps the first item for each key. */
function uniqueBy<T>(items: readonly T[], key: (item: T) => string): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const k = key(item);
    if (seen.has(k)) return false;
    seen.add(k);
    return true;
  });
}
