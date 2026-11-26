import { StyleSheet, View } from 'react-native';

import { Icon } from '@/components/ui';
import { CATEGORIES, type CategoryId } from '@/constants/categories';
import { radii } from '@/theme';
import { CATEGORY_ICONS } from './categoryIcons';

/** Round icon tinted with the category color. Decorative; the row's label carries the meaning. */
export function CategoryBadge({ categoryId, size = 40 }: { categoryId: CategoryId; size?: number }) {
  const { color } = CATEGORIES[categoryId];
  return (
    <View
      style={[
        styles.badge,
        // 8-digit hex "#RRGGBBAA": appending "1F" gives ~12% opacity of the category color.
        { width: size, height: size, backgroundColor: `${color}1F` },
      ]}
    >
      <Icon name={CATEGORY_ICONS[categoryId]} size={size * 0.5} color={color} />
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { borderRadius: radii.pill, alignItems: 'center', justifyContent: 'center' },
});
