import { SCHEMA_VERSION } from '@/constants/storage';
import { err, ok, type Result } from '@/types/result';
import { isRecord } from './schema';

/**
 * Persisted data is wrapped in an "envelope": { version, transactions, budgets }.
 *
 * When a future release changes the data shape, increment SCHEMA_VERSION and
 * add a step here, e.g. `1: (v1) => ({ ...v1, version: 2, tags: [] })`.
 * Old installs then upgrade step by step (1 -> 2 -> 3) on next launch,
 * instead of the app crashing on data it no longer understands.
 */
export interface Envelope {
  version: number;
  transactions: unknown;
  budgets: unknown;
}

type MigrationStep = (envelope: Envelope) => Envelope;

// Key = version being migrated FROM. Empty today: v1 is the first schema.
const MIGRATIONS: Record<number, MigrationStep> = {};

export type MigrationError = 'not_an_envelope' | 'newer_version' | 'missing_migration';

export function migrateToCurrent(raw: unknown): Result<Envelope, MigrationError> {
  if (!isRecord(raw) || typeof raw.version !== 'number' || !Number.isInteger(raw.version)) {
    return err('not_an_envelope');
  }

  // Data written by a newer app version (e.g. after a downgrade). We must not
  // guess, and we must not overwrite it with an older shape.
  if (raw.version > SCHEMA_VERSION) return err('newer_version');

  let envelope: Envelope = { version: raw.version, transactions: raw.transactions, budgets: raw.budgets };
  while (envelope.version < SCHEMA_VERSION) {
    const step = MIGRATIONS[envelope.version];
    if (!step) return err('missing_migration');
    envelope = step(envelope);
  }
  return ok(envelope);
}
