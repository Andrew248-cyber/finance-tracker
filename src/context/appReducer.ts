import type { StorageError } from '@/storage/repository';
import type { FinanceData } from '@/types/finance';
import { assertNever } from './dataReducer';

/**
 * App-level state is modelled as a state machine with three statuses:
 *
 *   loading ──load/succeeded──▶ ready
 *      │ ▲                        (data available)
 *      │ └──load/started──┐
 *      └──load/failed──▶ error
 *
 * Using a union instead of separate booleans (isLoading, hasError, ...) makes
 * impossible combinations, like "loading AND error", unrepresentable.
 * Screens can only access `data` after checking `status === 'ready'`.
 */
export type FinanceState =
  | { status: 'loading' }
  | { status: 'error'; error: StorageError }
  | {
      status: 'ready';
      data: FinanceData;
      /** Message shown when the most recent save failed; null when fine. */
      saveError: string | null;
      /** Count of unreadable records skipped on load; 0 hides the warning. */
      droppedRecords: number;
    };

export type AppAction =
  | { type: 'load/started' }
  | { type: 'load/succeeded'; data: FinanceData; droppedRecords: number }
  | { type: 'load/failed'; error: StorageError }
  | { type: 'data/replaced'; data: FinanceData }
  | { type: 'saveError/set'; message: string }
  | { type: 'saveError/dismissed' }
  | { type: 'droppedWarning/dismissed' };

export const initialFinanceState: FinanceState = { status: 'loading' };

export function appReducer(state: FinanceState, action: AppAction): FinanceState {
  switch (action.type) {
    case 'load/started':
      return { status: 'loading' };

    case 'load/succeeded':
      return { status: 'ready', data: action.data, saveError: null, droppedRecords: action.droppedRecords };

    case 'load/failed':
      return { status: 'error', error: action.error };

    // The remaining actions only make sense once data is loaded. In any other
    // status they're ignored, so the state machine can't jump states by mistake.
    case 'data/replaced':
      if (state.status !== 'ready' || state.data === action.data) return state;
      return { ...state, data: action.data };

    case 'saveError/set':
      if (state.status !== 'ready') return state;
      return { ...state, saveError: action.message };

    case 'saveError/dismissed':
      if (state.status !== 'ready' || state.saveError === null) return state;
      return { ...state, saveError: null };

    case 'droppedWarning/dismissed':
      if (state.status !== 'ready' || state.droppedRecords === 0) return state;
      return { ...state, droppedRecords: 0 };

    default:
      return assertNever(action);
  }
}
