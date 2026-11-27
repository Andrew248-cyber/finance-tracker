import { friendlyAuthError } from '../authErrors';

describe('friendlyAuthError', () => {
  it('maps known codes to clear messages', () => {
    expect(friendlyAuthError({ code: 'invalid_credentials', status: 400 })).toEqual({
      message: 'Incorrect email or password.',
      needsVerification: false,
    });
    expect(friendlyAuthError({ code: 'otp_expired' }).message).toMatch(/expired/);
  });

  it('flags unconfirmed emails so the UI can offer to enter a code', () => {
    expect(friendlyAuthError({ code: 'email_not_confirmed' }).needsVerification).toBe(true);
  });

  it('detects network failures', () => {
    expect(friendlyAuthError({ name: 'AuthRetryableFetchError', status: 0 }).message).toMatch(/internet/);
  });

  it('never shows raw server text for unknown errors', () => {
    const result = friendlyAuthError({ code: 'weird_internal_thing', message: 'pq: relation "x" does not exist' });
    expect(result.message).toBe('Something went wrong. Please try again.');
  });
});
