import { useCallback, useMemo } from 'react';

import { createTransaction, editTransaction, sortByNewest } from '@/services/transactions';
import type { Transaction } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { todayIso } from '@/utils/date';
import { createId } from '@/utils/id';
import {
  validateTransaction,
  type TransactionFieldErrors,
  type TransactionFormValues,
} from '@/validation/transaction';
import { useFinance, useFinanceData } from './useFinance';

/** Why a save didn't happen. The form shows these differently. */
export type SaveTransactionError =
  | { kind: 'validation'; fieldErrors: TransactionFieldErrors }
  | { kind: 'not_found' }
  | { kind: 'storage'; message: string };

/**
 * The screens' single entry point for transactions. This is the "glue" layer:
 *
 *   form values -> validation -> service (build object) -> apply (state + storage)
 *
 * Screens never call the reducer, repository or services directly. They call
 * `add(values)` and get back a Result telling them what happened.
 */
export function useTransactions() {
  const { apply } = useFinance();
  const { transactions } = useFinanceData();

  // useMemo: only re-sort when the list actually changes, not on every render.
  const sorted = useMemo(() => sortByNewest(transactions), [transactions]);

  const getById = useCallback(
    (id: string): Transaction | undefined => transactions.find((t) => t.id === id),
    [transactions],
  );

  const add = useCallback(
    async (values: TransactionFormValues): Promise<Result<Transaction, SaveTransactionError>> => {
      const validated = validateTransaction(values, todayIso());
      if (!validated.ok) return err({ kind: 'validation', fieldErrors: validated.error });

      const transaction = createTransaction(validated.data, { id: createId(), nowIso: new Date().toISOString() });
      const saved = await apply({ type: 'transaction/added', transaction });
      return saved.ok ? ok(transaction) : err({ kind: 'storage', message: saved.error.message });
    },
    [apply],
  );

  const update = useCallback(
    async (id: string, values: TransactionFormValues): Promise<Result<Transaction, SaveTransactionError>> => {
      const existing = getById(id);
      if (!existing) return err({ kind: 'not_found' });

      const validated = validateTransaction(values, todayIso());
      if (!validated.ok) return err({ kind: 'validation', fieldErrors: validated.error });

      const transaction = editTransaction(existing, validated.data, new Date().toISOString());
      const saved = await apply({ type: 'transaction/updated', transaction });
      return saved.ok ? ok(transaction) : err({ kind: 'storage', message: saved.error.message });
    },
    [apply, getById],
  );

  const remove = useCallback(
    async (id: string): Promise<Result<void, SaveTransactionError>> => {
      const saved = await apply({ type: 'transaction/deleted', id });
      return saved.ok ? ok(undefined) : err({ kind: 'storage', message: saved.error.message });
    },
    [apply],
  );

  return { transactions: sorted, getById, add, update, remove };
}
