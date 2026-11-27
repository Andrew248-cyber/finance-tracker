import { router } from 'expo-router';
import { useState } from 'react';

import { AuthHeader } from '@/components/auth/AuthHeader';
import { Banner, Button, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAuthSubmit } from '@/hooks/useAuthSubmit';
import { normalizeEmail } from '@/validation/auth';

/** Route: /sign-in. On success the root layout's guard switches to the app automatically. */
export default function SignInScreen() {
  const { signIn, resendSignupCode } = useAuth();
  const form = useAuthSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  async function openVerification() {
    const address = normalizeEmail(email);
    await form.submit(() => resendSignupCode(address));
    router.push({ pathname: '/verify-email', params: { email: address } });
  }

  return (
    <Screen>
      <AuthHeader icon="wallet-outline" title="Welcome back" subtitle="Sign in to see your finances on any device." />

      {form.error && <Banner tone="error" message={form.error.message} onDismiss={() => form.setError(null)} />}
      {form.error?.needsVerification && (
        <Button title="Send me a new code" variant="secondary" onPress={openVerification} disabled={form.busy} />
      )}

      <TextField
        label="Email"
        value={email}
        onChangeText={(t) => {
          setEmail(t);
          form.clearFieldError('email');
        }}
        error={form.fieldErrors.email}
        keyboardType="email-address"
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        textContentType="emailAddress" // lets iOS offer saved emails
        returnKeyType="next"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          form.clearFieldError('password');
        }}
        error={form.fieldErrors.password}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        textContentType="password" // iOS Keychain / password manager autofill
        returnKeyType="go"
        onSubmitEditing={() => form.submit(() => signIn({ email, password }))}
      />

      <Button title="Sign in" onPress={() => form.submit(() => signIn({ email, password }))} loading={form.busy} />
      <Button title="Forgot password?" variant="ghost" onPress={() => router.push('/forgot-password')} />
      <Button title="Create an account" variant="secondary" onPress={() => router.push('/sign-up')} />
    </Screen>
  );
}
