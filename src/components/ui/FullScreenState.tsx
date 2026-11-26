import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, spacing } from '@/theme';
import { AppText } from './AppText';
import { Button } from './Button';
import { Icon, type IconName } from './Icon';

/**
 * Whole-screen states shown outside the navigator (loading, fatal errors).
 * These render without a header or tab bar, so they handle safe areas themselves.
 */

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center} accessibilityRole="progressbar" accessibilityLabel={message}>
        <ActivityIndicator size="large" color={colors.primary} />
        <AppText color="secondary">{message}</AppText>
      </View>
    </SafeAreaView>
  );
}

interface ErrorStateAction {
  label: string;
  onPress: () => void;
}

interface ErrorStateProps {
  title: string;
  message: string;
  icon?: IconName;
  primaryAction?: ErrorStateAction;
  secondaryAction?: ErrorStateAction;
}

export function ErrorState({ title, message, icon = 'cloud-offline-outline', primaryAction, secondaryAction }: ErrorStateProps) {
  return (
    <SafeAreaView style={styles.root}>
      <View style={styles.center}>
        <Icon name={icon} size={48} color={colors.expense} />
        <AppText variant="title" align="center" accessibilityRole="header">
          {title}
        </AppText>
        <AppText color="secondary" align="center">
          {message}
        </AppText>
        <View style={styles.actions}>
          {primaryAction && <Button title={primaryAction.label} onPress={primaryAction.onPress} />}
          {secondaryAction && (
            <Button title={secondaryAction.label} onPress={secondaryAction.onPress} variant="secondary" />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.lg,
    gap: spacing.md,
    width: '100%',
    maxWidth: 480,
    alignSelf: 'center',
  },
  actions: { alignSelf: 'stretch', gap: spacing.sm, marginTop: spacing.sm },
});
