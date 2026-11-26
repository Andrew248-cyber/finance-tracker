import type { ReactNode } from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { colors, spacing } from '@/theme';

interface ScreenProps {
  children: ReactNode;
  /** Default true. Pass false when the screen owns its own scrolling (e.g. a FlatList). */
  scroll?: boolean;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Content never gets wider than this, so it stays readable on tablets and landscape. */
const MAX_CONTENT_WIDTH = 640;

/**
 * Standard page container: background, consistent padding and vertical
 * rhythm (`gap`), and a centered max-width column.
 *
 * Safe areas: tab screens sit between a header (handles the top notch) and
 * the tab bar (handles the home indicator), so no extra insets are needed here.
 */
export function Screen({ children, scroll = true, contentStyle }: ScreenProps) {
  const inner = <View style={[styles.column, contentStyle]}>{children}</View>;

  if (!scroll) return <View style={[styles.root, styles.padded]}>{inner}</View>;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.padded}
      // Taps on buttons work even while the keyboard is open.
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      // iOS: adds bottom inset while the keyboard is open so focused inputs can scroll into view.
      automaticallyAdjustKeyboardInsets
    >
      {inner}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  padded: { padding: spacing.md, paddingBottom: spacing.xl, flexGrow: 1 },
  column: {
    width: '100%',
    maxWidth: MAX_CONTENT_WIDTH,
    alignSelf: 'center',
    gap: spacing.md,
    flexGrow: 1,
  },
});
