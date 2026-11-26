import { StyleSheet, View, type ViewProps } from 'react-native';

import { colors, radii, spacing } from '@/theme';

interface CardProps extends ViewProps {
  /** Remove inner padding, e.g. for edge-to-edge lists inside a card. */
  flush?: boolean;
}

export function Card({ flush = false, style, ...rest }: CardProps) {
  return <View {...rest} style={[styles.card, !flush && styles.padded, style]} />;
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    // `boxShadow` works on both iOS and Android in the New Architecture,
    // replacing the old iOS-only shadow* props + Android-only `elevation`.
    boxShadow: '0px 1px 3px rgba(15, 23, 42, 0.06)',
  },
  padded: { padding: spacing.md },
});
