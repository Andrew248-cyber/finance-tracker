import { router } from 'expo-router';
import { useCallback } from 'react';

import { FinanceBanners } from '@/components/app/FinanceBanners';
import { BalanceCard } from '@/components/dashboard/BalanceCard';
import { MonthSummaryCard } from '@/components/dashboard/MonthSummaryCard';
import { RecentTransactionsCard } from '@/components/dashboard/RecentTransactionsCard';
import { EmptyState, Screen } from '@/components/ui';
import { useDashboard } from '@/hooks/useDashboard';

const openNew = () => router.push('/transaction/new');
// `navigate` switches to the existing tab instead of pushing a duplicate screen.
const openAll = () => router.navigate('/transactions');

/** Dashboard: a thin screen. All numbers come from useDashboard(). */
export default function DashboardScreen() {
  const dashboard = useDashboard();
  const openTransaction = useCallback((id: string) => router.push(`/transaction/${id}`), []);

  if (!dashboard.hasTransactions) {
    return (
      <Screen>
        <FinanceBanners />
        <BalanceCard totals={dashboard.allTime} />
        <EmptyState
          icon="sparkles-outline"
          title="Welcome to Finance Tracker"
          message="Add your income and expenses to see your balance, monthly spending and trends here."
          action={{ label: 'Add your first transaction', onPress: openNew }}
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FinanceBanners />
      <BalanceCard totals={dashboard.allTime} />
      <MonthSummaryCard
        summary={dashboard.thisMonth}
        previousMonth={dashboard.lastMonth}
        comparison={dashboard.spendingChange}
        topCategories={dashboard.topCategories}
        otherCategoryCount={dashboard.otherCategoryCount}
      />
      <RecentTransactionsCard transactions={dashboard.recent} onPressTransaction={openTransaction} onSeeAll={openAll} />
    </Screen>
  );
}
