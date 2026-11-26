import { SCHEMA_VERSION } from '@/constants/storage';
import { migrateToCurrent } from '../migrations';

describe('migrateToCurrent', () => {
  it('passes current-version data through unchanged', () => {
    const raw = { version: SCHEMA_VERSION, transactions: [], budgets: [] };
    expect(migrateToCurrent(raw)).toEqual({ ok: true, data: raw });
  });

  test.each([null, 42, 'text', [], {}, { version: '1' }, { version: 1.5 }])(
    'rejects non-envelope %p',
    (raw) => {
      expect(migrateToCurrent(raw)).toEqual({ ok: false, error: 'not_an_envelope' });
    },
  );

  it('refuses data from a newer schema', () => {
    expect(migrateToCurrent({ version: SCHEMA_VERSION + 1 })).toEqual({ ok: false, error: 'newer_version' });
  });

  it('fails clearly if an old version has no migration path', () => {
    expect(migrateToCurrent({ version: 0, transactions: [] })).toEqual({ ok: false, error: 'missing_migration' });
  });
});
