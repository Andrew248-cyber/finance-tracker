import type { FinanceData } from '@/types/finance';
import { dataReducer } from '../dataReducer';
import { emptyData, foodBudget, lunch, paycheck } from './fixtures';

/**
 * Deep-freezing the input makes any accidental mutation THROW in strict mode,
 * so these tests also prove the reducer never mutates its input.
 */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

const withData = (data: Partial<FinanceData>): FinanceData => deepFreeze({ ...emptyData(), ...data });

describe('dataReducer: transactions', () => {
  it('adds a transaction', () => {
    const before = withData({});
    const after = dataReducer(before, { type: 'transaction/added', transaction: lunch });
    expect(after.transactions).toEqual([lunch]);
    expect(before.transactions).toEqual([]); // original untouched
  });

  it('ignores adding a duplicate id (returns the same object)', () => {
    const before = withData({ transactions: [lunch] });
    expect(dataReducer(before, { type: 'transaction/added', transaction: { ...lunch, amountCents: 1 } })).toBe(before);
  });

  it('updates a transaction in place, keeping list order', () => {
    const before = withData({ transactions: [lunch, paycheck] });
    const edited = { ...lunch, amountCents: 999, description: 'Dinner' };
    const after = dataReducer(before, { type: 'transaction/updated', transaction: edited });
    expect(after.transactions).toEqual([edited, paycheck]);
  });

  it('can change an expense into income on update', () => {
    const before = withData({ transactions: [lunch] });
    const converted = { ...paycheck, id: lunch.id };
    const after = dataReducer(before, { type: 'transaction/updated', transaction: converted });
    expect(after.transactions).toEqual([converted]);
  });

  it('ignores updating an unknown id', () => {
    const before = withData({ transactions: [lunch] });
    expect(dataReducer(before, { type: 'transaction/updated', transaction: paycheck })).toBe(before);
  });

  it('deletes a transaction', () => {
    const before = withData({ transactions: [lunch, paycheck] });
    const after = dataReducer(before, { type: 'transaction/deleted', id: lunch.id });
    expect(after.transactions).toEqual([paycheck]);
  });

  it('ignores deleting an unknown id', () => {
    const before = withData({ transactions: [lunch] });
    expect(dataReducer(before, { type: 'transaction/deleted', id: 'nope' })).toBe(before);
  });

  it('leaves budgets untouched when transactions change (same reference)', () => {
    const before = withData({ budgets: [foodBudget] });
    const after = dataReducer(before, { type: 'transaction/added', transaction: lunch });
    expect(after.budgets).toBe(before.budgets);
  });
});

describe('dataReducer: budgets', () => {
  it('adds a budget for a new category', () => {
    const after = dataReducer(withData({}), { type: 'budget/set', budget: foodBudget });
    expect(after.budgets).toEqual([foodBudget]);
  });

  it('replaces (upserts) the budget for an existing category', () => {
    const before = withData({ budgets: [foodBudget] });
    const raised = { ...foodBudget, monthlyLimitCents: 50000 };
    const after = dataReducer(before, { type: 'budget/set', budget: raised });
    expect(after.budgets).toEqual([raised]);
  });

  it('keeps budgets for other categories', () => {
    const housing = { ...foodBudget, categoryId: 'housing' as const };
    const before = withData({ budgets: [foodBudget, housing] });
    const after = dataReducer(before, { type: 'budget/set', budget: { ...foodBudget, monthlyLimitCents: 1 } });
    expect(after.budgets).toHaveLength(2);
    expect(after.budgets).toContainEqual(housing);
  });

  it('removes a budget', () => {
    const before = withData({ budgets: [foodBudget] });
    expect(dataReducer(before, { type: 'budget/removed', categoryId: 'food' }).budgets).toEqual([]);
  });

  it('ignores removing a budget that does not exist', () => {
    const before = withData({ budgets: [foodBudget] });
    expect(dataReducer(before, { type: 'budget/removed', categoryId: 'housing' })).toBe(before);
  });
});

describe('dataReducer: unknown actions', () => {
  it('throws (assertNever) rather than silently ignoring', () => {
    // Simulates a bug that bypasses the type system, e.g. a typo'd action from untyped code.
    const bogus = { type: 'transaction/exploded' } as unknown as Parameters<typeof dataReducer>[1];
    expect(() => dataReducer(withData({}), bogus)).toThrow('Unhandled action');
  });
});

describe('dataReducer: restore', () => {
  it('replaces all data with the restored data', () => {
    const before = withData({ transactions: [lunch], budgets: [foodBudget] });
    const restored = { transactions: [paycheck], budgets: [] };
    expect(dataReducer(before, { type: 'data/restored', data: restored })).toBe(restored);
  });
});
