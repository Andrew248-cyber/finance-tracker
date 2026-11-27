import {
  normalizeEmail,
  validateCode,
  validateEmailOnly,
  validatePasswordReset,
  validateSignIn,
  validateSignUp,
} from '../auth';

describe('normalizeEmail', () => {
  it('trims and lowercases', () => {
    expect(normalizeEmail('  Me@Example.COM ')).toBe('me@example.com');
  });
});

describe('validateSignIn', () => {
  it('accepts a normalized email and any non-empty password', () => {
    expect(validateSignIn({ email: ' A@b.co ', password: 'x' })).toEqual({
      ok: true,
      data: { email: 'a@b.co', password: 'x' },
    });
  });

  test.each([
    ['', 'Enter your email.'],
    ['nope', 'Enter a valid email address.'],
    ['a@b', 'Enter a valid email address.'],
    ['a b@c.com', 'Enter a valid email address.'],
  ])('rejects email %p', (email, message) => {
    expect(validateSignIn({ email, password: 'x' })).toEqual({ ok: false, error: { email: message } });
  });

  it('requires a password', () => {
    expect(validateSignIn({ email: 'a@b.co', password: '' })).toEqual({
      ok: false,
      error: { password: 'Enter your password.' },
    });
  });
});

describe('validateSignUp', () => {
  const valid = { email: 'a@b.co', password: 'secret123', confirmPassword: 'secret123' };

  it('accepts a strong, confirmed password', () => {
    expect(validateSignUp(valid)).toEqual({ ok: true, data: { email: 'a@b.co', password: 'secret123' } });
  });

  test.each([
    ['short1', 'Use at least 8 characters.'],
    ['a1'.repeat(37), 'Use at most 72 characters.'], // 74 chars
    ['onlyletters', 'Include at least one letter and one number.'],
    ['12345678', 'Include at least one letter and one number.'],
  ])('rejects password %p', (password, message) => {
    expect(validateSignUp({ ...valid, password, confirmPassword: password })).toEqual({
      ok: false,
      error: { password: message },
    });
  });

  it('requires the confirmation to match', () => {
    expect(validateSignUp({ ...valid, confirmPassword: 'secret124' })).toEqual({
      ok: false,
      error: { confirmPassword: "Passwords don't match." },
    });
  });

  it('reports all problems at once', () => {
    const result = validateSignUp({ email: '', password: 'x', confirmPassword: 'y' });
    expect(result.ok || Object.keys(result.error).sort()).toEqual(['confirmPassword', 'email', 'password']);
  });
});

describe('codes', () => {
  test.each(['123456', '123 456', '12345678'])('accepts %p', (code) => {
    expect(validateCode({ code }).ok).toBe(true);
  });

  test.each(['', '12345', 'abcdef', '12345678901'])('rejects %p', (code) => {
    expect(validateCode({ code })).toEqual({ ok: false, error: { code: 'Enter the code from the email.' } });
  });

  it('validates a password reset (code + new password)', () => {
    expect(validatePasswordReset({ code: '123 456', password: 'newpass99', confirmPassword: 'newpass99' })).toEqual({
      ok: true,
      data: { code: '123456', password: 'newpass99' },
    });
    expect(validatePasswordReset({ code: '1', password: 'x', confirmPassword: 'x' }).ok).toBe(false);
  });
});

describe('validateEmailOnly', () => {
  it('normalizes or rejects', () => {
    expect(validateEmailOnly({ email: ' X@Y.io' })).toEqual({ ok: true, data: { email: 'x@y.io' } });
    expect(validateEmailOnly({ email: 'x' }).ok).toBe(false);
  });
});
