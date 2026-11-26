import type { Budget, Transaction } from '@/types/finance';
import { budgetProgress, budgetStatus, buildBudgetOverview, dailyAllowance } from '../budgets';

let seq = 0;
const expense = (amountCents: number, categoryId: Extract<Transaction, { type: 'expense' }>['categoryId'], date = '2026-11-10'): Transaction => {
  seq += 1;
  return { id: `t${seq}`, type: 'expense', amountCents, categoryId, date, description: 'x', createdAt: 'c', updatedAt: 'u' };
};
const budget = (categoryId: Budget['categoryId'], monthlyLimitCents: number): Budget => ({
  categoryId,
  monthlyLimitCents,
  updatedAt: 'u',
});

describe('budgetStatus', () => {
  test.each([
    [0, 40000, 'on_track'],
    [31999, 40000, 'on_track'], // 79.99%
    [32000, 40000, 'warning'], // exactly 80%
    [40000, 40000, 'warning'], // exactly at the limit: not over yet
    [40001, 40000, 'over'], // one cent over
    [0, 0, 'on_track'],
    [1, 0, 'over'],
  ])('spent %p of %p -> %p', (spent, limit, status) => {
    expect(budgetStatus(spent, limit)).toBe(status);
  });
});

describe('budgetProgress', () => {
  it('computes remaining and percent', () => {
    expect(budgetProgress('food', 40000, 10000)).toEqual({
      categoryId: 'food',
      limitCents: 40000,
      spentCents: 10000,
      remainingCents: 30000,
      percentUsed: 25,
      status: 'on_track',
    });
  });

  it('goes negative and past 100% when over budget', () => {
    expect(budgetProgress('food', 40000, 50000)).toMatchObject({ remainingCents: -10000, percentUsed: 125, status: 'over' });
  });
});

describe('buildBudgetOverview', () => {
  const transactions: Transaction[] = [
    expense(10000, 'food'),
    expense(5000, 'food'),
    expense(45000, 'housing'),
    expense(9000, 'shopping'), // no budget
    expense(99999, 'food', '2026-10-31'), // previous month: ignored
    { id: 'inc', type: 'income', amountCents: 500000, categoryId: 'salary', date: '2026-11-01', description: 'x', createdAt: 'c', updatedAt: 'u' },
  ];
  const budgets = [budget('food', 40000), budget('housing', 40000), budget('bills', 10000)];
  const overview = buildBudgetOverview(budgets, transactions, '2026-11');

  it('reports each budget with this month’s spending, most-used first', () => {
    expect(overview.items.map((i) => [i.categoryId, i.spentCents, i.percentUsed, i.status])).toEqual([
      ['housing', 45000, 113, 'over'],
      ['food', 15000, 38, 'on_track'],
      ['bills', 0, 0, 'on_track'],
    ]);
  });

  it('totals only budgeted categories', () => {
    expect(overview.total).toEqual({
      limitCents: 90000,
      spentCents: 60000,
      remainingCents: 30000,
      percentUsed: 67,
      status: 'on_track',
    });
  });

  it('lists unbudgeted expense categories in standard order with their spending', () => {
    expect(overview.unbudgeted.map((u) => u.categoryId)).toEqual([
      'transportation',
      'entertainment',
      'shopping',
      'healthcare',
      'education',
      'other_expense',
    ]);
    expect(overview.unbudgeted.find((u) => u.categoryId === 'shopping')?.spentCents).toBe(9000);
  });

  it('handles no budgets at all', () => {
    const empty = buildBudgetOverview([], transactions, '2026-11');
    expect(empty.items).toEqual([]);
    expect(empty.total).toMatchObject({ limitCents: 0, spentCents: 0, remainingCents: 0, status: 'on_track' });
    expect(empty.unbudgeted).toHaveLength(9);
  });
});

describe('dailyAllowance', () => {
  it('splits what is left over the remaining days, rounding down', () => {
    expect(dailyAllowance(10000, 5)).toBe(2000);
    expect(dailyAllowance(10001, 3)).toBe(3333); // never more than what's left
  });

  it('is 0 when nothing is left or the month is over', () => {
    expect(dailyAllowance(0, 5)).toBe(0);
    expect(dailyAllowance(-500, 5)).toBe(0);
    expect(dailyAllowance(1000, 0)).toBe(0);
  });
});
