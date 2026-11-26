import { useState, type Ref } from 'react';
import { StyleSheet, TextInput, View, type TextInputInstance, type TextInputProps } from 'react-native';

import { colors, radii, spacing, typography } from '@/theme';
import { AppText } from './AppText';

interface TextFieldProps extends Omit<TextInputProps, 'style'> {
  label: string;
  ref?: Ref<TextInputInstance>;
  /** Validation message. When set, the field turns red and the message is announced. */
  error?: string | null;
  /** Helper text shown when there's no error, e.g. "Format: YYYY-MM-DD". */
  hint?: string;
}

/**
 * Labeled input with built-in error display.
 * In React 19 `ref` is a normal prop, so it's forwarded via `...rest`
 * without the old forwardRef wrapper.
 */
export function TextField({ label, error, hint, onFocus, onBlur, ...rest }: TextFieldProps) {
  const [focused, setFocused] = useState(false);
  const hasError = error != null && error !== '';

  const borderColor = hasError ? colors.expense : focused ? colors.primary : colors.border;

  return (
    <View style={styles.container}>
      <AppText variant="label" color="secondary">
        {label}
      </AppText>
      <TextInput
        {...rest}
        accessibilityLabel={label}
        accessibilityHint={hasError ? error : hint}
        placeholderTextColor={colors.textMuted}
        maxFontSizeMultiplier={1.6}
        onFocus={(e) => {
          setFocused(true);
          onFocus?.(e);
        }}
        onBlur={(e) => {
          setFocused(false);
          onBlur?.(e);
        }}
        style={[styles.input, { borderColor }]}
      />
      {hasError ? (
        // accessibilityLiveRegion: Android announces the message when it appears.
        <AppText variant="caption" color="expense" accessibilityLiveRegion="polite" accessibilityRole="alert">
          {error}
        </AppText>
      ) : hint !== undefined ? (
        <AppText variant="caption" color="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs },
  input: {
    ...typography.body,
    color: colors.textPrimary,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    minHeight: 48,
  },
});
