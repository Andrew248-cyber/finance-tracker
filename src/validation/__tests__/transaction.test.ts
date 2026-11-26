import type { Transaction } from '@/types/finance';
import {
  MAX_DESCRIPTION_LENGTH,
  emptyTransactionForm,
  transactionToForm,
  validateTransaction,
  type TransactionFormValues,
} from '../transaction';

const TODAY = '2026-11-26';

const validExpense: TransactionFormValues = {
  type: 'expense',
  amountText: '12.50',
  description: 'Lunch',
  categoryId: 'food',
  date: '2026-11-26',
};

const validate = (overrides: Partial<TransactionFormValues>) =>
  validateTransaction({ ...validExpense, ...overrides }, TODAY);

describe('validateTransaction: success', () => {
  it('produces a draft with integer cents', () => {
    expect(validate({})).toEqual({
      ok: true,
      data: { type: 'expense', categoryId: 'food', amountCents: 1250, description: 'Lunch', date: '2026-11-26' },
    });
  });

  it('accepts income with an income category', () => {
    const result = validate({ type: 'income', categoryId: 'salary', amountText: '2,500' });
    expect(result).toEqual({
      ok: true,
      data: { type: 'income', categoryId: 'salary', amountCents: 250000, description: 'Lunch', date: '2026-11-26' },
    });
  });

  it('trims the description and date', () => {
    const result = validate({ description: '  Coffee  ', date: ' 2026-11-01 ' });
    expect(result.ok && result.data).toMatchObject({ description: 'Coffee', date: '2026-11-01' });
  });

  it('accepts a description exactly at the length limit', () => {
    expect(validate({ description: 'x'.repeat(MAX_DESCRIPTION_LENGTH) }).ok).toBe(true);
  });

  it('accepts past dates', () => {
    expect(validate({ date: '2020-02-29' }).ok).toBe(true);
  });
});

describe('validateTransaction: field errors', () => {
  test.each([
    ['', 'Enter an amount.'],
    ['abc', 'Enter a valid amount, like 12.50.'],
    ['-5', 'Enter a valid amount, like 12.50.'],
    ['1.234', 'Use at most 2 decimal places.'],
    ['999999999', 'That amount is too large.'],
    ['0', 'Amount must be greater than zero.'],
    ['0.00', 'Amount must be greater than zero.'],
  ])('amount %p -> %p', (amountText, message) => {
    expect(validate({ amountText })).toEqual({ ok: false, error: { amount: message } });
  });

  test.each([
    ['', 'Enter a description.'],
    ['    ', 'Enter a description.'],
    ['x'.repeat(MAX_DESCRIPTION_LENGTH + 1), `Keep it under ${MAX_DESCRIPTION_LENGTH} characters.`],
  ])('description %p -> error', (description, message) => {
    expect(validate({ description })).toEqual({ ok: false, error: { description: message } });
  });

  test.each(['', '2026-02-30', '11/26/2026', 'yesterday'])('date %p is invalid', (date) => {
    expect(validate({ date })).toEqual({ ok: false, error: { date: 'Enter a real date as YYYY-MM-DD.' } });
  });

  it('rejects future dates', () => {
    expect(validate({ date: '2026-11-27' })).toEqual({ ok: false, error: { date: "Date can't be in the future." } });
  });

  it('requires a category', () => {
    expect(validate({ categoryId: null })).toEqual({ ok: false, error: { categoryId: 'Choose a category.' } });
  });

  it('rejects a category that does not match the type', () => {
    // e.g. user picked "Food", then switched to Income
    expect(validate({ type: 'income', categoryId: 'food' })).toEqual({
      ok: false,
      error: { categoryId: 'Choose a category.' },
    });
    expect(validate({ type: 'expense', categoryId: 'salary' }).ok).toBe(false);
  });

  it('reports every invalid field at once', () => {
    const result = validateTransaction(emptyTransactionForm(TODAY), TODAY);
    expect(result).toEqual({
      ok: false,
      error: { amount: 'Enter an amount.', description: 'Enter a description.', categoryId: 'Choose a category.' },
    });
  });
});

describe('form helpers', () => {
  it('creates an empty expense form dated today', () => {
    expect(emptyTransactionForm(TODAY)).toEqual({
      type: 'expense',
      amountText: '',
      description: '',
      categoryId: null,
      date: TODAY,
    });
  });

  it('converts a transaction to form values that validate back to the same data', () => {
    const t: Transaction = {
      id: 'x',
      type: 'income',
      amountCents: 100005,
      description: 'Bonus',
      categoryId: 'salary',
      date: '2026-11-20',
      createdAt: 'c',
      updatedAt: 'u',
    };
    const form = transactionToForm(t);
    expect(form.amountText).toBe('1000.05');
    expect(validateTransaction(form, TODAY)).toEqual({
      ok: true,
      data: { type: 'income', categoryId: 'salary', amountCents: 100005, description: 'Bonus', date: '2026-11-20' },
    });
  });
});
