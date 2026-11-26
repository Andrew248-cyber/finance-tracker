import type { Transaction } from '@/types/finance';
import {
  createTransaction,
  editTransaction,
  filterTransactions,
  groupByDay,
  signedAmount,
  sortByNewest,
} from '../transactions';

/** Small factory: build a transaction by overriding only what a test cares about. */
function tx(overrides: Partial<Transaction> & Pick<Transaction, 'id'>): Transaction {
  return {
    type: 'expense',
    categoryId: 'food',
    amountCents: 1000,
    description: 'Item',
    date: '2026-11-26',
    createdAt: '2026-11-26T10:00:00.000Z',
    updatedAt: '2026-11-26T10:00:00.000Z',
    ...overrides,
  } as Transaction;
}

describe('createTransaction / editTransaction', () => {
  const draft = { type: 'expense', categoryId: 'food', amountCents: 500, description: 'Tea', date: '2026-11-26' } as const;

  it('stamps id and timestamps on create', () => {
    expect(createTransaction(draft, { id: 'abc', nowIso: '2026-11-26T12:00:00.000Z' })).toEqual({
      ...draft,
      id: 'abc',
      createdAt: '2026-11-26T12:00:00.000Z',
      updatedAt: '2026-11-26T12:00:00.000Z',
    });
  });

  it('keeps id and createdAt on edit, updates everything else', () => {
    const original = tx({ id: 'keep', createdAt: '2026-01-01T00:00:00.000Z' });
    const edited = editTransaction(
      original,
      { type: 'income', categoryId: 'gifts', amountCents: 2000, description: 'Gift', date: '2026-11-20' },
      '2026-11-26T15:00:00.000Z',
    );
    expect(edited).toEqual({
      id: 'keep',
      type: 'income',
      categoryId: 'gifts',
      amountCents: 2000,
      description: 'Gift',
      date: '2026-11-20',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-11-26T15:00:00.000Z',
    });
  });
});

describe('signedAmount', () => {
  it('is positive for income and negative for expenses', () => {
    expect(signedAmount(tx({ id: 'a', type: 'income', categoryId: 'salary', amountCents: 300 }))).toBe(300);
    expect(signedAmount(tx({ id: 'b', amountCents: 300 }))).toBe(-300);
  });
});

describe('sortByNewest', () => {
  const older = tx({ id: 'older', date: '2026-11-01' });
  const morning = tx({ id: 'morning', createdAt: '2026-11-26T08:00:00.000Z' });
  const evening = tx({ id: 'evening', createdAt: '2026-11-26T20:00:00.000Z' });

  it('orders by date desc, then creation time desc', () => {
    expect(sortByNewest([older, morning, evening]).map((t) => t.id)).toEqual(['evening', 'morning', 'older']);
  });

  it('does not mutate the input array', () => {
    const input = Object.freeze([older, morning, evening]);
    sortByNewest(input);
    expect(input.map((t) => t.id)).toEqual(['older', 'morning', 'evening']);
  });
});

describe('filterTransactions', () => {
  const lunch = tx({ id: 'lunch', description: 'Lunch with Sam' });
  const bus = tx({ id: 'bus', description: 'Bus pass', categoryId: 'transportation' });
  const pay = tx({ id: 'pay', type: 'income', categoryId: 'salary', description: 'November pay' });
  const all = [lunch, bus, pay];
  const ids = (list: Transaction[]) => list.map((t) => t.id);

  it('returns everything for "all" with no query', () => {
    expect(ids(filterTransactions(all, { type: 'all', query: '' }))).toEqual(['lunch', 'bus', 'pay']);
  });

  it('filters by type', () => {
    expect(ids(filterTransactions(all, { type: 'income', query: '' }))).toEqual(['pay']);
    expect(ids(filterTransactions(all, { type: 'expense', query: '' }))).toEqual(['lunch', 'bus']);
  });

  it('searches description case-insensitively and ignores surrounding spaces', () => {
    expect(ids(filterTransactions(all, { type: 'all', query: '  SAM ' }))).toEqual(['lunch']);
  });

  it('searches by category name', () => {
    expect(ids(filterTransactions(all, { type: 'all', query: 'transport' }))).toEqual(['bus']);
    expect(ids(filterTransactions(all, { type: 'all', query: 'salary' }))).toEqual(['pay']);
  });

  it('combines type and query', () => {
    expect(ids(filterTransactions(all, { type: 'expense', query: 'pay' }))).toEqual([]);
  });
});

describe('groupByDay', () => {
  const TODAY = '2026-11-26';

  it('returns no sections for no transactions', () => {
    expect(groupByDay([], TODAY)).toEqual([]);
  });

  it('groups consecutive same-day items with relative titles and net totals', () => {
    const sorted = [
      tx({ id: 'a', date: '2026-11-26', amountCents: 1000 }),
      tx({ id: 'b', date: '2026-11-26', type: 'income', categoryId: 'salary', amountCents: 5000 }),
      tx({ id: 'c', date: '2026-11-25', amountCents: 250 }),
      tx({ id: 'd', date: '2026-11-02', amountCents: 100 }),
    ];
    const sections = groupByDay(sorted, TODAY);

    expect(sections.map((s) => [s.title, s.netCents, s.data.map((t) => t.id)])).toEqual([
      ['Today', 4000, ['a', 'b']],
      ['Yesterday', -250, ['c']],
      ['Nov 2, 2026', -100, ['d']],
    ]);
  });
});
