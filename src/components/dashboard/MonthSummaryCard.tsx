import { StyleSheet, View } from 'react-native';

import { AppText, Card, ProgressBar } from '@/components/ui';
import { CategoryBadge } from '@/components/transactions/CategoryBadge';
import { CATEGORIES } from '@/constants/categories';
import type { CategorySpending, MonthSummary, SpendingComparison } from '@/services/summary';
import { colors, spacing } from '@/theme';
import { formatMonthLabel, formatMonthShort } from '@/utils/date';
import { formatCents } from '@/utils/money';

interface MonthSummaryCardProps {
  summary: MonthSummary;
  previousMonth: MonthSummary;
  comparison: SpendingComparison;
  topCategories: CategorySpending[];
  otherCategoryCount: number;
}

/** This month at a glance: in/out/net, change vs last month, top spending categories. */
export function MonthSummaryCard({ summary, previousMonth, comparison, topCategories, otherCategoryCount }: MonthSummaryCardProps) {
  return (
    <Card style={styles.card}>
      <AppText variant="heading" accessibilityRole="header">
        {formatMonthLabel(summary.month)}
      </AppText>

      <View style={styles.figures}>
        <Figure label="Income" value={formatCents(summary.incomeCents)} color="income" />
        <Figure label="Spent" value={formatCents(summary.expenseCents)} color="primary" />
        <Figure
          label="Net"
          value={formatCents(summary.netCents, { showPlus: true })}
          color={summary.netCents >= 0 ? 'income' : 'expense'}
        />
      </View>

      <AppText variant="caption" color="muted">
        {describeChange(comparison, formatMonthShort(previousMonth.month))}
      </AppText>

      {topCategories.length > 0 ? (
        <View style={styles.categories}>
          <AppText variant="label" color="secondary">
            Top spending
          </AppText>
          {topCategories.map((c) => (
            <CategoryLine key={c.categoryId} spending={c} />
          ))}
          {otherCategoryCount > 0 && (
            <AppText variant="caption" color="muted">
              +{otherCategoryCount} more {otherCategoryCount === 1 ? 'category' : 'categories'}
            </AppText>
          )}
        </View>
      ) : (
        <AppText color="secondary">No spending recorded this month yet.</AppText>
      )}
    </Card>
  );
}

/**
 * Plain-language comparison. Kept in the component because it's
 * presentation wording, not business logic; the numbers come from services.
 */
function describeChange({ differenceCents, percentChange }: SpendingComparison, previousLabel: string): string {
  if (percentChange === null) return `No spending in ${previousLabel} to compare with.`;
  if (differenceCents === 0) return `Same spending as ${previousLabel}.`;
  const direction = differenceCents > 0 ? 'more' : 'less';
  return `${formatCents(Math.abs(differenceCents))} ${direction} than ${previousLabel} (${Math.abs(percentChange)}%).`;
}

function Figure({ label, value, color }: { label: string; value: string; color: 'income' | 'primary' | 'expense' }) {
  return (
    <View style={styles.figure}>
      <AppText variant="caption" color="muted">
        {label}
      </AppText>
      <AppText variant="amount" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
}

function CategoryLine({ spending }: { spending: CategorySpending }) {
  const { label, color } = CATEGORIES[spending.categoryId];
  return (
    <View style={styles.line}>
      <CategoryBadge categoryId={spending.categoryId} size={32} />
      <View style={styles.lineBody}>
        <View style={styles.lineText}>
          <AppText variant="label" numberOfLines={1} style={styles.flex}>
            {label}
          </AppText>
          <AppText variant="label" color="secondary">
            {formatCents(spending.cents)} · {spending.percent}%
          </AppText>
        </View>
        <ProgressBar
          progress={spending.percent / 100}
          color={color}
          height={6}
          accessibilityLabel={`${label}: ${formatCents(spending.cents)}, ${spending.percent}% of this month's spending`}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.md },
  figures: { flexDirection: 'row', gap: spacing.sm },
  figure: { flex: 1, gap: spacing.xxs },
  categories: { gap: spacing.md, paddingTop: spacing.sm, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.border },
  line: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lineBody: { flex: 1, gap: spacing.xs },
  lineText: { flexDirection: 'row', alignItems: 'baseline', gap: spacing.sm },
  flex: { flex: 1 },
});
