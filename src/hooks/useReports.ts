import { useMemo } from 'react';

import { buildReport, type ReportRange } from '@/services/reports';
import { currentMonthKey } from '@/utils/date';
import { useFinanceData } from './useFinance';

/** Report for the last `range` months, ending with the current month. */
export function useReports(range: ReportRange) {
  const { transactions } = useFinanceData();
  const month = currentMonthKey();

  const report = useMemo(() => buildReport(transactions, month, range), [transactions, month, range]);
  return { report, hasTransactions: transactions.length > 0 };
}
