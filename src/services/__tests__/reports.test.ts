import type { Transaction } from '@/types/finance';
import { buildReport, monthlyTotals, niceCeiling } from '../reports';

let seq = 0;
function tx(type: 'income' | 'expense', amountCents: number, date: string): Transaction {
  seq += 1;
  const base = { id: `t${seq}`, amountCents, date, description: 'x', createdAt: 'c', updatedAt: 'u' };
  return type === 'income' ? { ...base, type, categoryId: 'salary' } : { ...base, type, categoryId: 'food' };
}

describe('monthlyTotals', () => {
  it('returns one entry per requested month, including empty months, in order', () => {
    const list = [
      tx('income', 300000, '2026-09-01'),
      tx('expense', 1000, '2026-09-15'),
      tx('expense', 2000, '2026-11-02'),
      tx('expense', 9999, '2026-08-31'), // outside range
    ];
    expect(monthlyTotals(list, ['2026-09', '2026-10', '2026-11'])).toEqual([
      { month: '2026-09', incomeCents: 300000, expenseCents: 1000, netCents: 299000, transactionCount: 2 },
      { month: '2026-10', incomeCents: 0, expenseCents: 0, netCents: 0, transactionCount: 0 },
      { month: '2026-11', incomeCents: 0, expenseCents: 2000, netCents: -2000, transactionCount: 1 },
    ]);
  });
});

describe('niceCeiling', () => {
  test.each([
    [0, 0],
    [-5, 0],
    [1, 1],
    [7, 10],
    [100, 100],
    [101, 200],
    [43712, 50000], // $437.12 -> $500
    [250000, 500000], // $2,500 -> $5,000
    [200001, 500000],
    [999999, 1000000],
  ])('%p -> %p', (input, expected) => {
    expect(niceCeiling(input)).toBe(expected);
  });

  it('is always >= the input and always an integer', () => {
    for (const v of [3, 47, 1234, 98765, 5_000_001]) {
      const nice = niceCeiling(v);
      expect(nice).toBeGreaterThanOrEqual(v);
      expect(Number.isInteger(nice)).toBe(true);
    }
  });
});

describe('buildReport', () => {
  const list = [
    tx('income', 250000, '2026-11-01'),
    tx('expense', 11500, '2026-11-26'),
    tx('income', 200000, '2026-10-01'),
    tx('expense', 50000, '2026-10-10'),
    tx('expense', 77777, '2026-05-01'), // outside a 3-month range
  ];

  it('summarizes the range', () => {
    const report = buildReport(list, '2026-11', 3);
    expect(report.months.map((m) => m.month)).toEqual(['2026-09', '2026-10', '2026-11']);
    expect(report.totals).toEqual({ incomeCents: 450000, expenseCents: 61500, netCents: 388500 });
    expect(report.averageMonthlyIncomeCents).toBe(150000);
    expect(report.averageMonthlyExpenseCents).toBe(20500);
    expect(report.savingsRatePercent).toBe(86); // 388500 / 450000 = 86.3%
    expect(report.categories).toEqual([{ categoryId: 'food', cents: 61500, percent: 100 }]);
    expect(report.chartMaxCents).toBe(500000); // peak $2,500 -> $5,000
  });

  it('includes older data when the range is longer', () => {
    expect(buildReport(list, '2026-11', 12).totals.expenseCents).toBe(139277);
  });

  it('has a null savings rate without income, and a zero chart for no data', () => {
    const report = buildReport([tx('expense', 500, '2026-11-01')], '2026-11', 3);
    expect(report.savingsRatePercent).toBeNull();
    expect(buildReport([], '2026-11', 6)).toMatchObject({ chartMaxCents: 0, categories: [], savingsRatePercent: null });
  });

  it('reports a negative savings rate when spending exceeds income', () => {
    const report = buildReport([tx('income', 1000, '2026-11-01'), tx('expense', 1500, '2026-11-02')], '2026-11', 3);
    expect(report.savingsRatePercent).toBe(-50);
  });
});
