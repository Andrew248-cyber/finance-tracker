import type { Cents, MonthKey, Transaction } from '@/types/finance';
import { lastNMonths, monthKeyOf } from '@/utils/date';
import { percentOf } from '@/utils/money';
import { calculateTotals, spendingByCategory, type CategorySpending, type MonthSummary, type Totals } from './summary';

export const REPORT_RANGES = [3, 6, 12] as const;
export type ReportRange = (typeof REPORT_RANGES)[number];

/**
 * Totals for each month in `months`, in the same order. Months with no
 * activity are included as zeros, so a chart shows the gap instead of
 * silently skipping it.
 *
 * Single pass: O(transactions + months), rather than filtering the whole
 * list once per month.
 */
export function monthlyTotals(transactions: readonly Transaction[], months: readonly MonthKey[]): MonthSummary[] {
  const summaries = months.map((month) => ({ month, incomeCents: 0, expenseCents: 0, netCents: 0, transactionCount: 0 }));
  const byMonth = new Map(summaries.map((s) => [s.month, s]));

  for (const t of transactions) {
    const s = byMonth.get(monthKeyOf(t.date));
    if (!s) continue; // outside the requested range
    s.transactionCount += 1;
    if (t.type === 'income') s.incomeCents += t.amountCents;
    else s.expenseCents += t.amountCents;
  }
  for (const s of summaries) s.netCents = s.incomeCents - s.expenseCents;
  return summaries;
}

/**
 * Rounds a chart's max value UP to a "nice" number (1, 2 or 5 x 10^n) so the
 * axis reads $500 / $1k / $2k instead of $437.12. Integer-only: we find the
 * power of ten by multiplying, not with Math.log10 (which can be off by a
 * hair for some inputs).
 */
export function niceCeiling(cents: Cents): Cents {
  if (cents <= 0) return 0;
  let magnitude = 1;
  while (magnitude * 10 <= cents) magnitude *= 10;
  for (const step of [1, 2, 5, 10]) {
    if (step * magnitude >= cents) return step * magnitude;
  }
  return 10 * magnitude; // unreachable; satisfies the compiler
}

export interface Report {
  /** Oldest first, matching left-to-right chart order. */
  months: MonthSummary[];
  totals: Totals;
  averageMonthlyIncomeCents: Cents;
  averageMonthlyExpenseCents: Cents;
  /** Share of income kept (net / income). null when there was no income. */
  savingsRatePercent: number | null;
  categories: CategorySpending[];
  /** Top of the chart's y-axis. */
  chartMaxCents: Cents;
}

/** Everything the Reports screen shows for the last `monthCount` months up to `endMonth`. */
export function buildReport(transactions: readonly Transaction[], endMonth: MonthKey, monthCount: number): Report {
  const monthKeys = lastNMonths(endMonth, monthCount);
  const inRange = new Set(monthKeys);
  const rangeTransactions = transactions.filter((t) => inRange.has(monthKeyOf(t.date)));

  const months = monthlyTotals(rangeTransactions, monthKeys);
  const totals = calculateTotals(rangeTransactions);
  const peak = Math.max(0, ...months.map((m) => Math.max(m.incomeCents, m.expenseCents)));

  return {
    months,
    totals,
    averageMonthlyIncomeCents: Math.round(totals.incomeCents / monthCount),
    averageMonthlyExpenseCents: Math.round(totals.expenseCents / monthCount),
    savingsRatePercent: totals.incomeCents > 0 ? percentOf(totals.netCents, totals.incomeCents) : null,
    categories: spendingByCategory(rangeTransactions),
    chartMaxCents: niceCeiling(peak),
  };
}
