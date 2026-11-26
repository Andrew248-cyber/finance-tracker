import { CATEGORIES, EXPENSE_CATEGORY_IDS, type ExpenseCategoryId } from '@/constants/categories';
import type { Budget, Cents, MonthKey, Transaction } from '@/types/finance';
import { percentOf } from '@/utils/money';
import { spendingByCategory } from './summary';

/** At or above this percent of the limit, a budget is flagged as "close". */
export const WARNING_PERCENT = 80;

export type BudgetStatus = 'on_track' | 'warning' | 'over';

/**
 * Pure status rule, shared by single budgets and the overall total.
 * Integer comparison only: `spent * 100 >= limit * 80` means "at least 80%"
 * without ever dividing, so there's no float rounding at the boundary.
 */
export function budgetStatus(spentCents: Cents, limitCents: Cents): BudgetStatus {
  if (spentCents > limitCents) return 'over';
  if (limitCents > 0 && spentCents * 100 >= limitCents * WARNING_PERCENT) return 'warning';
  return 'on_track';
}

export interface ProgressNumbers {
  limitCents: Cents;
  spentCents: Cents;
  /** limit - spent. Negative when over budget. */
  remainingCents: Cents;
  /** Rounded, may exceed 100. */
  percentUsed: number;
  status: BudgetStatus;
}

export interface BudgetProgress extends ProgressNumbers {
  categoryId: ExpenseCategoryId;
}

/** Spent-vs-limit math, independent of any category (also used for the overall total). */
export function progressNumbers(limitCents: Cents, spentCents: Cents): ProgressNumbers {
  return {
    limitCents,
    spentCents,
    remainingCents: limitCents - spentCents,
    percentUsed: percentOf(spentCents, limitCents),
    status: budgetStatus(spentCents, limitCents),
  };
}

export function budgetProgress(categoryId: ExpenseCategoryId, limitCents: Cents, spentCents: Cents): BudgetProgress {
  return { categoryId, ...progressNumbers(limitCents, spentCents) };
}

export interface UnbudgetedCategory {
  categoryId: ExpenseCategoryId;
  spentCents: Cents;
}

export interface BudgetOverview {
  month: MonthKey;
  /** Budgeted categories, most-used first (over-budget ones float to the top). */
  items: BudgetProgress[];
  /** Combined numbers across all budgeted categories. */
  total: ProgressNumbers;
  /** Expense categories without a budget, in standard category order. */
  unbudgeted: UnbudgetedCategory[];
}

/** Everything the Budgets screen needs for one month, in one pure call. */
export function buildBudgetOverview(
  budgets: readonly Budget[],
  transactions: readonly Transaction[],
  month: MonthKey,
): BudgetOverview {
  // Map lookups are O(1). Build it once instead of re-scanning per budget.
  const spent = new Map(spendingByCategory(transactions, month).map((s) => [s.categoryId, s.cents]));
  const spentFor = (id: ExpenseCategoryId): Cents => spent.get(id) ?? 0;

  const items = budgets
    .map((b) => budgetProgress(b.categoryId, b.monthlyLimitCents, spentFor(b.categoryId)))
    .sort(
      (a, b) =>
        b.percentUsed - a.percentUsed ||
        CATEGORIES[a.categoryId].label.localeCompare(CATEGORIES[b.categoryId].label),
    );

  const limitCents = items.reduce((sum, i) => sum + i.limitCents, 0);
  const spentCents = items.reduce((sum, i) => sum + i.spentCents, 0);
  const total = progressNumbers(limitCents, spentCents);

  const budgeted = new Set(budgets.map((b) => b.categoryId));
  const unbudgeted = EXPENSE_CATEGORY_IDS.filter((id) => !budgeted.has(id)).map((categoryId) => ({
    categoryId,
    spentCents: spentFor(categoryId),
  }));

  return { month, items, total, unbudgeted };
}

/**
 * How much can be spent per day for the rest of the month and stay within
 * budget. Rounded DOWN (to the cent) so following it never overshoots.
 */
export function dailyAllowance(remainingCents: Cents, daysLeft: number): Cents {
  if (remainingCents <= 0 || daysLeft <= 0) return 0;
  return Math.floor(remainingCents / daysLeft);
}
