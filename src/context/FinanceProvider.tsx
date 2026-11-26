import { createContext, useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react';

import {
  createEmptyData,
  financeRepository,
  type FinanceRepository,
  type StorageError,
} from '@/storage/repository';
import { err, ok, type Result } from '@/types/result';
import { appReducer, initialFinanceState, type FinanceState } from './appReducer';
import { dataReducer, type DataAction } from './dataReducer';
import { createPersistence, type Persistence } from './persistence';

export interface FinanceContextValue {
  state: FinanceState;
  /** Apply a data change: updates the UI immediately, saves, rolls back on failure. */
  apply: (action: DataAction) => Promise<Result<void, StorageError>>;
  /** Re-read everything from storage (e.g. "Try again" after a load error). */
  reload: () => Promise<void>;
  /** Wipe saved data and start empty. Any corrupt-data backup is kept. */
  resetAllData: () => Promise<Result<void, StorageError>>;
  dismissSaveError: () => void;
  dismissDroppedWarning: () => void;
}

/**
 * `undefined` default lets useFinance() detect "used outside the provider"
 * and fail with a clear message instead of a confusing null crash.
 */
export const FinanceContext = createContext<FinanceContextValue | undefined>(undefined);

interface FinanceProviderProps {
  children: ReactNode;
  /** Injectable for tests/previews; defaults to real AsyncStorage. */
  repository?: FinanceRepository;
}

export function FinanceProvider({ children, repository = financeRepository }: FinanceProviderProps) {
  const [state, dispatch] = useReducer(appReducer, initialFinanceState);

  // useRef holds a value that survives re-renders WITHOUT causing them.
  // Perfect for the persistence coordinator, which is not UI state.
  const persistenceRef = useRef<Persistence | null>(null);
  if (persistenceRef.current === null) {
    persistenceRef.current = createPersistence(repository.save, createEmptyData());
  }
  const persistence = persistenceRef.current;

  // Guards `apply` from saving before real data has loaded. Otherwise an early
  // save of "empty + one change" would overwrite the user's stored data.
  const isReadyRef = useRef(false);

  const reload = useCallback(async () => {
    isReadyRef.current = false;
    dispatch({ type: 'load/started' });
    const result = await repository.load();
    if (result.ok) {
      persistence.reset(result.data.data);
      isReadyRef.current = true;
      dispatch({ type: 'load/succeeded', data: result.data.data, droppedRecords: result.data.droppedRecords });
    } else {
      dispatch({ type: 'load/failed', error: result.error });
    }
  }, [repository, persistence]);

  // Load once on mount. (In development React may run effects twice to
  // surface bugs. A second load is harmless here.)
  useEffect(() => {
    void reload();
  }, [reload]);

  const apply = useCallback(
    async (action: DataAction): Promise<Result<void, StorageError>> => {
      if (!isReadyRef.current) {
        return err({ code: 'write_failed', message: 'Your data is still loading. Please try again.' });
      }

      const before = persistence.getCurrent();
      const next = dataReducer(before, action);
      if (next === before) return ok(undefined); // nothing changed, nothing to save

      dispatch({ type: 'data/replaced', data: next }); // optimistic: show it now
      const outcome = await persistence.commit(next);
      if (outcome.ok) return ok(undefined);

      if (outcome.rollbackTo) dispatch({ type: 'data/replaced', data: outcome.rollbackTo });
      dispatch({ type: 'saveError/set', message: outcome.error.message });
      return err(outcome.error);
    },
    [persistence],
  );

  const resetAllData = useCallback(async () => {
    const result = await repository.clear();
    if (result.ok) await reload();
    return result;
  }, [repository, reload]);

  const dismissSaveError = useCallback(() => dispatch({ type: 'saveError/dismissed' }), []);
  const dismissDroppedWarning = useCallback(() => dispatch({ type: 'droppedWarning/dismissed' }), []);

  // useMemo keeps the context value referentially stable between renders, so
  // consumers only re-render when something they receive actually changed.
  const value = useMemo<FinanceContextValue>(
    () => ({ state, apply, reload, resetAllData, dismissSaveError, dismissDroppedWarning }),
    [state, apply, reload, resetAllData, dismissSaveError, dismissDroppedWarning],
  );

  return <FinanceContext.Provider value={value}>{children}</FinanceContext.Provider>;
}
