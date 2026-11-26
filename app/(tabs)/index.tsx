import { FinanceBanners } from '@/components/app/FinanceBanners';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';
import { useFinanceData } from '@/hooks/useFinance';

/**
 * Dashboard (placeholder until Phase 4).
 * The counts prove the provider -> gate -> hook wiring works end to end.
 */
export default function DashboardScreen() {
  const { transactions, budgets } = useFinanceData();

  return (
    <Screen>
      <FinanceBanners />
      <Card>
        <AppText variant="label" color="secondary">
          Stored on this device
        </AppText>
        <AppText variant="title">
          {transactions.length} transactions · {budgets.length} budgets
        </AppText>
      </Card>
      <EmptyState
        icon="analytics-outline"
        title="Your dashboard is coming"
        message="Balance, income, expenses and recent activity will appear here once you add transactions."
      />
    </Screen>
  );
}
