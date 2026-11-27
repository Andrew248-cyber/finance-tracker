import { useState } from 'react';

import { AuthHeader } from '@/components/auth/AuthHeader';
import { Banner, Button, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAuthSubmit } from '@/hooks/useAuthSubmit';
import { PASSWORD_MIN } from '@/validation/auth';

/**
 * Route: /forgot-password. Two steps on one screen:
 *   1. enter email -> we email a code
 *   2. enter code + new password -> signed in with the new password
 */
export default function ForgotPasswordScreen() {
  const { sendPasswordResetCode, resetPassword } = useAuth();
  const form = useAuthSubmit();
  const [step, setStep] = useState<'email' | 'reset'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  async function sendCode() {
    const result = await form.submit(() => sendPasswordResetCode({ email }));
    if (result?.ok) {
      setEmail(result.data.email);
      setStep('reset');
    }
  }

  if (step === 'email') {
    return (
      <Screen>
        <AuthHeader icon="key-outline" title="Forgot your password?" subtitle="Enter your email and we'll send you a code." />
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
          returnKeyType="send"
          onSubmitEditing={sendCode}
        />
        <Button title="Send code" onPress={sendCode} loading={form.busy} />
      </Screen>
    );
  }

  return (
    <Screen>
      <AuthHeader icon="lock-open-outline" title="Choose a new password" subtitle={`Enter the code we sent to ${email}.`} />
      {form.error && <Banner tone="error" message={form.error.message} onDismiss={() => form.setError(null)} />}
      <TextField
        label="Code"
        value={code}
        onChangeText={(t) => {
          setCode(t);
          form.clearFieldError('code');
        }}
        error={form.fieldErrors.code}
        keyboardType="number-pad"
        autoComplete="one-time-code"
        textContentType="oneTimeCode"
        maxLength={12}
      />
      <TextField
        label="New password"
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
        textContentType="newPassword"
      />
      <TextField
        label="Confirm new password"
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
      />
      <Button
        title="Set new password"
        onPress={() => form.submit(() => resetPassword({ email, code, password, confirmPassword }))}
        loading={form.busy}
      />
      <Button title="Send a new code" variant="ghost" onPress={sendCode} disabled={form.busy} />
    </Screen>
  );
}
