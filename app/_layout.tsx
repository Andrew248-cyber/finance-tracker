import { Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { FinanceGate } from '@/components/app/FinanceGate';
import { ErrorState } from '@/components/ui';
import { FinanceProvider } from '@/context/FinanceProvider';
import { colors } from '@/theme';

/**
 * Root layout: wraps EVERY route. This is where app-wide providers go.
 *
 *   FinanceProvider   loads data and owns state
 *     FinanceGate     loading / error / ready
 *       Stack         root navigator: (tabs) now, add/edit modals in Phase 3
 */
export default function RootLayout() {
  return (
    <FinanceProvider>
      <StatusBar style="dark" />
      <FinanceGate>
        <Stack screenOptions={{ contentStyle: { backgroundColor: colors.background } }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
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
