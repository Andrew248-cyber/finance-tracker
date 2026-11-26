/**
 * Bump SCHEMA_VERSION whenever the shape of persisted data changes, and add a
 * migration step in src/storage/migrations.ts.
 */
export const SCHEMA_VERSION = 1;

export const STORAGE_KEYS = {
  data: '@finance-tracker/data',
  /** If saved data can't be parsed, the raw string is copied here so it isn't lost. */
  corruptBackup: '@finance-tracker/data-corrupt-backup',
} as const;
