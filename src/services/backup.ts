import { SCHEMA_VERSION } from '@/constants/storage';
import { decodeFinanceData, type Decoded } from '@/storage/decode';
import type { FinanceData, IsoDate } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';

/** Marks a JSON file as ours, so a random JSON file is rejected with a clear message. */
export const BACKUP_APP_ID = 'finance-tracker';

export type BackupParseError = 'invalid_json' | 'not_a_backup' | 'newer_version';

export const BACKUP_ERROR_MESSAGES: Record<BackupParseError, string> = {
  invalid_json: "This file isn't readable. Choose a backup file created by Finance Tracker.",
  not_a_backup: "This file isn't a Finance Tracker backup.",
  newer_version: 'This backup was made by a newer version of the app. Update the app, then try again.',
};

/**
 * The backup file is the same versioned envelope we store on the device,
 * plus an app marker and timestamp. Reusing the format means restore can
 * reuse the same migration and validation code as normal app startup.
 */
export function serializeBackup(data: FinanceData, nowIso: string): string {
  const backup = {
    app: BACKUP_APP_ID,
    version: SCHEMA_VERSION,
    exportedAt: nowIso,
    transactions: data.transactions,
    budgets: data.budgets,
  };
  return JSON.stringify(backup, null, 2); // pretty-printed: human-readable if opened
}

/** Validates a backup file's text. Never trusts it: every record is checked. */
export function parseBackup(text: string): Result<Decoded, BackupParseError> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return err('invalid_json');
  }

  if (typeof parsed !== 'object' || parsed === null || (parsed as { app?: unknown }).app !== BACKUP_APP_ID) {
    return err('not_a_backup');
  }

  const decoded = decodeFinanceData(parsed);
  if (!decoded.ok) return err(decoded.error === 'newer_version' ? 'newer_version' : 'not_a_backup');
  return ok(decoded.data);
}

export interface BackupSummary {
  transactionCount: number;
  budgetCount: number;
  /** Oldest and newest transaction dates, or null when there are none. */
  dateRange: { from: IsoDate; to: IsoDate } | null;
}

/** What's inside, shown to the user before they confirm a restore. */
export function summarizeData(data: FinanceData): BackupSummary {
  let from: IsoDate | null = null;
  let to: IsoDate | null = null;
  for (const t of data.transactions) {
    if (from === null || t.date < from) from = t.date;
    if (to === null || t.date > to) to = t.date;
  }
  return {
    transactionCount: data.transactions.length,
    budgetCount: data.budgets.length,
    dateRange: from !== null && to !== null ? { from, to } : null,
  };
}

/** e.g. "finance-tracker-backup-2026-11-26.json" */
export function backupFileName(today: IsoDate): string {
  return `${BACKUP_APP_ID}-backup-${today}.json`;
}
