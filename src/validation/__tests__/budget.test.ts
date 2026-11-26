import { validateBudgetAmount } from '../budget';

describe('validateBudgetAmount', () => {
  test.each([
    ['400', 40000],
    ['400.50', 40050],
    ['$1,200', 120000],
    ['0.01', 1],
  ])('accepts %p as %p cents', (text, cents) => {
    expect(validateBudgetAmount(text)).toEqual({ ok: true, data: cents });
  });

  test.each([
    ['', 'Enter a monthly amount.'],
    ['abc', 'Enter a valid amount, like 400 or 400.00.'],
    ['-50', 'Enter a valid amount, like 400 or 400.00.'],
    ['10.999', 'Use at most 2 decimal places.'],
    ['999999999', 'That amount is too large.'],
    ['0', 'Budget must be greater than zero. To stop tracking, remove the budget.'],
  ])('rejects %p', (text, message) => {
    expect(validateBudgetAmount(text)).toEqual({ ok: false, error: message });
  });
});
