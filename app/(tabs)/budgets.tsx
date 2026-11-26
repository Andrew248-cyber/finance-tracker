import { FinanceBanners } from '@/components/app/FinanceBanners';
import { EmptyState, Screen } from '@/components/ui';

/** Budgets (placeholder until Phase 5). */
export default function BudgetsScreen() {
  return (
    <Screen>
      <FinanceBanners />
      <EmptyState
        icon="wallet-outline"
        title="No budgets yet"
        message="Set a monthly limit per category and track your progress here."
      />
    </Screen>
  );
}
