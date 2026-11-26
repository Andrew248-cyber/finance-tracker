import { SCHEMA_VERSION } from '@/constants/storage';
import type { FinanceData, Transaction } from '@/types/finance';
import { BACKUP_APP_ID, backupFileName, parseBackup, serializeBackup, summarizeData } from '../backup';

const lunch: Transaction = {
  id: 't1',
  type: 'expense',
  amountCents: 1250,
  description: 'Lunch',
  categoryId: 'food',
  date: '2026-11-26',
  createdAt: '2026-11-26T12:00:00.000Z',
  updatedAt: '2026-11-26T12:00:00.000Z',
};
const pay: Transaction = { ...lunch, id: 't2', type: 'income', categoryId: 'salary', amountCents: 250000, date: '2026-10-01' };
const data: FinanceData = {
  transactions: [lunch, pay],
  budgets: [{ categoryId: 'food', monthlyLimitCents: 40000, updatedAt: '2026-11-01T00:00:00.000Z' }],
};

describe('serializeBackup / parseBackup', () => {
  it('round-trips: restoring an export gives back exactly the same data', () => {
    const text = serializeBackup(data, '2026-11-26T18:00:00.000Z');
    expect(parseBackup(text)).toEqual({ ok: true, data: { data, droppedRecords: 0 } });
  });

  it('writes an identifiable, versioned file', () => {
    const json = JSON.parse(serializeBackup(data, '2026-11-26T18:00:00.000Z'));
    expect(json).toMatchObject({ app: BACKUP_APP_ID, version: SCHEMA_VERSION, exportedAt: '2026-11-26T18:00:00.000Z' });
  });

  test.each([
    ['', 'invalid_json'],
    ['{not json', 'invalid_json'],
    ['[]', 'not_a_backup'],
    ['null', 'not_a_backup'],
    ['{"version":1,"transactions":[]}', 'not_a_backup'], // valid shape but no app marker
    [JSON.stringify({ app: 'some-other-app', version: 1, transactions: [] }), 'not_a_backup'],
    [JSON.stringify({ app: BACKUP_APP_ID, version: 'one' }), 'not_a_backup'],
    [JSON.stringify({ app: BACKUP_APP_ID, version: SCHEMA_VERSION + 1, transactions: [] }), 'newer_version'],
  ])('rejects %p as %p', (text, error) => {
    expect(parseBackup(text)).toEqual({ ok: false, error });
  });

  it('skips invalid and duplicate records but keeps the rest', () => {
    const text = JSON.stringify({
      app: BACKUP_APP_ID,
      version: SCHEMA_VERSION,
      transactions: [lunch, { ...lunch, amountCents: 9.99 }, { ...lunch, description: 'dup id' }, pay],
      budgets: [data.budgets[0], { ...data.budgets[0], monthlyLimitCents: 1 }],
    });
    expect(parseBackup(text)).toEqual({ ok: true, data: { data, droppedRecords: 3 } });
  });
});

describe('summarizeData', () => {
  it('counts records and finds the date range', () => {
    expect(summarizeData(data)).toEqual({
      transactionCount: 2,
      budgetCount: 1,
      dateRange: { from: '2026-10-01', to: '2026-11-26' },
    });
  });

  it('has no date range without transactions', () => {
    expect(summarizeData({ transactions: [], budgets: [] }).dateRange).toBeNull();
  });
});

describe('backupFileName', () => {
  it('includes the date', () => {
    expect(backupFileName('2026-11-26')).toBe('finance-tracker-backup-2026-11-26.json');
  });
});
