import { router } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { FinanceBanners } from '@/components/app/FinanceBanners';
import { BudgetRow } from '@/components/budgets/BudgetRow';
import { BudgetSummaryCard } from '@/components/budgets/BudgetSummaryCard';
import { UnbudgetedRow } from '@/components/budgets/UnbudgetedRow';
import { AppText, Card, EmptyState, Screen } from '@/components/ui';
import type { ExpenseCategoryId } from '@/constants/categories';
import { useBudgets } from '@/hooks/useBudgets';
import { colors, spacing } from '@/theme';

/** Budgets tab: overall summary, each budget's progress, and categories without a budget. */
export default function BudgetsScreen() {
  const { overview, daysLeft, dailyAllowanceCents } = useBudgets();
  const openBudget = useCallback((categoryId: ExpenseCategoryId) => router.push(`/budget/${categoryId}`), []);
  const hasBudgets = overview.items.length > 0;

  return (
    <Screen>
      <FinanceBanners />

      {hasBudgets ? (
        <>
          <BudgetSummaryCard
            month={overview.month}
            total={overview.total}
            daysLeft={daysLeft}
            dailyAllowanceCents={dailyAllowanceCents}
          />
          <View style={styles.list}>
            {overview.items.map((item) => (
              <BudgetRow key={item.categoryId} progress={item} onPress={openBudget} />
            ))}
          </View>
        </>
      ) : (
        <EmptyState
          icon="wallet-outline"
          title="Plan your spending"
          message="Set a monthly limit for a category below. You'll see how much is left and get a warning at 80%."
        />
      )}

      {overview.unbudgeted.length > 0 && (
        <View style={styles.section}>
          <AppText variant="label" color="secondary" accessibilityRole="header" style={styles.sectionTitle}>
            {hasBudgets ? 'No budget yet' : 'Choose a category'}
          </AppText>
          <Card flush style={styles.unbudgetedCard}>
            {overview.unbudgeted.map((item, i) => (
              <View key={item.categoryId}>
                {i > 0 && <View style={styles.separator} />}
                <UnbudgetedRow item={item} onPress={openBudget} />
              </View>
            ))}
          </Card>
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { gap: spacing.sm },
  section: { gap: spacing.sm },
  sectionTitle: { paddingHorizontal: spacing.xs },
  unbudgetedCard: { overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 68 },
});
