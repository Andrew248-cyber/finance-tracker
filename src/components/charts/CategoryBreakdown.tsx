import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import type { CategorySpending } from '@/services/summary';
import { colors, radii, spacing } from '@/theme';
import { formatCents } from '@/utils/money';

/**
 * A 100%-stacked horizontal bar (a pie chart's easier-to-read cousin) plus a
 * legend. Segment widths are flex-grow values equal to each category's cents,
 * so the layout engine does the proportional math for us, exactly.
 */
export function CategoryBreakdown({ categories }: { categories: CategorySpending[] }) {
  return (
    <View style={styles.container}>
      <View style={styles.stack} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
        {categories.map((c) => (
          <View key={c.categoryId} style={{ flexGrow: c.cents, backgroundColor: CATEGORIES[c.categoryId].color }} />
        ))}
      </View>

      <View style={styles.legend}>
        {categories.map((c) => {
          const { label, color } = CATEGORIES[c.categoryId];
          return (
            <View
              key={c.categoryId}
              style={styles.legendRow}
              accessible
              accessibilityLabel={`${label}: ${formatCents(c.cents)}, ${c.percent}% of spending`}
            >
              <View style={[styles.dot, { backgroundColor: color }]} />
              <AppText variant="body" style={styles.legendLabel} numberOfLines={1}>
                {label}
              </AppText>
              <AppText variant="amount">{formatCents(c.cents)}</AppText>
              <AppText variant="caption" color="muted" style={styles.percent}>
                {c.percent}%
              </AppText>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.md },
  stack: {
    flexDirection: 'row',
    height: 16,
    borderRadius: radii.pill,
    overflow: 'hidden',
    gap: 2,
    backgroundColor: colors.surfaceMuted,
  },
  legend: { gap: spacing.sm },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 28 },
  dot: { width: 10, height: 10, borderRadius: radii.pill },
  legendLabel: { flex: 1 },
  percent: { width: 40, textAlign: 'right', fontVariant: ['tabular-nums'] },
});
