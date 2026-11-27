import { router } from 'expo-router';
import { useState } from 'react';

import { AuthHeader } from '@/components/auth/AuthHeader';
import { Banner, Button, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAuthSubmit } from '@/hooks/useAuthSubmit';
import { PASSWORD_MIN } from '@/validation/auth';

/** Route: /sign-up */
export default function SignUpScreen() {
  const { signUp } = useAuth();
  const form = useAuthSubmit();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function handleSubmit() {
    const result = await form.submit(() => signUp({ email, password, confirmPassword }));
    // If confirmation isn't required, a session exists and the guard opens the app by itself.
    if (result?.ok && result.data.needsVerification) {
      router.push({ pathname: '/verify-email', params: { email: result.data.email } });
    }
  }

  return (
    <Screen>
      <AuthHeader
        icon="person-add-outline"
        title="Create your account"
        subtitle="Your data syncs to your account, so it's safe if you lose your phone."
      />

      {form.error && <Banner tone="error" message={form.error.message} onDismiss={() => form.setError(null)} />}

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
        textContentType="emailAddress"
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={(t) => {
          setPassword(t);
          form.clearFieldError('password');
        }}
        error={form.fieldErrors.password}
        hint={`At least ${PASSWORD_MIN} characters, with a letter and a number.`}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword" // iOS can suggest a strong password
      />
      <TextField
        label="Confirm password"
        value={confirmPassword}
        onChangeText={(t) => {
          setConfirmPassword(t);
          form.clearFieldError('confirmPassword');
        }}
        error={form.fieldErrors.confirmPassword}
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        textContentType="newPassword"
        returnKeyType="go"
        onSubmitEditing={handleSubmit}
      />

      <Button title="Create account" onPress={handleSubmit} loading={form.busy} />
      <Button title="I already have an account" variant="ghost" onPress={() => router.back()} />
    </Screen>
  );
}
