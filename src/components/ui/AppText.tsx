import { Text, type TextProps } from 'react-native';

import { colors, typography } from '@/theme';

export type TextVariant = keyof typeof typography;
export type TextColor = 'primary' | 'secondary' | 'muted' | 'income' | 'expense' | 'warning' | 'onPrimary' | 'link';

const COLOR_MAP: Record<TextColor, string> = {
  primary: colors.textPrimary,
  secondary: colors.textSecondary,
  muted: colors.textMuted,
  income: colors.income,
  expense: colors.expense,
  warning: colors.warning,
  onPrimary: colors.textOnPrimary,
  link: colors.primary,
};

interface AppTextProps extends TextProps {
  variant?: TextVariant;
  color?: TextColor;
  align?: 'left' | 'center' | 'right';
}

/**
 * The only component that should render text. It enforces the type scale and
 * color palette, so you write <AppText variant="title"> instead of repeating
 * fontSize/fontWeight everywhere.
 *
 * Accessibility: font scaling ("Dynamic Type" on iOS, "Font size" on Android)
 * stays ON, so users who need bigger text get it. We cap it at 1.6x so
 * layouts degrade gracefully instead of breaking.
 */
export function AppText({
  variant = 'body',
  color = 'primary',
  align,
  style,
  maxFontSizeMultiplier = 1.6,
  ...rest
}: AppTextProps) {
  return (
    <Text
      {...rest}
      maxFontSizeMultiplier={maxFontSizeMultiplier}
      style={[typography[variant], { color: COLOR_MAP[color] }, align && { textAlign: align }, style]}
    />
  );
}
