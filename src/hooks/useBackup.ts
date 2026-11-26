import { useCallback } from 'react';

import { pickJsonFile, shareTextFile } from '@/platform/files';
import {
  BACKUP_ERROR_MESSAGES,
  backupFileName,
  parseBackup,
  serializeBackup,
  summarizeData,
  type BackupSummary,
} from '@/services/backup';
import { csvFileName, transactionsToCsv } from '@/services/csv';
import type { FinanceData } from '@/types/finance';
import { err, ok, type Result } from '@/types/result';
import { todayIso } from '@/utils/date';
import { useFinance, useFinanceData } from './useFinance';

/** A validated backup, ready to restore once the user confirms. */
export interface PreparedRestore {
  fileName: string;
  data: FinanceData;
  summary: BackupSummary;
  droppedRecords: number;
}

/**
 * Export / import, wired together:
 *   export:  current data -> serialize (service) -> temp file + share sheet (platform)
 *   restore: file picker (platform) -> parse + validate (service) -> confirm (UI) -> apply
 *
 * Restore is split into two steps (prepare, then restore) so the screen
 * can show what's in the file and ask for confirmation in between.
 */
export function useBackup() {
  const { apply } = useFinance();
  const data = useFinanceData();

  const exportBackup = useCallback(
    () =>
      shareTextFile({
        fileName: backupFileName(todayIso()),
        contents: serializeBackup(data, new Date().toISOString()),
        mimeType: 'application/json',
        uti: 'public.json',
        dialogTitle: 'Save your Finance Tracker backup',
      }),
    [data],
  );

  const exportCsv = useCallback(
    () =>
      shareTextFile({
        fileName: csvFileName(todayIso()),
        contents: transactionsToCsv(data.transactions),
        mimeType: 'text/csv',
        uti: 'public.comma-separated-values-text',
        dialogTitle: 'Export transactions as CSV',
      }),
    [data.transactions],
  );

  /** Step 1: pick and validate a file. ok(null) means the user cancelled. */
  const prepareRestore = useCallback(async (): Promise<Result<PreparedRestore | null, string>> => {
    const picked = await pickJsonFile();
    if (!picked.ok) return picked;
    if (picked.data === null) return ok(null);

    const parsed = parseBackup(picked.data.text);
    if (!parsed.ok) return err(BACKUP_ERROR_MESSAGES[parsed.error]);

    return ok({
      fileName: picked.data.name,
      data: parsed.data.data,
      summary: summarizeData(parsed.data.data),
      droppedRecords: parsed.data.droppedRecords,
    });
  }, []);

  /** Step 2: replace all data (after the user confirmed). */
  const restore = useCallback(
    async (prepared: PreparedRestore): Promise<Result<void, string>> => {
      const saved = await apply({ type: 'data/restored', data: prepared.data });
      return saved.ok ? ok(undefined) : err(saved.error.message);
    },
    [apply],
  );

  return { current: summarizeData(data), exportBackup, exportCsv, prepareRestore, restore };
}
