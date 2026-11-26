import { useMemo } from 'react';

import { sortByNewest } from '@/services/transactions';
import { calculateTotals, compareSpending, spendingByCategory, summarizeMonth } from '@/services/summary';
import { addMonths, currentMonthKey } from '@/utils/date';
import { useFinanceData } from './useFinance';

const RECENT_COUNT = 5;
const TOP_CATEGORY_COUNT = 4;

/**
 * Everything the Dashboard shows, derived from transactions in one place.
 * The screen just renders these values; it does no math itself.
 *
 * useMemo recomputes only when `transactions` (or the month) changes, so
 * re-renders for other reasons (e.g. a dismissed banner) are free.
 */
export function useDashboard() {
  const { transactions } = useFinanceData();
  const month = currentMonthKey();

  return useMemo(() => {
    const thisMonth = summarizeMonth(transactions, month);
    const lastMonth = summarizeMonth(transactions, addMonths(month, -1));
    const categories = spendingByCategory(transactions, month);

    return {
      hasTransactions: transactions.length > 0,
      allTime: calculateTotals(transactions),
      thisMonth,
      lastMonth,
      spendingChange: compareSpending(thisMonth.expenseCents, lastMonth.expenseCents),
      topCategories: categories.slice(0, TOP_CATEGORY_COUNT),
      otherCategoryCount: Math.max(0, categories.length - TOP_CATEGORY_COUNT),
      recent: sortByNewest(transactions).slice(0, RECENT_COUNT),
    };
  }, [transactions, month]);
}
