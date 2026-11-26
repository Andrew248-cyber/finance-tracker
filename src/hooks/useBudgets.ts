import { useCallback, useMemo } from 'react';

import type { ExpenseCategoryId } from '@/constants/categories';
import { buildBudgetOverview, dailyAllowance } from '@/services/budgets';
import type { Budget } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { currentMonthKey, daysLeftInMonth, todayIso } from '@/utils/date';
import { validateBudgetAmount } from '@/validation/budget';
import { useFinance, useFinanceData } from './useFinance';

export type SaveBudgetError = { kind: 'validation'; message: string } | { kind: 'storage'; message: string };

/** Budgets for the current month, plus actions to set or remove a budget. */
export function useBudgets() {
  const { apply } = useFinance();
  const { budgets, transactions } = useFinanceData();
  // Each value comes from its own call rather than a shared `today` variable.
  // The React Compiler can't see types, so it assumes a function receiving
  // `today` might mutate it, and anything derived from it (like `month`)
  // could then change after being memoized. Independent calls avoid that.
  const month = currentMonthKey();
  const daysLeft = daysLeftInMonth(todayIso());

  const overview = useMemo(() => buildBudgetOverview(budgets, transactions, month), [budgets, transactions, month]);

  const getBudget = useCallback(
    (categoryId: ExpenseCategoryId): Budget | undefined => budgets.find((b) => b.categoryId === categoryId),
    [budgets],
  );

  /** This month's spending in one category (budgeted or not). */
  const spentThisMonth = useCallback(
    (categoryId: ExpenseCategoryId): number =>
      overview.items.find((i) => i.categoryId === categoryId)?.spentCents ??
      overview.unbudgeted.find((u) => u.categoryId === categoryId)?.spentCents ??
      0,
    [overview],
  );

  const setBudget = useCallback(
    async (categoryId: ExpenseCategoryId, amountText: string): Promise<Result<void, SaveBudgetError>> => {
      const amount = validateBudgetAmount(amountText);
      if (!amount.ok) return err({ kind: 'validation', message: amount.error });

      const saved = await apply({
        type: 'budget/set',
        budget: { categoryId, monthlyLimitCents: amount.data, updatedAt: new Date().toISOString() },
      });
      return saved.ok ? ok(undefined) : err({ kind: 'storage', message: saved.error.message });
    },
    [apply],
  );

  const removeBudget = useCallback(
    async (categoryId: ExpenseCategoryId): Promise<Result<void, SaveBudgetError>> => {
      const saved = await apply({ type: 'budget/removed', categoryId });
      return saved.ok ? ok(undefined) : err({ kind: 'storage', message: saved.error.message });
    },
    [apply],
  );

  return {
    overview,
    daysLeft,
    dailyAllowanceCents: dailyAllowance(overview.total.remainingCents, daysLeft),
    getBudget,
    spentThisMonth,
    setBudget,
    removeBudget,
  };
}
