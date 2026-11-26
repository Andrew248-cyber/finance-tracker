import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { FinanceBanners } from '@/components/app/FinanceBanners';
import { CategoryBreakdown } from '@/components/charts/CategoryBreakdown';
import { IncomeExpenseChart } from '@/components/charts/IncomeExpenseChart';
import { MonthlyTable } from '@/components/reports/MonthlyTable';
import { AppText, Card, EmptyState, Screen, SegmentedControl } from '@/components/ui';
import { useReports } from '@/hooks/useReports';
import type { ReportRange } from '@/services/reports';
import { colors, radii, spacing } from '@/theme';
import type { MonthKey } from '@/types/finance';
import { formatMonthLabel } from '@/utils/date';
import { formatCents } from '@/utils/money';

// SegmentedControl values are strings; map them to the numeric range.
const RANGE_OPTIONS = [
  { value: '3', label: '3 months' },
  { value: '6', label: '6 months' },
  { value: '12', label: '12 months' },
] as const;
type RangeValue = (typeof RANGE_OPTIONS)[number]['value'];

/** Reports: income vs expenses over time, spending by category, monthly table. */
export default function ReportsScreen() {
  const [rangeValue, setRangeValue] = useState<RangeValue>('6');
  const range = Number(rangeValue) as ReportRange;
  const { report, hasTransactions } = useReports(range);

  const lastMonth = report.months[report.months.length - 1]?.month ?? '';
  const [selected, setSelected] = useState<MonthKey | null>(null);
  // If nothing is selected (or the selection fell out of range), use the latest month.
  const selectedSummary = report.months.find((m) => m.month === selected) ?? report.months[report.months.length - 1];

  if (!hasTransactions) {
    return (
      <Screen>
        <FinanceBanners />
        <EmptyState
          icon="bar-chart-outline"
          title="Nothing to report yet"
          message="Add some income and expenses and your trends will appear here."
        />
      </Screen>
    );
  }

  return (
    <Screen>
      <FinanceBanners />
      <SegmentedControl options={RANGE_OPTIONS} value={rangeValue} onChange={setRangeValue} accessibilityLabel="Report period" />

      {/* Range summary */}
      <Card style={styles.gap}>
        <View style={styles.figures}>
          <Figure label="Income" value={formatCents(report.totals.incomeCents)} color="income" />
          <Figure label="Spent" value={formatCents(report.totals.expenseCents)} color="primary" />
          <Figure
            label="Net"
            value={formatCents(report.totals.netCents, { showPlus: true })}
            color={report.totals.netCents < 0 ? 'expense' : 'income'}
          />
        </View>
        <View style={styles.figures}>
          <Figure label="Avg. monthly spending" value={formatCents(report.averageMonthlyExpenseCents)} color="primary" />
          <Figure
            label="Savings rate"
            value={report.savingsRatePercent === null ? '—' : `${report.savingsRatePercent}%`}
            color={report.savingsRatePercent !== null && report.savingsRatePercent < 0 ? 'expense' : 'primary'}
          />
        </View>
      </Card>

      {/* Income vs expenses chart */}
      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          Income vs. expenses
        </AppText>
        <View style={styles.legend}>
          <LegendItem color={colors.income} label="Income" />
          <LegendItem color={colors.expense} label="Expenses" />
        </View>
        {selectedSummary && (
          <AppText variant="caption" color="secondary" accessibilityLiveRegion="polite">
            {formatMonthLabel(selectedSummary.month)} · In {formatCents(selectedSummary.incomeCents)} · Out{' '}
            {formatCents(selectedSummary.expenseCents)}
          </AppText>
        )}
        <IncomeExpenseChart
          months={report.months}
          maxCents={report.chartMaxCents}
          selectedMonth={selectedSummary?.month ?? lastMonth}
          onSelectMonth={setSelected}
        />
        <AppText variant="caption" color="muted">
          Tap a month to see its totals.
        </AppText>
      </Card>

      {/* Spending by category */}
      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          Spending by category
        </AppText>
        {report.categories.length > 0 ? (
          <CategoryBreakdown categories={report.categories} />
        ) : (
          <AppText color="secondary">No spending in this period.</AppText>
        )}
      </Card>

      {/* Monthly summaries */}
      <Card style={styles.gap}>
        <AppText variant="heading" accessibilityRole="header">
          Monthly summary
        </AppText>
        <MonthlyTable months={report.months} />
      </Card>
    </Screen>
  );
}

function Figure({ label, value, color }: { label: string; value: string; color: 'income' | 'primary' | 'expense' }) {
  return (
    <View style={styles.figure}>
      <AppText variant="caption" color="muted" numberOfLines={1}>
        {label}
      </AppText>
      <AppText variant="amount" color={color} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
}

function LegendItem({ color, label }: { color: string; label: string }) {
  return (
    <View style={styles.legendItem}>
      <View style={[styles.legendDot, { backgroundColor: color }]} />
      <AppText variant="caption" color="secondary">
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  gap: { gap: spacing.md },
  figures: { flexDirection: 'row', gap: spacing.sm },
  figure: { flex: 1, gap: spacing.xxs },
  legend: { flexDirection: 'row', gap: spacing.md },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  legendDot: { width: 10, height: 10, borderRadius: radii.pill },
});
