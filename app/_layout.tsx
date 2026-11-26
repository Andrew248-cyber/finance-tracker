import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { FinanceGate } from '@/components/app/FinanceGate';
import { ErrorState, HeaderButton } from '@/components/ui';
import { FinanceProvider } from '@/context/FinanceProvider';
import { colors } from '@/theme';

/** "Cancel" for modals. iOS modals have no back arrow, so users need a visible way out. */
const cancelButton = () => (
  <HeaderButton label="Cancel" accessibilityLabel="Cancel" onPress={() => router.back()} />
);

/** "Done" for modals that don't edit anything (nothing to cancel). */
const doneButton = () => <HeaderButton label="Done" accessibilityLabel="Done" onPress={() => router.back()} />;

/**
 * Root layout: wraps EVERY route. This is where app-wide providers go.
 *
 *   FinanceProvider   loads data and owns state
 *     FinanceGate     loading / error / ready
 *       Stack         root navigator: (tabs) plus modal screens on top
 */
export default function RootLayout() {
  return (
    <FinanceProvider>
      <StatusBar style="dark" />
      <FinanceGate>
        <Stack
          screenOptions={{
            contentStyle: { backgroundColor: colors.background },
            headerStyle: { backgroundColor: colors.surface },
            headerTitleStyle: { fontSize: 17, fontWeight: '600', color: colors.textPrimary },
            headerTintColor: colors.primary,
            headerShadowVisible: false,
          }}
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {/* presentation: 'modal' slides up from the bottom (iOS sheet; Android full screen). */}
          <Stack.Screen
            name="transaction/new"
            options={{ presentation: 'modal', title: 'New transaction', headerLeft: cancelButton }}
          />
          <Stack.Screen
            name="transaction/[id]"
            options={{ presentation: 'modal', title: 'Edit transaction', headerLeft: cancelButton }}
          />
          <Stack.Screen
            name="settings"
            options={{ presentation: 'modal', title: 'Data & backup', headerLeft: doneButton }}
          />
          <Stack.Screen
            name="budget/[categoryId]"
            options={{ presentation: 'modal', title: 'Budget', headerLeft: cancelButton }}
          />
        </Stack>
      </FinanceGate>
    </FinanceProvider>
  );
}

/**
 * Expo Router convention: exporting `ErrorBoundary` from a route file catches
 * render errors thrown below it (a crash in a screen), and shows this instead
 * of a blank/red screen. `retry` re-renders the route.
 */
export function ErrorBoundary({ error, retry }: ErrorBoundaryProps) {
  return (
    <ErrorState
      icon="bug-outline"
      title="Something broke"
      message={__DEV__ ? error.message : 'An unexpected error occurred. Your saved data is safe.'}
      primaryAction={{ label: 'Try again', onPress: () => void retry() }}
    />
  );
}
