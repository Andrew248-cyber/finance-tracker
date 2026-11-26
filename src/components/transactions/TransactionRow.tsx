import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import { colors, spacing } from '@/theme';
import type { Transaction } from '@/types/finance';
import { formatDisplayDate } from '@/utils/date';
import { formatCents } from '@/utils/money';
import { CategoryBadge } from './CategoryBadge';

interface TransactionRowProps {
  transaction: Transaction;
  onPress: (id: string) => void;
  /** Show the date under the description (useful outside date-grouped lists). */
  showDate?: boolean;
}

/**
 * `memo` skips re-rendering a row when its props haven't changed. In a long
 * list, editing one transaction then re-renders one row, not all of them.
 * For this to work, `onPress` must be stable (useCallback in the parent).
 */
export const TransactionRow = memo(function TransactionRow({ transaction: t, onPress, showDate = false }: TransactionRowProps) {
  const category = CATEGORIES[t.categoryId].label;
  const isIncome = t.type === 'income';
  const amount = isIncome ? formatCents(t.amountCents, { showPlus: true }) : formatCents(-t.amountCents);
  const subtitle = showDate ? `${category} · ${formatDisplayDate(t.date)}` : category;

  return (
    <Pressable
      onPress={() => onPress(t.id)}
      accessibilityRole="button"
      // One clear sentence instead of the screen reader visiting 3 separate texts.
      accessibilityLabel={`${t.description}, ${category}, ${isIncome ? 'income' : 'expense'} of ${formatCents(t.amountCents)}, ${formatDisplayDate(t.date)}`}
      accessibilityHint="Opens the transaction to edit or delete"
      style={({ pressed }) => [styles.row, pressed && styles.pressed]}
    >
      <CategoryBadge categoryId={t.categoryId} />
      <View style={styles.text}>
        <AppText variant="heading" numberOfLines={1}>
          {t.description}
        </AppText>
        <AppText variant="caption" color="muted" numberOfLines={1}>
          {subtitle}
        </AppText>
      </View>
      <AppText variant="amount" color={isIncome ? 'income' : 'primary'}>
        {amount}
      </AppText>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.sm + spacing.xs,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surface,
    minHeight: 64,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
  text: { flex: 1, gap: spacing.xxs },
});
