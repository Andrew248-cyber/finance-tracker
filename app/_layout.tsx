import { router, Stack, type ErrorBoundaryProps } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { FinanceGate } from '@/components/app/FinanceGate';
import { ErrorState, HeaderButton, LoadingState } from '@/components/ui';
import { AuthProvider } from '@/context/AuthProvider';
import { FinanceProvider } from '@/context/FinanceProvider';
import { useAuth } from '@/hooks/useAuth';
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
 *   AuthProvider        who is logged in (Supabase session)
 *     FinanceProvider   loads data and owns state
 *       RootNavigator   picks which screens exist, based on login state
 */
export default function RootLayout() {
  return (
    <AuthProvider>
      <FinanceProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </FinanceProvider>
    </AuthProvider>
  );
}

function RootNavigator() {
  const { state } = useAuth();

  if (state.status === 'loading') return <LoadingState message="Checking your account…" />;
  if (state.status === 'unconfigured') {
    return (
      <ErrorState
        icon="construct-outline"
        title="Server not configured"
        message="Add EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local (see .env.example), then restart with: npx expo start --clear"
      />
    );
  }

  const signedIn = state.status === 'signedIn';

  return (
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
        {/*
          Stack.Protected: screens inside only exist while `guard` is true.
          Signing in/out flips the guards and Expo Router redirects for us.
          This is UI-level protection only; the REAL protection is Row Level
          Security in the database (supabase/migrations).
        */}
        <Stack.Protected guard={signedIn}>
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
            options={{ presentation: 'modal', title: 'Account & data', headerLeft: doneButton }}
          />
          <Stack.Screen
            name="budget/[categoryId]"
            options={{ presentation: 'modal', title: 'Budget', headerLeft: cancelButton }}
          />
        </Stack.Protected>

        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
    </FinanceGate>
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
