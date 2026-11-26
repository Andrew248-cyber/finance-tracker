import { Pressable, StyleSheet } from 'react-native';

import { colors, radii, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

interface ChipProps {
  label: string;
  selected: boolean;
  onPress: () => void;
  icon?: IconName;
  /** Accent color when selected (e.g. a category color). Defaults to primary. */
  accentColor?: string;
  accessibilityHint?: string;
}

/** A compact, selectable pill. Used for category picking and quick date choices. */
export function Chip({ label, selected, onPress, icon, accentColor = colors.primary, accessibilityHint }: ChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ selected }}
      hitSlop={4}
      style={({ pressed }) => [
        styles.chip,
        selected && { backgroundColor: accentColor, borderColor: accentColor },
        pressed && !selected && styles.pressed,
      ]}
    >
      {icon !== undefined && <Icon name={icon} size={16} color={selected ? colors.textOnPrimary : accentColor} />}
      <AppText variant="label" color={selected ? 'onPrimary' : 'primary'}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    minHeight: 40,
    paddingHorizontal: spacing.md,
    borderRadius: radii.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  pressed: { backgroundColor: colors.surfaceMuted },
});
