import { StyleSheet, View } from 'react-native';

import { AppText, Card, ProgressBar } from '@/components/ui';
import type { ProgressNumbers } from '@/services/budgets';
import { spacing } from '@/theme';
import type { MonthKey } from '@/types/finance';
import { formatMonthLabel } from '@/utils/date';
import { formatCents } from '@/utils/money';
import { STATUS_STYLE } from './status';

interface BudgetSummaryCardProps {
  month: MonthKey;
  total: ProgressNumbers;
  daysLeft: number;
  dailyAllowanceCents: number;
}

/** Overall budget for the month: spent vs total limit, plus a per-day allowance. */
export function BudgetSummaryCard({ month, total, daysLeft, dailyAllowanceCents }: BudgetSummaryCardProps) {
  const style = STATUS_STYLE[total.status];
  const isOver = total.remainingCents < 0;

  return (
    <Card style={styles.card}>
      <View style={styles.headerRow}>
        <AppText variant="heading" accessibilityRole="header">
          {formatMonthLabel(month)} budget
        </AppText>
        <AppText variant="label" color={style.text}>
          {style.label}
        </AppText>
      </View>

      <View style={styles.amountRow}>
        <AppText variant="title">{formatCents(total.spentCents)}</AppText>
        <AppText color="secondary"> of {formatCents(total.limitCents)}</AppText>
      </View>

      <ProgressBar
        progress={total.limitCents === 0 ? 0 : total.spentCents / total.limitCents}
        color={style.bar}
        height={10}
        accessibilityLabel={`Spent ${formatCents(total.spentCents)} of ${formatCents(total.limitCents)}, ${total.percentUsed}%. ${style.label}.`}
      />

      <View style={styles.footer}>
        <AppText variant="label" color={isOver ? 'expense' : 'primary'}>
          {isOver ? `${formatCents(-total.remainingCents)} over` : `${formatCents(total.remainingCents)} left`}
        </AppText>
        <AppText variant="caption" color="muted">
          {daysLeft} {daysLeft === 1 ? 'day' : 'days'} left
          {!isOver && dailyAllowanceCents > 0 ? ` · ${formatCents(dailyAllowanceCents)}/day` : ''}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', gap: spacing.sm },
  amountRow: { flexDirection: 'row', alignItems: 'baseline', flexWrap: 'wrap' },
  footer: { flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm },
});
