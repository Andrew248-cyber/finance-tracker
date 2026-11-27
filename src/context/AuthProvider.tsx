import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';

import { supabase } from '@/platform/supabase';
import { friendlyAuthError, type AuthErrorLike } from '@/services/authErrors';
import { err, ok, type Result } from '@/types/result';
import {
  validateCode,
  validateEmailOnly,
  validatePasswordReset,
  validateSignIn,
  validateSignUp,
  type AuthFieldErrors,
} from '@/validation/auth';

/**
 * Auth state, as a state machine (same idea as FinanceState):
 *   loading -> signedOut | signedIn       (and 'unconfigured' if .env.local is missing)
 */
export type AuthState =
  | { status: 'loading' }
  | { status: 'unconfigured' }
  | { status: 'signedOut' }
  | { status: 'signedIn'; user: { id: string; email: string } };

/** Why an auth action failed. Screens show field errors inline and others in a banner. */
export type AuthActionError =
  | { kind: 'validation'; fieldErrors: AuthFieldErrors }
  | { kind: 'auth'; message: string; needsVerification: boolean };

type AuthResult<T = void> = Promise<Result<T, AuthActionError>>;

export interface AuthContextValue {
  state: AuthState;
  signIn(input: { email: string; password: string }): AuthResult;
  /** `needsVerification`: the project requires email confirmation, so go enter the code. */
  signUp(input: { email: string; password: string; confirmPassword: string }): AuthResult<{ needsVerification: boolean; email: string }>;
  verifyEmailCode(input: { email: string; code: string }): AuthResult;
  resendSignupCode(email: string): AuthResult;
  sendPasswordResetCode(input: { email: string }): AuthResult<{ email: string }>;
  resetPassword(input: { email: string; code: string; password: string; confirmPassword: string }): AuthResult;
  signOut(): AuthResult;
}

export const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function toState(session: Session | null): AuthState {
  if (!session) return { status: 'signedOut' };
  return { status: 'signedIn', user: { id: session.user.id, email: session.user.email ?? '' } };
}

const authFailure = (e: AuthErrorLike) => err<AuthActionError>({ kind: 'auth', ...friendlyAuthError(e) });
const invalid = (fieldErrors: AuthFieldErrors) => err<AuthActionError>({ kind: 'validation', fieldErrors });
const NOT_CONFIGURED = err<AuthActionError>({
  kind: 'auth',
  message: 'The app isn’t connected to a server yet.',
  needsVerification: false,
});

/**
 * Owns the login session. Screens never import Supabase; they call these
 * actions (via useAuth) and get back a Result, like the finance actions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>(supabase ? { status: 'loading' } : { status: 'unconfigured' });

  useEffect(() => {
    const client = supabase;
    if (!client) return;

    // 1) Restore a saved session on launch.
    client.auth.getSession().then(({ data }) => setState(toState(data.session)));

    // 2) Follow every later change: sign in/out, token refresh, expiry.
    const { data: listener } = client.auth.onAuthStateChange((_event, session) => setState(toState(session)));

    // 3) Only refresh tokens while the app is in the foreground (saves battery,
    //    and refreshes promptly when the user comes back to the app).
    const appState = AppState.addEventListener('change', (next) => {
      if (next === 'active') client.auth.startAutoRefresh();
      else client.auth.stopAutoRefresh();
    });

    return () => {
      listener.subscription.unsubscribe();
      appState.remove();
    };
  }, []);

  const signIn = useCallback<AuthContextValue['signIn']>(async (input) => {
    const v = validateSignIn(input);
    if (!v.ok) return invalid(v.error);
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.signInWithPassword(v.data);
    return error ? authFailure(error) : ok(undefined);
  }, []);

  const signUp = useCallback<AuthContextValue['signUp']>(async (input) => {
    const v = validateSignUp(input);
    if (!v.ok) return invalid(v.error);
    if (!supabase) return NOT_CONFIGURED;
    const { data, error } = await supabase.auth.signUp(v.data);
    if (error) return authFailure(error);
    // No session means the project requires confirming the email first.
    return ok({ needsVerification: data.session === null, email: v.data.email });
  }, []);

  const verifyEmailCode = useCallback<AuthContextValue['verifyEmailCode']>(async (input) => {
    const v = validateCode(input);
    if (!v.ok) return invalid(v.error);
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.verifyOtp({ email: input.email, token: v.data.code, type: 'email' });
    return error ? authFailure(error) : ok(undefined);
  }, []);

  const resendSignupCode = useCallback<AuthContextValue['resendSignupCode']>(async (email) => {
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.resend({ type: 'signup', email });
    return error ? authFailure(error) : ok(undefined);
  }, []);

  const sendPasswordResetCode = useCallback<AuthContextValue['sendPasswordResetCode']>(async (input) => {
    const v = validateEmailOnly(input);
    if (!v.ok) return invalid(v.error);
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.resetPasswordForEmail(v.data.email);
    return error ? authFailure(error) : ok({ email: v.data.email });
  }, []);

  const resetPassword = useCallback<AuthContextValue['resetPassword']>(async (input) => {
    const v = validatePasswordReset(input);
    if (!v.ok) return invalid(v.error);
    if (!supabase) return NOT_CONFIGURED;
    // Step 1: the code proves you own the email and signs you in...
    const verified = await supabase.auth.verifyOtp({ email: input.email, token: v.data.code, type: 'recovery' });
    if (verified.error) return authFailure(verified.error);
    // Step 2: ...which is what allows setting a new password.
    const updated = await supabase.auth.updateUser({ password: v.data.password });
    return updated.error ? authFailure(updated.error) : ok(undefined);
  }, []);

  const signOut = useCallback<AuthContextValue['signOut']>(async () => {
    if (!supabase) return NOT_CONFIGURED;
    const { error } = await supabase.auth.signOut();
    return error ? authFailure(error) : ok(undefined);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({ state, signIn, signUp, verifyEmailCode, resendSignupCode, sendPasswordResetCode, resetPassword, signOut }),
    [state, signIn, signUp, verifyEmailCode, resendSignupCode, sendPasswordResetCode, resetPassword, signOut],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
