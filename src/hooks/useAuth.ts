import { useContext } from 'react';

import { AuthContext, type AuthContextValue } from '@/context/AuthProvider';

/** Login state and actions. Throws if used outside <AuthProvider>. */
export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext);
  if (value === undefined) throw new Error('useAuth must be used inside <AuthProvider>.');
  return value;
}
