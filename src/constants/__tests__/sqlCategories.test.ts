import { EXPENSE_CATEGORY_IDS, INCOME_CATEGORY_IDS } from '../categories';

/**
 * The database repeats the category lists in CHECK constraints. If someone
 * adds a category in TypeScript but not in SQL, sync would fail on the
 * server for every transaction in that category. This test catches it.
 *
 * `jest.requireActual('fs')` with a minimal type avoids adding Node.js types
 * to the whole (React Native) project just for this one test.
 */
const fs = jest.requireActual<{ readFileSync(path: string, encoding: 'utf8'): string }>('fs');
const sql = fs.readFileSync('supabase/migrations/20261126000000_init.sql', 'utf8');

function sqlList(pattern: RegExp): string[] {
  const match = pattern.exec(sql);
  if (!match?.[1]) throw new Error(`Pattern not found in migration: ${pattern}`);
  return [...match[1].matchAll(/'([a-z_]+)'/g)].map((m) => m[1] ?? '');
}

describe('SQL category constraints match src/constants/categories.ts', () => {
  it('transactions: expense categories', () => {
    expect(sqlList(/type = 'expense' and category_id in \(([^)]*)\)/)).toEqual([...EXPENSE_CATEGORY_IDS]);
  });

  it('transactions: income categories', () => {
    expect(sqlList(/type = 'income' and category_id in \(([^)]*)\)/)).toEqual([...INCOME_CATEGORY_IDS]);
  });

  it('budgets: expense categories only', () => {
    expect(sqlList(/category_id\s+text\s+not null check \(category_id in \(([^)]*)\)\)/)).toEqual([
      ...EXPENSE_CATEGORY_IDS,
    ]);
  });
});
