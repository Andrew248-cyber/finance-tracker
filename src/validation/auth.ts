import { err, ok, type Result } from '@/types/result';

/** Supabase hashes passwords with bcrypt, which only uses the first 72 bytes. */
export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72;

export type AuthField = 'email' | 'password' | 'confirmPassword' | 'code';
export type AuthFieldErrors = Partial<Record<AuthField, string>>;

/** Emails are case-insensitive in practice; normalizing avoids "Me@x.com" vs "me@x.com" accounts. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Deliberately simple: one @, something on both sides, a dot in the domain.
// Real validation is "can we deliver a code to it", which Supabase does.
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): string | undefined {
  if (email === '') return 'Enter your email.';
  if (!EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return undefined;
}

function newPasswordErrors(password: string, confirmPassword: string): AuthFieldErrors {
  const errors: AuthFieldErrors = {};
  if (password.length < PASSWORD_MIN) errors.password = `Use at least ${PASSWORD_MIN} characters.`;
  else if (password.length > PASSWORD_MAX) errors.password = `Use at most ${PASSWORD_MAX} characters.`;
  else if (!/[A-Za-z]/.test(password) || !/\d/.test(password)) errors.password = 'Include at least one letter and one number.';
  if (confirmPassword !== password) errors.confirmPassword = "Passwords don't match.";
  return errors;
}

const done = <T>(errors: AuthFieldErrors, value: T): Result<T, AuthFieldErrors> =>
  Object.keys(errors).length > 0 ? err(errors) : ok(value);

export function validateSignIn(input: { email: string; password: string }) {
  const email = normalizeEmail(input.email);
  const errors: AuthFieldErrors = {};
  const e = emailError(email);
  if (e) errors.email = e;
  // Don't enforce new-password rules on sign-in: older accounts may predate them.
  if (input.password === '') errors.password = 'Enter your password.';
  return done(errors, { email, password: input.password });
}

export function validateSignUp(input: { email: string; password: string; confirmPassword: string }) {
  const email = normalizeEmail(input.email);
  const errors: AuthFieldErrors = { ...newPasswordErrors(input.password, input.confirmPassword) };
  const e = emailError(email);
  if (e) errors.email = e;
  return done(errors, { email, password: input.password });
}

export function validateEmailOnly(input: { email: string }) {
  const email = normalizeEmail(input.email);
  const e = emailError(email);
  return done(e ? { email: e } : {}, { email });
}

/** Codes are 6–10 digits depending on project settings. Spaces are ignored ("123 456"). */
export function normalizeCode(code: string): string {
  return code.replace(/\s/g, '');
}

export function validateCode(input: { code: string }) {
  const code = normalizeCode(input.code);
  return done(/^\d{6,10}$/.test(code) ? {} : { code: 'Enter the code from the email.' }, { code });
}

export function validatePasswordReset(input: { code: string; password: string; confirmPassword: string }) {
  const code = normalizeCode(input.code);
  const errors: AuthFieldErrors = { ...newPasswordErrors(input.password, input.confirmPassword) };
  if (!/^\d{6,10}$/.test(code)) errors.code = 'Enter the code from the email.';
  return done(errors, { code, password: input.password });
}
