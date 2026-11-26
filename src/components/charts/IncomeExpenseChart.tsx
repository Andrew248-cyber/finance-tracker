import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { MonthSummary } from '@/services/summary';
import { colors, radii, spacing } from '@/theme';
import type { MonthKey } from '@/types/finance';
import { formatMonthLabel, formatMonthShort } from '@/utils/date';
import { formatCents, formatCompactCents } from '@/utils/money';

const CHART_HEIGHT = 160;
const AXIS_WIDTH = 44;
/** Box height for y-axis labels; must fit one line of caption text. */
const TICK_LABEL_HEIGHT = 20;

interface IncomeExpenseChartProps {
  months: MonthSummary[];
  /** Top of the y-axis ("nice" rounded, from the service). */
  maxCents: number;
  selectedMonth: MonthKey;
  onSelectMonth: (month: MonthKey) => void;
}

/**
 * Grouped bar chart built from plain Views.
 *
 * How it works: each bar is a View whose HEIGHT is a percentage of the plot
 * area: `value / max * 100%`. Columns are flex: 1, so they share the width
 * equally on any screen size. Gridlines are absolutely positioned behind.
 */
export function IncomeExpenseChart({ months, maxCents, selectedMonth, onSelectMonth }: IncomeExpenseChartProps) {
  // Ticks at max, half, and zero. When there's no data, show a $0 axis.
  const ticks = maxCents > 0 ? [maxCents, maxCents / 2, 0] : [0];
  // With 12 months the labels get crowded, so label every other month.
  const labelEvery = months.length > 6 ? 2 : 1;

  return (
    <View>
      <View style={styles.chartRow}>
        {/* Y-axis labels. Each sits in a fixed-height box whose CENTER is on its
            gridline: the box's bottom edge is placed at the line, then pulled down
            by half its height (negative marginBottom). Text is centered inside. */}
        <View style={[styles.axis, { height: CHART_HEIGHT }]}>
          {ticks.map((t) => (
            <View key={t} style={[styles.tickAnchor, { bottom: tickPosition(t, maxCents) }]}>
              <AppText variant="caption" color="muted" style={styles.axisLabel} numberOfLines={1}>
                {formatCompactCents(Math.round(t))}
              </AppText>
            </View>
          ))}
        </View>

        {/* Plot area */}
        <View style={[styles.plot, { height: CHART_HEIGHT }]}>
          {/* Gridlines (decorative, behind the bars) */}
          {ticks.map((t) => (
            <View key={t} style={[styles.gridline, { bottom: tickPosition(t, maxCents) }]} />
          ))}

          {months.map((m) => {
            const selected = m.month === selectedMonth;
            return (
              <Pressable
                key={m.month}
                onPress={() => onSelectMonth(m.month)}
                accessibilityRole="button"
                accessibilityState={{ selected }}
                accessibilityLabel={`${formatMonthLabel(m.month)}: income ${formatCents(m.incomeCents)}, expenses ${formatCents(m.expenseCents)}`}
                style={[styles.column, selected && styles.columnSelected]}
              >
                <Bar valueCents={m.incomeCents} maxCents={maxCents} color={colors.income} />
                <Bar valueCents={m.expenseCents} maxCents={maxCents} color={colors.expense} />
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* X-axis labels, aligned with the columns via the same flex layout */}
      <View style={styles.xAxis}>
        {months.map((m, i) => (
          <AppText
            key={m.month}
            variant="caption"
            color={m.month === selectedMonth ? 'primary' : 'muted'}
            align="center"
            style={styles.xLabel}
            numberOfLines={1}
          >
            {(months.length - 1 - i) % labelEvery === 0 ? formatMonthShort(m.month) : ''}
          </AppText>
        ))}
      </View>
    </View>
  );
}

/** Shared by gridlines and labels so they can never drift apart. */
function tickPosition(valueCents: number, maxCents: number): `${number}%` {
  return maxCents > 0 ? `${(valueCents / maxCents) * 100}%` : '0%';
}

function Bar({ valueCents, maxCents, color }: { valueCents: number; maxCents: number; color: string }) {
  const percent = maxCents > 0 ? (valueCents / maxCents) * 100 : 0;
  return (
    <View
      style={[
        styles.bar,
        // minHeight keeps tiny non-zero values visible as a sliver.
        { height: `${percent}%`, minHeight: valueCents > 0 ? 2 : 0, backgroundColor: color },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  // Vertical padding leaves room for the top/bottom labels, which extend half
  // their height beyond the plot area now that they're centered on gridlines.
  chartRow: { flexDirection: 'row', paddingTop: spacing.sm },
  axis: { width: AXIS_WIDTH, paddingRight: spacing.xs },
  tickAnchor: {
    position: 'absolute',
    left: 0,
    right: spacing.xs,
    height: TICK_LABEL_HEIGHT,
    marginBottom: -TICK_LABEL_HEIGHT / 2,
    justifyContent: 'center',
  },
  axisLabel: { textAlign: 'right', fontVariant: ['tabular-nums'] },
  plot: { flex: 1, flexDirection: 'row', alignItems: 'flex-end' },
  gridline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
  },
  column: {
    flex: 1,
    height: '100%',
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'center',
    gap: 2,
    paddingHorizontal: 2,
    borderRadius: radii.sm,
  },
  columnSelected: { backgroundColor: colors.surfaceMuted },
  bar: { flex: 1, maxWidth: 14, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  xAxis: { flexDirection: 'row', marginLeft: AXIS_WIDTH, marginTop: spacing.sm },
  xLabel: { flex: 1 },
});
