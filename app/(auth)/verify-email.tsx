import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { AuthHeader } from '@/components/auth/AuthHeader';
import { Banner, Button, Screen, TextField } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useAuthSubmit } from '@/hooks/useAuthSubmit';

/** Route: /verify-email?email=... Enter the code emailed after sign-up. */
export default function VerifyEmailScreen() {
  const { email = '' } = useLocalSearchParams<{ email: string }>();
  const { verifyEmailCode, resendSignupCode } = useAuth();
  const form = useAuthSubmit();
  const [code, setCode] = useState('');
  const [resent, setResent] = useState(false);

  async function resend() {
    const result = await form.submit(() => resendSignupCode(email));
    if (result?.ok) setResent(true);
  }

  return (
    <Screen>
      <AuthHeader icon="mail-unread-outline" title="Check your email" subtitle={`We sent a code to ${email}.`} />

      {form.error && <Banner tone="error" message={form.error.message} onDismiss={() => form.setError(null)} />}
      {resent && !form.error && <Banner tone="success" message="A new code is on its way." onDismiss={() => setResent(false)} />}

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
        textContentType="oneTimeCode" // iOS can fill the code straight from Mail
        maxLength={12}
        autoFocus
      />

      {/* On success the session starts and the root guard opens the app. */}
      <Button title="Confirm" onPress={() => form.submit(() => verifyEmailCode({ email, code }))} loading={form.busy} />
      <Button title="Send a new code" variant="ghost" onPress={resend} disabled={form.busy} />
    </Screen>
  );
}
