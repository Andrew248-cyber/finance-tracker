import type { Transaction } from '@/types/finance';
import {
  calculateTotals,
  compareSpending,
  spendingByCategory,
  summarizeMonth,
  transactionsInMonth,
} from '../summary';

let seq = 0;
function expense(amountCents: number, date: string, categoryId: Extract<Transaction, { type: 'expense' }>['categoryId'] = 'food'): Transaction {
  seq += 1;
  return { id: `e${seq}`, type: 'expense', amountCents, categoryId, date, description: 'x', createdAt: 'c', updatedAt: 'u' };
}
function income(amountCents: number, date: string): Transaction {
  seq += 1;
  return { id: `i${seq}`, type: 'income', amountCents, categoryId: 'salary', date, description: 'x', createdAt: 'c', updatedAt: 'u' };
}

describe('calculateTotals', () => {
  it('is all zeros for no transactions', () => {
    expect(calculateTotals([])).toEqual({ incomeCents: 0, expenseCents: 0, netCents: 0 });
  });

  it('sums income and expenses separately and nets them', () => {
    const list = [income(250000, '2026-11-01'), expense(1250, '2026-11-02'), expense(4999, '2026-11-03')];
    expect(calculateTotals(list)).toEqual({ incomeCents: 250000, expenseCents: 6249, netCents: 243751 });
  });

  it('can go negative', () => {
    expect(calculateTotals([expense(500, '2026-11-01')]).netCents).toBe(-500);
  });

  it('stays exact where float dollars would drift', () => {
    // 0.1 + 0.2 in dollars = 0.30000000000000004; in cents it's exactly 30.
    expect(calculateTotals([expense(10, '2026-11-01'), expense(20, '2026-11-01')]).expenseCents).toBe(30);
  });
});

describe('month filtering and summary', () => {
  const list = [
    expense(1000, '2026-10-31'), // previous month (boundary)
    expense(2000, '2026-11-01'), // first day
    income(50000, '2026-11-15'),
    expense(3000, '2026-11-30'), // last day
    expense(4000, '2026-12-01'), // next month (boundary)
  ];

  it('includes only dates within the month, boundaries inclusive', () => {
    expect(transactionsInMonth(list, '2026-11').map((t) => t.date)).toEqual(['2026-11-01', '2026-11-15', '2026-11-30']);
  });

  it('summarizes a month', () => {
    expect(summarizeMonth(list, '2026-11')).toEqual({
      month: '2026-11',
      transactionCount: 3,
      incomeCents: 50000,
      expenseCents: 5000,
      netCents: 45000,
    });
  });

  it('summarizes an empty month', () => {
    expect(summarizeMonth(list, '2025-01')).toEqual({
      month: '2025-01',
      transactionCount: 0,
      incomeCents: 0,
      expenseCents: 0,
      netCents: 0,
    });
  });
});

describe('spendingByCategory', () => {
  const list = [
    expense(3000, '2026-11-02', 'food'),
    expense(1000, '2026-11-05', 'food'),
    expense(4000, '2026-11-03', 'housing'),
    expense(2000, '2026-11-04', 'bills'),
    income(99999, '2026-11-01'), // ignored
    expense(7000, '2026-10-15', 'shopping'), // other month
  ];

  it('totals by category for a month, largest first, with percentages', () => {
    expect(spendingByCategory(list, '2026-11')).toEqual([
      { categoryId: 'food', cents: 4000, percent: 40 }, // tie with housing: "Food" < "Housing"
      { categoryId: 'housing', cents: 4000, percent: 40 },
      { categoryId: 'bills', cents: 2000, percent: 20 },
    ]);
  });

  it('covers all time when no month is given', () => {
    expect(spendingByCategory(list).map((c) => c.categoryId)).toEqual(['shopping', 'food', 'housing', 'bills']);
  });

  it('returns an empty list when there is no spending', () => {
    expect(spendingByCategory([income(100, '2026-11-01')], '2026-11')).toEqual([]);
  });
});

describe('compareSpending', () => {
  it('reports increases and decreases', () => {
    expect(compareSpending(11200, 10000)).toEqual({ differenceCents: 1200, percentChange: 12 });
    expect(compareSpending(7500, 10000)).toEqual({ differenceCents: -2500, percentChange: -25 });
    expect(compareSpending(10000, 10000)).toEqual({ differenceCents: 0, percentChange: 0 });
  });

  it('returns null percent when there is no previous spending (no divide by zero)', () => {
    expect(compareSpending(5000, 0)).toEqual({ differenceCents: 5000, percentChange: null });
  });
});
