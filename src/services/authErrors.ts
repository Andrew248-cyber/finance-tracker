/**
 * Turns Supabase auth errors into messages a user can act on.
 *
 * Takes a plain shape instead of Supabase's error classes, so it stays a pure
 * function with no dependency on the SDK (and is trivial to test).
 */
export interface AuthErrorLike {
  name?: string;
  code?: string;
  status?: number;
  message?: string;
}

export interface FriendlyAuthError {
  message: string;
  /** The account exists but its email isn't confirmed. The UI offers "enter code". */
  needsVerification: boolean;
}

const MESSAGES: Record<string, string> = {
  invalid_credentials: 'Incorrect email or password.',
  email_not_confirmed: 'Please confirm your email first. We can send you a new code.',
  user_already_exists: 'An account with this email already exists. Try signing in.',
  email_exists: 'An account with this email already exists. Try signing in.',
  weak_password: 'That password is too weak. Use at least 8 characters with letters and numbers.',
  same_password: 'Choose a password different from your current one.',
  otp_expired: 'That code is wrong or has expired. Request a new one.',
  email_address_invalid: 'Enter a valid email address.',
  over_email_send_rate_limit: 'Too many emails were sent. Please wait a few minutes and try again.',
  over_request_rate_limit: 'Too many attempts. Please wait a moment and try again.',
  signup_disabled: 'New accounts are currently disabled.',
  user_banned: 'This account has been disabled.',
  session_expired: 'Your session has expired. Please sign in again.',
};

export function friendlyAuthError(error: AuthErrorLike): FriendlyAuthError {
  const needsVerification = error.code === 'email_not_confirmed';

  // Network failures: the SDK reports these as AuthRetryableFetchError, often with status 0.
  if (error.name === 'AuthRetryableFetchError' || error.status === 0) {
    return { message: "Can't reach the server. Check your internet connection and try again.", needsVerification };
  }

  const known = error.code !== undefined ? MESSAGES[error.code] : undefined;
  // Never show raw server messages: they can be confusing or leak internals.
  return { message: known ?? 'Something went wrong. Please try again.', needsVerification };
}
