import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, radii, spacing } from '@/theme';
import { AppText, type TextColor } from './AppText';
import { Icon, type IconName } from './Icon';

type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';

interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  icon?: IconName;
  disabled?: boolean;
  /** Shows a spinner and blocks presses (e.g. while saving). */
  loading?: boolean;
  /** Extra context for screen readers, e.g. "Deletes this transaction permanently". */
  accessibilityHint?: string;
  style?: StyleProp<ViewStyle>;
}

// `text` (a TextColor token) and `fg` (raw color for icons/spinner) must match.
const VARIANTS: Record<ButtonVariant, { bg: string; bgPressed: string; text: TextColor; fg: string; border?: string }> = {
  primary: { bg: colors.primary, bgPressed: colors.primaryPressed, text: 'onPrimary', fg: colors.textOnPrimary },
  secondary: { bg: colors.surface, bgPressed: colors.surfaceMuted, text: 'primary', fg: colors.textPrimary, border: colors.border },
  danger: { bg: colors.expenseSoft, bgPressed: colors.expenseSoftPressed, text: 'expense', fg: colors.expense },
  ghost: { bg: 'transparent', bgPressed: colors.surfaceMuted, text: 'link', fg: colors.primary },
};

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  accessibilityHint,
  style,
}: ButtonProps) {
  const v = VARIANTS[variant];
  const isInactive = disabled || loading;

  return (
    <Pressable
      onPress={onPress}
      disabled={isInactive}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={accessibilityHint}
      // Tell screen readers WHY it can't be pressed, not just that it's dimmed.
      accessibilityState={{ disabled: isInactive, busy: loading }}
      // `style` can be a function of the press state. That's how we get
      // pressed feedback without extra state or libraries.
      style={({ pressed }) => [
        styles.base,
        { backgroundColor: pressed ? v.bgPressed : v.bg },
        v.border !== undefined && { borderWidth: 1, borderColor: v.border },
        isInactive && styles.inactive,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator color={v.fg} />
        ) : (
          icon !== undefined && <Icon name={icon} size={18} color={v.fg} />
        )}
        <AppText variant="heading" color={v.text} numberOfLines={1}>
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 48, // Material guideline 48dp; Apple recommends at least 44pt
    paddingHorizontal: spacing.md,
    borderRadius: radii.md,
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  inactive: { opacity: 0.5 },
});
