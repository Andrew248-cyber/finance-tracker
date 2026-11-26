import AsyncStorage from '@react-native-async-storage/async-storage';

import { SCHEMA_VERSION, STORAGE_KEYS } from '@/constants/storage';
import type { FinanceData } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { migrateToCurrent } from './migrations';
import { isBudget, isTransaction } from './schema';

/**
 * The repository is the ONLY module that knows AsyncStorage exists.
 * Everything above it works with typed `FinanceData` and `Result`s.
 * If we ever move to SQLite, only this file changes.
 */

/**
 * The minimal storage interface we depend on. AsyncStorage satisfies it, and
 * so does a tiny in-memory fake. That's "dependency injection": tests can
 * pass a fake that fails on purpose to exercise the error paths.
 */
export interface KeyValueStorage {
  getItem(key: string): Promise<string | null>;
  setItem(key: string, value: string): Promise<void>;
  removeItem(key: string): Promise<void>;
}

export type StorageErrorCode =
  | 'read_failed' // the device storage call itself threw
  | 'write_failed'
  | 'corrupt' // stored text isn't valid JSON / not our format (raw copy backed up)
  | 'newer_version'; // saved by a newer app version; refuse to touch it

export interface StorageError {
  code: StorageErrorCode;
  message: string;
}

export interface LoadResult {
  data: FinanceData;
  /** Records that failed validation and were skipped. Surfaced to the user, not hidden. */
  droppedRecords: number;
}

export interface FinanceRepository {
  load(): Promise<Result<LoadResult, StorageError>>;
  save(data: FinanceData): Promise<Result<void, StorageError>>;
  clear(): Promise<Result<void, StorageError>>;
}

/** A fresh object each call, so no two places ever share (and mutate) the same arrays. */
export const createEmptyData = (): FinanceData => ({ transactions: [], budgets: [] });

const errorMessage = (e: unknown): string => (e instanceof Error ? e.message : String(e));

export function createFinanceRepository(storage: KeyValueStorage = AsyncStorage): FinanceRepository {
  async function backupCorrupt(raw: string): Promise<void> {
    try {
      await storage.setItem(STORAGE_KEYS.corruptBackup, raw);
    } catch {
      // Best effort. If even this fails there's nothing more we can do.
    }
  }

  return {
    async load() {
      let raw: string | null;
      try {
        raw = await storage.getItem(STORAGE_KEYS.data);
      } catch (e) {
        return err({ code: 'read_failed', message: `Could not read saved data: ${errorMessage(e)}` });
      }

      // First launch: nothing saved yet. Not an error.
      if (raw === null) return ok({ data: createEmptyData(), droppedRecords: 0 });

      let parsed: unknown;
      try {
        parsed = JSON.parse(raw);
      } catch {
        await backupCorrupt(raw);
        return err({ code: 'corrupt', message: 'Saved data is unreadable. A backup copy was kept.' });
      }

      const migrated = migrateToCurrent(parsed);
      if (!migrated.ok) {
        if (migrated.error === 'newer_version') {
          return err({
            code: 'newer_version',
            message: 'Your data was saved by a newer version of the app. Please update the app.',
          });
        }
        await backupCorrupt(raw);
        return err({ code: 'corrupt', message: 'Saved data is in an unknown format. A backup copy was kept.' });
      }

      const { transactions, budgets } = migrated.data;
      const rawTransactions: unknown[] = Array.isArray(transactions) ? transactions : [];
      const rawBudgets: unknown[] = Array.isArray(budgets) ? budgets : [];

      // Keep valid records and skip broken ones. One bad record shouldn't
      // make the user lose access to everything else.
      const validTransactions = rawTransactions.filter(isTransaction);
      const validBudgets = rawBudgets.filter(isBudget);
      const droppedRecords =
        rawTransactions.length - validTransactions.length + (rawBudgets.length - validBudgets.length);

      if (droppedRecords > 0) await backupCorrupt(raw);

      return ok({ data: { transactions: validTransactions, budgets: validBudgets }, droppedRecords });
    },

    async save(data) {
      const envelope = { version: SCHEMA_VERSION, transactions: data.transactions, budgets: data.budgets };
      try {
        await storage.setItem(STORAGE_KEYS.data, JSON.stringify(envelope));
        return ok(undefined);
      } catch (e) {
        return err({ code: 'write_failed', message: `Could not save your changes: ${errorMessage(e)}` });
      }
    },

    async clear() {
      try {
        await storage.removeItem(STORAGE_KEYS.data);
        return ok(undefined);
      } catch (e) {
        return err({ code: 'write_failed', message: `Could not clear data: ${errorMessage(e)}` });
      }
    },
  };
}

/** The app-wide instance backed by real AsyncStorage. */
export const financeRepository = createFinanceRepository();
