import type { Transaction } from '@/types/finance';
import { csvFileName, escapeCsvField, transactionsToCsv } from '../csv';

const base = { createdAt: '2026-11-26T10:00:00.000Z', updatedAt: '2026-11-26T10:00:00.000Z' };

describe('escapeCsvField', () => {
  test.each([
    ['Lunch', 'Lunch'],
    ['Lunch, with Sam', '"Lunch, with Sam"'],
    ['He said "hi"', '"He said ""hi"""'],
    ['two\nlines', '"two\nlines"'],
    ['', ''],
  ])('%p -> %p', (input, expected) => {
    expect(escapeCsvField(input)).toBe(expected);
  });

  test.each([
    ['=HYPERLINK("http://x")', `"'=HYPERLINK(""http://x"")"`],
    ['+1 bonus', "'+1 bonus"],
    ['-refund', "'-refund"],
    ['@sum', "'@sum"],
    ['Normal = fine', 'Normal = fine'], // only a LEADING symbol is dangerous
  ])('neutralizes formula-like user text %p', (input, expected) => {
    expect(escapeCsvField(input, { userText: true })).toBe(expected);
  });
});

describe('transactionsToCsv', () => {
  const lunch: Transaction = { ...base, id: 'a', type: 'expense', amountCents: 1250, categoryId: 'food', description: 'Lunch, with Sam', date: '2026-11-26' };
  const pay: Transaction = { ...base, id: 'b', type: 'income', amountCents: 250000, categoryId: 'salary', description: 'Paycheck', date: '2026-11-01' };

  it('produces a BOM, header, newest-first rows with signed amounts, and CRLF line endings', () => {
    expect(transactionsToCsv([pay, lunch])).toBe(
      '﻿' +
        'Date,Type,Category,Description,Amount\r\n' +
        '2026-11-26,Expense,Food,"Lunch, with Sam",-12.50\r\n' +
        '2026-11-01,Income,Salary,Paycheck,2500.00\r\n',
    );
  });

  it('is just the header when there are no transactions', () => {
    expect(transactionsToCsv([])).toBe('﻿Date,Type,Category,Description,Amount\r\n');
  });

  it('names the file with the date', () => {
    expect(csvFileName('2026-11-26')).toBe('finance-tracker-transactions-2026-11-26.csv');
  });
});
