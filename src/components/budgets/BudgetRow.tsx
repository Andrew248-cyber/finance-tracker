import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CategoryBadge } from '@/components/transactions/CategoryBadge';
import { AppText, Icon, ProgressBar } from '@/components/ui';
import { CATEGORIES, type ExpenseCategoryId } from '@/constants/categories';
import type { BudgetProgress } from '@/services/budgets';
import { colors, radii, spacing } from '@/theme';
import { formatCents } from '@/utils/money';
import { STATUS_STYLE } from './status';

interface BudgetRowProps {
  progress: BudgetProgress;
  onPress: (categoryId: ExpenseCategoryId) => void;
}

/** One budgeted category: spent of limit, colored progress bar, remaining. */
export const BudgetRow = memo(function BudgetRow({ progress: p, onPress }: BudgetRowProps) {
  const { label } = CATEGORIES[p.categoryId];
  const style = STATUS_STYLE[p.status];
  const isOver = p.remainingCents < 0;
  const remainingText = isOver ? `${formatCents(-p.remainingCents)} over` : `${formatCents(p.remainingCents)} left`;

  return (
    <Pressable
      onPress={() => onPress(p.categoryId)}
      accessibilityRole="button"
      accessibilityLabel={`${label} budget. Spent ${formatCents(p.spentCents)} of ${formatCents(p.limitCents)}. ${remainingText}. ${style.label}.`}
      accessibilityHint="Opens the budget to edit or remove"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <View style={styles.top}>
        <CategoryBadge categoryId={p.categoryId} size={36} />
        <View style={styles.title}>
          <AppText variant="heading" numberOfLines={1}>
            {label}
          </AppText>
          <AppText variant="caption" color="muted">
            {formatCents(p.spentCents)} of {formatCents(p.limitCents)}
          </AppText>
        </View>
        <View style={styles.right}>
          <AppText variant="amount" color={style.text}>
            {remainingText}
          </AppText>
          {p.status !== 'on_track' && (
            <View style={styles.statusRow}>
              <Icon name={isOver ? 'alert-circle' : 'warning'} size={14} color={style.bar} />
              <AppText variant="caption" color={style.text}>
                {style.label}
              </AppText>
            </View>
          )}
        </View>
      </View>
      {/* Decorative here: the row's accessibilityLabel already states the numbers. */}
      <View importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <ProgressBar
          progress={p.limitCents === 0 ? 1 : p.spentCents / p.limitCents}
          color={style.bar}
          accessibilityLabel={`${p.percentUsed}% used`}
        />
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.md,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  top: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  title: { flex: 1, gap: spacing.xxs },
  right: { alignItems: 'flex-end', gap: spacing.xxs },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
