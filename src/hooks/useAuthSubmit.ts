import { useCallback, useState } from 'react';

import type { AuthActionError } from '@/context/AuthProvider';
import type { Result } from '@/types/result';
import type { AuthField, AuthFieldErrors } from '@/validation/auth';

/**
 * Shared form plumbing for the auth screens: busy flag, inline field errors,
 * and a banner error. Each screen only says WHAT to submit.
 */
export function useAuthSubmit() {
  const [busy, setBusy] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const [error, setError] = useState<{ message: string; needsVerification: boolean } | null>(null);

  const submit = useCallback(
    async <T,>(action: () => Promise<Result<T, AuthActionError>>): Promise<Result<T, AuthActionError> | null> => {
      if (busy) return null; // ignore double taps
      setBusy(true);
      setError(null);
      setFieldErrors({});
      const result = await action();
      setBusy(false);
      if (!result.ok) {
        if (result.error.kind === 'validation') setFieldErrors(result.error.fieldErrors);
        else setError({ message: result.error.message, needsVerification: result.error.needsVerification });
      }
      return result;
    },
    [busy],
  );

  /** Clear one field's error as the user edits it. */
  const clearFieldError = useCallback((field: AuthField) => {
    setFieldErrors((prev) => (prev[field] === undefined ? prev : { ...prev, [field]: undefined }));
  }, []);

  return { busy, fieldErrors, error, setError, submit, clearFieldError };
}
