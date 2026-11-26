import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CategoryBadge } from '@/components/transactions/CategoryBadge';
import { AppText, Icon } from '@/components/ui';
import { CATEGORIES, type ExpenseCategoryId } from '@/constants/categories';
import type { UnbudgetedCategory } from '@/services/budgets';
import { colors, spacing } from '@/theme';
import { formatCents } from '@/utils/money';

interface UnbudgetedRowProps {
  item: UnbudgetedCategory;
  onPress: (categoryId: ExpenseCategoryId) => void;
}

/** A category with no budget yet. Tapping opens the "set budget" screen. */
export const UnbudgetedRow = memo(function UnbudgetedRow({ item, onPress }: UnbudgetedRowProps) {
  const { label } = CATEGORIES[item.categoryId];
  const spent = item.spentCents > 0 ? `${formatCents(item.spentCents)} spent this month` : 'No spending this month';

  return (
    <Pressable
      onPress={() => onPress(item.categoryId)}
      accessibilityRole="button"
      accessibilityLabel={`${label}, no budget. ${spent}.`}
      accessibilityHint="Opens a screen to set a monthly budget"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <CategoryBadge categoryId={item.categoryId} size={36} />
      <View style={styles.text}>
        <AppText variant="body" numberOfLines={1}>
          {label}
        </AppText>
        <AppText variant="caption" color="muted">
          {spent}
        </AppText>
      </View>
      <View style={styles.action}>
        <Icon name="add-circle-outline" size={18} color={colors.primary} />
        <AppText variant="label" color="link">
          Set budget
        </AppText>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    minHeight: 56,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  text: { flex: 1, gap: spacing.xxs },
  action: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
