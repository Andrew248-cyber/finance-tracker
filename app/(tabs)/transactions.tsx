import { FinanceBanners } from '@/components/app/FinanceBanners';
import { EmptyState, Screen } from '@/components/ui';

/** Transaction history (placeholder until Phase 3). */
export default function TransactionsScreen() {
  return (
    <Screen>
      <FinanceBanners />
      <EmptyState
        icon="receipt-outline"
        title="No transactions yet"
        message="Adding, editing and browsing transactions arrives in the next phase."
      />
    </Screen>
  );
}
