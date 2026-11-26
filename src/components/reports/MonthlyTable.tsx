import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { MonthSummary } from '@/services/summary';
import { colors, spacing } from '@/theme';
import { formatMonthLabel } from '@/utils/date';
import { formatCents } from '@/utils/money';

/**
 * The chart's numbers as a table, newest month first. Charts are hard for
 * screen-reader users and imprecise for everyone. A table gives the exact values.
 */
export function MonthlyTable({ months }: { months: MonthSummary[] }) {
  const newestFirst = [...months].reverse();

  return (
    <View>
      <View style={[styles.row, styles.headerRow]} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        <AppText variant="caption" color="muted" style={styles.monthCol}>Month</AppText>
        <AppText variant="caption" color="muted" style={styles.numCol}>Income</AppText>
        <AppText variant="caption" color="muted" style={styles.numCol}>Spent</AppText>
        <AppText variant="caption" color="muted" style={styles.numCol}>Net</AppText>
      </View>
      {newestFirst.map((m) => (
        <View
          key={m.month}
          style={styles.row}
          accessible
          accessibilityLabel={`${formatMonthLabel(m.month)}: income ${formatCents(m.incomeCents)}, spent ${formatCents(m.expenseCents)}, net ${formatCents(m.netCents)}`}
        >
          <AppText variant="label" style={styles.monthCol} numberOfLines={1}>
            {formatMonthLabel(m.month)}
          </AppText>
          <Cell value={formatCents(m.incomeCents)} color="income" />
          <Cell value={formatCents(m.expenseCents)} color="primary" />
          <Cell value={formatCents(m.netCents, { showPlus: true })} color={m.netCents < 0 ? 'expense' : 'income'} />
        </View>
      ))}
    </View>
  );
}

function Cell({ value, color }: { value: string; color: 'income' | 'primary' | 'expense' }) {
  return (
    <AppText variant="caption" color={color} style={styles.numCol} numberOfLines={1} adjustsFontSizeToFit>
      {value}
    </AppText>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  headerRow: { borderTopWidth: 0, paddingTop: 0 },
  monthCol: { flex: 1.1 },
  numCol: { flex: 1, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
