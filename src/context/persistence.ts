import type { StorageError } from '@/storage/repository';
import type { FinanceData } from '@/types/finance';
import type { Result } from '@/types/result';

/**
 * Coordinates "optimistic" saves.
 *
 * Optimistic UI: when the user adds a transaction we show it IMMEDIATELY,
 * then save in the background. If the save fails, we roll back to the last
 * data we know is on disk, so the screen never shows something that isn't
 * actually stored.
 *
 * Two subtleties this module handles (and why it isn't inside a component):
 *
 * 1. Ordering. Saves run one at a time in a queue. Without it, a slow save of
 *    change A could finish AFTER a fast save of change B and overwrite it,
 *    leaving A without B on disk.
 *
 * 2. Rollback only when safe. Each save writes the FULL dataset. If change A
 *    fails but the user already made change B (whose data includes A), we
 *    don't roll back on A's failure. B's save is still pending and will
 *    either persist both or roll back to the last confirmed state itself.
 *
 * It's plain TypeScript with no React, so it can be unit tested directly.
 */

export type SaveFn = (data: FinanceData) => Promise<Result<void, StorageError>>;

export type CommitOutcome =
  | { ok: true }
  | {
      ok: false;
      error: StorageError;
      /** Data to restore in the UI, or null if a newer change superseded this one. */
      rollbackTo: FinanceData | null;
    };

export interface Persistence {
  /** Set the known-on-disk baseline (after loading). */
  reset(data: FinanceData): void;
  /** The latest data, including changes whose save is still in progress. */
  getCurrent(): FinanceData;
  /** Record `next` as current and save it (queued behind earlier saves). */
  commit(next: FinanceData): Promise<CommitOutcome>;
}

export function createPersistence(save: SaveFn, initial: FinanceData): Persistence {
  let lastSaved = initial; // what we know is on disk
  let current = initial; // what the UI shows
  let queue: Promise<unknown> = Promise.resolve();

  return {
    reset(data) {
      lastSaved = data;
      current = data;
    },

    getCurrent: () => current,

    async commit(next) {
      current = next;

      const run = queue.then(() => save(next));
      // Keep the chain alive even if a save throws unexpectedly.
      queue = run.catch(() => undefined);

      let result: Result<void, StorageError>;
      try {
        result = await run;
      } catch (e) {
        result = {
          ok: false,
          error: { code: 'write_failed', message: e instanceof Error ? e.message : String(e) },
        };
      }

      if (result.ok) {
        lastSaved = next;
        return { ok: true };
      }

      if (current === next) {
        // No newer change since. Safe to restore the last confirmed data.
        current = lastSaved;
        return { ok: false, error: result.error, rollbackTo: lastSaved };
      }
      return { ok: false, error: result.error, rollbackTo: null };
    },
  };
}
