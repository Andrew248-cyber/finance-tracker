import { FinanceBanners } from '@/components/app/FinanceBanners';
import { EmptyState, Screen } from '@/components/ui';

/** Reports (placeholder until Phase 6). */
export default function ReportsScreen() {
  return (
    <Screen>
      <FinanceBanners />
      <EmptyState
        icon="bar-chart-outline"
        title="Nothing to report yet"
        message="Income vs. expenses and spending by category will appear here."
      />
    </Screen>
  );
}
