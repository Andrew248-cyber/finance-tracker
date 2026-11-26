import { StyleSheet, View } from 'react-native';

import { AppText, Chip } from '@/components/ui';
import {
  CATEGORIES,
  EXPENSE_CATEGORY_IDS,
  INCOME_CATEGORY_IDS,
  type CategoryId,
} from '@/constants/categories';
import type { TransactionType } from '@/types/finance';
import { spacing } from '@/theme';
import { CATEGORY_ICONS } from './categoryIcons';

interface CategoryPickerProps {
  type: TransactionType;
  value: CategoryId | null;
  onChange: (id: CategoryId) => void;
  error?: string | undefined;
}

/** Wrapping grid of category chips. Shows only categories valid for the type. */
export function CategoryPicker({ type, value, onChange, error }: CategoryPickerProps) {
  const ids = type === 'expense' ? EXPENSE_CATEGORY_IDS : INCOME_CATEGORY_IDS;

  return (
    <View style={styles.container}>
      <AppText variant="label" color="secondary">
        Category
      </AppText>
      <View style={styles.grid} accessibilityRole="radiogroup" accessibilityLabel="Category">
        {ids.map((id) => (
          <Chip
            key={id}
            label={CATEGORIES[id].label}
            icon={CATEGORY_ICONS[id]}
            accentColor={CATEGORIES[id].color}
            selected={value === id}
            onPress={() => onChange(id)}
          />
        ))}
      </View>
      {error !== undefined && (
        <AppText variant="caption" color="expense" accessibilityRole="alert" accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
