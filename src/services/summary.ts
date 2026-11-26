import { CATEGORIES, type ExpenseCategoryId } from '@/constants/categories';
import type { Cents, MonthKey, Transaction } from '@/types/finance';
import { monthKeyOf } from '@/utils/date';
import { percentOf } from '@/utils/money';

/**
 * Aggregations used by the Dashboard (and later Reports). All pure: the
 * caller passes transactions and the month, nothing reads the clock.
 *
 * All math is integer cents (sums of integers stay exact). The only
 * division is in percentOf, and those results are display-only.
 */

export interface Totals {
  incomeCents: Cents;
  expenseCents: Cents;
  /** income - expenses. Can be negative. */
  netCents: Cents;
}

/** One pass over the list. O(n), no intermediate arrays. */
export function calculateTotals(transactions: readonly Transaction[]): Totals {
  let incomeCents = 0;
  let expenseCents = 0;
  for (const t of transactions) {
    if (t.type === 'income') incomeCents += t.amountCents;
    else expenseCents += t.amountCents;
  }
  return { incomeCents, expenseCents, netCents: incomeCents - expenseCents };
}

export function transactionsInMonth(transactions: readonly Transaction[], month: MonthKey): Transaction[] {
  return transactions.filter((t) => monthKeyOf(t.date) === month);
}

export interface MonthSummary extends Totals {
  month: MonthKey;
  transactionCount: number;
}

export function summarizeMonth(transactions: readonly Transaction[], month: MonthKey): MonthSummary {
  const inMonth = transactionsInMonth(transactions, month);
  return { month, transactionCount: inMonth.length, ...calculateTotals(inMonth) };
}

export interface CategorySpending {
  categoryId: ExpenseCategoryId;
  cents: Cents;
  /** Share of total spending, rounded. Rounded shares may not sum to exactly 100. */
  percent: number;
}

/**
 * Expense totals per category, largest first. Categories with no spending
 * are omitted. Pass `month` to limit to one month; omit it for all time.
 */
export function spendingByCategory(transactions: readonly Transaction[], month?: MonthKey): CategorySpending[] {
  const byCategory = new Map<ExpenseCategoryId, Cents>();
  let total = 0;

  for (const t of transactions) {
    // Narrowing: after this check TypeScript knows t.categoryId is an ExpenseCategoryId.
    if (t.type !== 'expense') continue;
    if (month !== undefined && monthKeyOf(t.date) !== month) continue;
    byCategory.set(t.categoryId, (byCategory.get(t.categoryId) ?? 0) + t.amountCents);
    total += t.amountCents;
  }

  return [...byCategory.entries()]
    .map(([categoryId, cents]) => ({ categoryId, cents, percent: percentOf(cents, total) }))
    // Largest first; ties broken alphabetically so the order is stable/deterministic.
    .sort((a, b) => b.cents - a.cents || CATEGORIES[a.categoryId].label.localeCompare(CATEGORIES[b.categoryId].label));
}

export interface SpendingComparison {
  /** current - previous. Positive = spent more. */
  differenceCents: Cents;
  /** Change relative to previous, or null when there's nothing to compare against. */
  percentChange: number | null;
}

/** "You spent 12% more than last month." `null` percent avoids a misleading "+∞%". */
export function compareSpending(currentCents: Cents, previousCents: Cents): SpendingComparison {
  const differenceCents = currentCents - previousCents;
  return {
    differenceCents,
    percentChange: previousCents === 0 ? null : percentOf(differenceCents, previousCents),
  };
}
