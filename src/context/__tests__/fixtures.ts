import type { Budget, FinanceData, Transaction } from '@/types/finance';

// Shared test data. Not a test itself: package.json "testMatch" only runs
// *.test.ts files, so helpers like this can live next to the tests.

export const lunch: Transaction = {
  id: 't-lunch',
  type: 'expense',
  amountCents: 1250,
  description: 'Lunch',
  categoryId: 'food',
  date: '2026-11-26',
  createdAt: '2026-11-26T12:00:00.000Z',
  updatedAt: '2026-11-26T12:00:00.000Z',
};

export const paycheck: Transaction = {
  id: 't-pay',
  type: 'income',
  amountCents: 250000,
  description: 'Paycheck',
  categoryId: 'salary',
  date: '2026-11-15',
  createdAt: '2026-11-15T09:00:00.000Z',
  updatedAt: '2026-11-15T09:00:00.000Z',
};

export const foodBudget: Budget = {
  categoryId: 'food',
  monthlyLimitCents: 40000,
  updatedAt: '2026-11-01T00:00:00.000Z',
};

export const emptyData = (): FinanceData => ({ transactions: [], budgets: [] });
