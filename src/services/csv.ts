import { CATEGORIES } from '@/constants/categories';
import type { IsoDate, Transaction } from '@/types/finance';
import { centsToInputString } from '@/utils/money';
import { signedAmount, sortByNewest } from './transactions';

const HEADER = ['Date', 'Type', 'Category', 'Description', 'Amount'];

/**
 * Escapes one CSV field (RFC 4180):
 *  - fields containing a comma, quote or line break are wrapped in quotes,
 *    and inner quotes are doubled:  He said "hi"  ->  "He said ""hi"""
 *
 * Plus "CSV injection" protection for user-typed text: spreadsheet apps run
 * cells starting with = + - @ as FORMULAS. A description like
 * =HYPERLINK("http://evil") would become a live link. Prefixing a ' makes
 * the spreadsheet show it as plain text.
 */
export function escapeCsvField(value: string, { userText = false } = {}): string {
  let v = value;
  if (userText && /^[=+\-@\t\r]/.test(v)) v = `'${v}`;
  return /[",\r\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v;
}

/**
 * Transactions as CSV, newest first. Amounts are signed decimals ("-12.50")
 * so spreadsheet SUM() works directly.
 *
 * Starts with a UTF-8 byte-order mark (﻿) so Excel detects UTF-8 and
 * shows characters like "é" or "€" correctly. Lines end with \r\n per the CSV spec.
 */
export function transactionsToCsv(transactions: readonly Transaction[]): string {
  const rows = sortByNewest(transactions).map((t) =>
    [
      t.date,
      t.type === 'income' ? 'Income' : 'Expense',
      CATEGORIES[t.categoryId].label,
      escapeCsvField(t.description, { userText: true }),
      centsToInputString(signedAmount(t)),
    ].join(','),
  );
  return `﻿${[HEADER.join(','), ...rows].join('\r\n')}\r\n`;
}

/** e.g. "finance-tracker-transactions-2026-11-26.csv" */
export function csvFileName(today: IsoDate): string {
  return `finance-tracker-transactions-${today}.csv`;
}
