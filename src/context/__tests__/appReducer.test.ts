import type { StorageError } from '@/storage/repository';
import { appReducer, initialFinanceState, type FinanceState } from '../appReducer';
import { emptyData, lunch } from './fixtures';

const readError: StorageError = { code: 'read_failed', message: 'disk on fire' };

const ready = (overrides: Partial<Extract<FinanceState, { status: 'ready' }>> = {}): FinanceState => ({
  status: 'ready',
  data: emptyData(),
  saveError: null,
  droppedRecords: 0,
  ...overrides,
});

describe('appReducer: loading lifecycle', () => {
  it('starts in loading', () => {
    expect(initialFinanceState).toEqual({ status: 'loading' });
  });

  it('loading -> ready on success', () => {
    const data = { transactions: [lunch], budgets: [] };
    expect(appReducer(initialFinanceState, { type: 'load/succeeded', data, droppedRecords: 2 })).toEqual({
      status: 'ready',
      data,
      saveError: null,
      droppedRecords: 2,
    });
  });

  it('loading -> error on failure', () => {
    expect(appReducer(initialFinanceState, { type: 'load/failed', error: readError })).toEqual({
      status: 'error',
      error: readError,
    });
  });

  it('error -> loading on retry', () => {
    const errored: FinanceState = { status: 'error', error: readError };
    expect(appReducer(errored, { type: 'load/started' })).toEqual({ status: 'loading' });
  });
});

describe('appReducer: ready-only actions', () => {
  it('replaces data', () => {
    const next = { transactions: [lunch], budgets: [] };
    const state = appReducer(ready(), { type: 'data/replaced', data: next });
    expect(state.status === 'ready' && state.data).toBe(next);
  });

  it('returns the same state object when data is identical (avoids re-render)', () => {
    const state = ready();
    if (state.status !== 'ready') throw new Error('unreachable');
    expect(appReducer(state, { type: 'data/replaced', data: state.data })).toBe(state);
  });

  it('sets and dismisses a save error', () => {
    const withError = appReducer(ready(), { type: 'saveError/set', message: 'Could not save' });
    expect(withError).toMatchObject({ saveError: 'Could not save' });
    expect(appReducer(withError, { type: 'saveError/dismissed' })).toMatchObject({ saveError: null });
  });

  it('dismisses the dropped-records warning', () => {
    const state = appReducer(ready({ droppedRecords: 3 }), { type: 'droppedWarning/dismissed' });
    expect(state).toMatchObject({ droppedRecords: 0 });
  });

  it('ignores data/error actions while loading or errored (no impossible jumps)', () => {
    const loading = initialFinanceState;
    const errored: FinanceState = { status: 'error', error: readError };
    for (const s of [loading, errored]) {
      expect(appReducer(s, { type: 'data/replaced', data: emptyData() })).toBe(s);
      expect(appReducer(s, { type: 'saveError/set', message: 'x' })).toBe(s);
      expect(appReducer(s, { type: 'saveError/dismissed' })).toBe(s);
      expect(appReducer(s, { type: 'droppedWarning/dismissed' })).toBe(s);
    }
  });
});
