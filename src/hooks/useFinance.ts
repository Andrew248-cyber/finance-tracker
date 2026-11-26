import { useContext } from 'react';

import { FinanceContext, type FinanceContextValue } from '@/context/FinanceProvider';
import type { FinanceData } from '@/types/finance';

/** Access the whole finance context. Throws if used outside <FinanceProvider>. */
export function useFinance(): FinanceContextValue {
  const value = useContext(FinanceContext);
  if (value === undefined) {
    throw new Error('useFinance must be used inside <FinanceProvider>.');
  }
  return value;
}

/**
 * Loaded data, for screens that render inside <FinanceGate> (all of them).
 * The gate guarantees status === 'ready', so screens don't need to repeat
 * loading/error checks. If that assumption is ever broken, this fails loudly.
 */
export function useFinanceData(): FinanceData {
  const { state } = useFinance();
  if (state.status !== 'ready') {
    throw new Error('useFinanceData called before data finished loading. Is the screen inside <FinanceGate>?');
  }
  return state.data;
}
