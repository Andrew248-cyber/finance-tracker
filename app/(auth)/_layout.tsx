import { Stack } from 'expo-router';

import { colors } from '@/theme';

/**
 * Screens for signed-out users. "(auth)" is a route group: it organizes files
 * without appearing in the URL (/sign-in, not /auth/sign-in). The root layout
 * only allows these screens while signed out (Stack.Protected).
 */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        contentStyle: { backgroundColor: colors.background },
        headerStyle: { backgroundColor: colors.background },
        headerTitleStyle: { fontSize: 17, fontWeight: '600', color: colors.textPrimary },
        headerTintColor: colors.primary,
        headerShadowVisible: false,
      }}
    >
      <Stack.Screen name="sign-in" options={{ title: 'Finance Tracker' }} />
      <Stack.Screen name="sign-up" options={{ title: 'Create account' }} />
      <Stack.Screen name="verify-email" options={{ title: 'Confirm email' }} />
      <Stack.Screen name="forgot-password" options={{ title: 'Reset password' }} />
    </Stack>
  );
}
