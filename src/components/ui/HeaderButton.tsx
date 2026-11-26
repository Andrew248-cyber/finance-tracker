import { Pressable, StyleSheet } from 'react-native';

import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Icon, type IconName } from './Icon';

type HeaderButtonProps = { onPress: () => void; accessibilityLabel: string } & (
  | { icon: IconName; label?: never }
  | { label: string; icon?: never }
);

/**
 * Button for navigation headers: either an icon ("+") or a text label ("Cancel").
 * The union type above makes it a compile error to pass both or neither.
 */
export function HeaderButton({ onPress, accessibilityLabel, icon, label }: HeaderButtonProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      hitSlop={8}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}
    >
      {icon !== undefined ? (
        <Icon name={icon} size={26} color={colors.primary} />
      ) : (
        <AppText variant="body" color="link">
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { paddingHorizontal: spacing.sm, minHeight: 44, minWidth: 44, alignItems: 'center', justifyContent: 'center' },
  pressed: { opacity: 0.5 },
});
