import { Pressable, StyleSheet, View } from 'react-native';

import { colors, radii, spacing } from '@/theme';
import { AppText, type TextColor } from './AppText';
import { Icon, type IconName } from './Icon';

type BannerTone = 'error' | 'warning' | 'success';

const TONES: Record<BannerTone, { bg: string; fg: string; text: TextColor; icon: IconName }> = {
  error: { bg: colors.expenseSoft, fg: colors.expense, text: 'expense', icon: 'alert-circle' },
  warning: { bg: colors.warningSoft, fg: colors.warning, text: 'warning', icon: 'warning' },
  success: { bg: colors.incomeSoft, fg: colors.income, text: 'income', icon: 'checkmark-circle' }, // 4.57:1
};

interface BannerProps {
  tone: BannerTone;
  message: string;
  onDismiss: () => void;
}

/** Inline, dismissible notice for non-blocking problems (e.g. "couldn't save"). */
export function Banner({ tone, message, onDismiss }: BannerProps) {
  const t = TONES[tone];
  return (
    <View style={[styles.banner, { backgroundColor: t.bg }]} accessibilityRole="alert" accessibilityLiveRegion="polite">
      <Icon name={t.icon} size={20} color={t.fg} />
      <AppText variant="label" color={t.text} style={styles.message}>
        {message}
      </AppText>
      <Pressable
        onPress={onDismiss}
        accessibilityRole="button"
        accessibilityLabel="Dismiss"
        hitSlop={12} // enlarges the touch area beyond the small icon
        style={({ pressed }) => pressed && styles.pressed}
      >
        <Icon name="close" size={20} color={t.fg} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radii.md,
  },
  message: { flex: 1 },
  pressed: { opacity: 0.5 },
});
