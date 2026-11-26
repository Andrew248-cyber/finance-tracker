import type { ExpenseCategoryId, IncomeCategoryId } from '@/constants/categories';

/**
 * Money is ALWAYS an integer number of cents. $12.34 is stored as 1234.
 * This alias doesn't enforce anything at runtime; it documents intent so
 * `amountCents: Cents` reads differently from a plain `count: number`.
 */
export type Cents = number;

/** A calendar date, "YYYY-MM-DD" (e.g. "2026-11-26"). No time, no timezone. */
export type IsoDate = string;

/** A calendar month, "YYYY-MM" (e.g. "2026-11"). */
export type MonthKey = string;

export type TransactionType = 'income' | 'expense';

interface TransactionBase {
  id: string;
  /** Always positive. Whether it adds or subtracts comes from `type`. */
  amountCents: Cents;
  description: string;
  date: IsoDate;
  /** Full ISO timestamps; used for tie-breaking sort order and auditing. */
  createdAt: string;
  updatedAt: string;
}

/**
 * A discriminated union: `type` is the "discriminant". After checking
 * `if (t.type === 'expense')`, TypeScript knows `t.categoryId` is an
 * ExpenseCategoryId. It's impossible to build an expense filed under "Salary".
 */
export interface ExpenseTransaction extends TransactionBase {
  type: 'expense';
  categoryId: ExpenseCategoryId;
}

export interface IncomeTransaction extends TransactionBase {
  type: 'income';
  categoryId: IncomeCategoryId;
}

export type Transaction = ExpenseTransaction | IncomeTransaction;

/** A recurring monthly spending limit for one expense category. */
export interface Budget {
  categoryId: ExpenseCategoryId;
  monthlyLimitCents: Cents;
  updatedAt: string;
}

/** Exactly what gets written to storage. */
export interface FinanceData {
  transactions: Transaction[];
  budgets: Budget[];
}
