import AsyncStorage from '@react-native-async-storage/async-storage';

import { SCHEMA_VERSION, STORAGE_KEYS } from '@/constants/storage';
import type { Budget, FinanceData, Transaction } from '@/types/finance';
import { createFinanceRepository, type KeyValueStorage } from '../repository';

// ---------- Test fixtures ----------

const expense: Transaction = {
  id: 't1',
  type: 'expense',
  amountCents: 1250,
  description: 'Lunch',
  categoryId: 'food',
  date: '2026-11-26',
  createdAt: '2026-11-26T12:00:00.000Z',
  updatedAt: '2026-11-26T12:00:00.000Z',
};

const income: Transaction = {
  id: 't2',
  type: 'income',
  amountCents: 250000,
  description: 'Paycheck',
  categoryId: 'salary',
  date: '2026-11-15',
  createdAt: '2026-11-15T09:00:00.000Z',
  updatedAt: '2026-11-15T09:00:00.000Z',
};

const budget: Budget = { categoryId: 'food', monthlyLimitCents: 40000, updatedAt: '2026-11-01T00:00:00.000Z' };

const sampleData: FinanceData = { transactions: [expense, income], budgets: [budget] };

/** A simple in-memory storage. A Map stands in for the phone's disk. */
function createMemoryStorage(initial: Record<string, string> = {}): KeyValueStorage & { store: Map<string, string> } {
  const store = new Map(Object.entries(initial));
  return {
    store,
    getItem: async (key) => store.get(key) ?? null,
    setItem: async (key, value) => {
      store.set(key, value);
    },
    removeItem: async (key) => {
      store.delete(key);
    },
  };
}

const envelope = (body: object) => JSON.stringify({ version: SCHEMA_VERSION, ...body });

// ---------- Tests ----------

describe('financeRepository', () => {
  it('returns empty data on first launch (nothing saved yet)', async () => {
    const repo = createFinanceRepository(createMemoryStorage());
    const result = await repo.load();
    expect(result).toEqual({ ok: true, data: { data: { transactions: [], budgets: [] }, droppedRecords: 0 } });
  });

  it('round-trips data: what you save is what you load', async () => {
    const repo = createFinanceRepository(createMemoryStorage());
    expect(await repo.save(sampleData)).toEqual({ ok: true, data: undefined });

    const loaded = await repo.load();
    expect(loaded).toEqual({ ok: true, data: { data: sampleData, droppedRecords: 0 } });
  });

  it('writes a versioned envelope', async () => {
    const storage = createMemoryStorage();
    await createFinanceRepository(storage).save(sampleData);
    const written = JSON.parse(storage.store.get(STORAGE_KEYS.data) ?? 'null');
    expect(written.version).toBe(SCHEMA_VERSION);
    expect(written.transactions).toHaveLength(2);
  });

  it('works against the AsyncStorage API (via the library-provided Jest mock)', async () => {
    const repo = createFinanceRepository(); // default = AsyncStorage
    await repo.save(sampleData);
    expect(await AsyncStorage.getItem(STORAGE_KEYS.data)).not.toBeNull();
    const loaded = await repo.load();
    expect(loaded.ok && loaded.data.data).toEqual(sampleData);
    await repo.clear();
    expect(await AsyncStorage.getItem(STORAGE_KEYS.data)).toBeNull();
  });

  describe('corrupt or unexpected data', () => {
    it('reports invalid JSON as corrupt and backs up the raw text', async () => {
      const storage = createMemoryStorage({ [STORAGE_KEYS.data]: '{not json' });
      const result = await createFinanceRepository(storage).load();

      expect(result.ok).toBe(false);
      if (!result.ok) expect(result.error.code).toBe('corrupt');
      expect(storage.store.get(STORAGE_KEYS.corruptBackup)).toBe('{not json');
    });

    it('treats valid JSON in the wrong shape as corrupt', async () => {
      const storage = createMemoryStorage({ [STORAGE_KEYS.data]: '[1,2,3]' });
      const result = await createFinanceRepository(storage).load();
      expect(result.ok || result.error.code).toBe('corrupt');
    });

    it('refuses data from a newer app version without backing up or altering it', async () => {
      const raw = JSON.stringify({ version: SCHEMA_VERSION + 1, transactions: [], budgets: [] });
      const storage = createMemoryStorage({ [STORAGE_KEYS.data]: raw });
      const result = await createFinanceRepository(storage).load();

      expect(result.ok || result.error.code).toBe('newer_version');
      expect(storage.store.get(STORAGE_KEYS.data)).toBe(raw);
    });

    it('skips individual invalid records but keeps the valid ones', async () => {
      const badRecords = [
        { ...expense, id: 'float', amountCents: 12.5 }, // float money
        { ...expense, id: 'neg', amountCents: -100 },
        { ...expense, id: 'date', date: '2026-02-30' },
        { ...expense, id: 'cat', categoryId: 'salary' }, // income category on an expense
        { ...income, id: 'type', type: 'transfer' },
        'not an object',
        null,
      ];
      const storage = createMemoryStorage({
        [STORAGE_KEYS.data]: envelope({
          transactions: [expense, ...badRecords, income],
          budgets: [budget, { categoryId: 'salary', monthlyLimitCents: 100, updatedAt: 'x' }],
        }),
      });

      const result = await createFinanceRepository(storage).load();
      expect(result).toEqual({
        ok: true,
        data: { data: { transactions: [expense, income], budgets: [budget] }, droppedRecords: badRecords.length + 1 },
      });
      // The original is preserved so nothing is permanently lost.
      expect(storage.store.has(STORAGE_KEYS.corruptBackup)).toBe(true);
    });

    it('treats missing arrays as empty', async () => {
      const storage = createMemoryStorage({ [STORAGE_KEYS.data]: envelope({}) });
      const result = await createFinanceRepository(storage).load();
      expect(result).toEqual({ ok: true, data: { data: { transactions: [], budgets: [] }, droppedRecords: 0 } });
    });
  });

  describe('device storage failures', () => {
    const failing: KeyValueStorage = {
      getItem: () => Promise.reject(new Error('disk on fire')),
      setItem: () => Promise.reject(new Error('quota exceeded')),
      removeItem: () => Promise.reject(new Error('nope')),
    };

    it('turns read errors into a Result instead of throwing', async () => {
      const result = await createFinanceRepository(failing).load();
      expect(result).toEqual({
        ok: false,
        error: { code: 'read_failed', message: 'Could not read saved data: disk on fire' },
      });
    });

    it('turns write errors into a Result instead of throwing', async () => {
      const result = await createFinanceRepository(failing).save(sampleData);
      expect(result).toEqual({
        ok: false,
        error: { code: 'write_failed', message: 'Could not save your changes: quota exceeded' },
      });
    });

    it('turns clear errors into a Result instead of throwing', async () => {
      const result = await createFinanceRepository(failing).clear();
      expect(result.ok || result.error.code).toBe('write_failed');
    });
  });
});

describe('financeRepository: duplicates', () => {
  it('drops records with duplicate ids (and duplicate budget categories) on load', async () => {
    const storage = createMemoryStorage({
      [STORAGE_KEYS.data]: envelope({
        transactions: [expense, { ...expense, description: 'same id' }, income],
        budgets: [budget, { ...budget, monthlyLimitCents: 1 }],
      }),
    });
    const result = await createFinanceRepository(storage).load();
    expect(result).toEqual({ ok: true, data: { data: sampleData, droppedRecords: 2 } });
  });
});
