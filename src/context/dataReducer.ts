import type { ExpenseCategoryId } from '@/constants/categories';
import type { Budget, FinanceData, Transaction } from '@/types/finance';

/**
 * Domain actions: every way the user's financial data can change.
 *
 * Each action is a discriminated union member keyed by `type`. The reducer's
 * `switch` gets full type narrowing: inside `case 'transaction/deleted'`,
 * TypeScript knows `action.id` exists.
 *
 * Naming convention: "domain/pastTenseEvent". Actions describe what
 * happened, and the reducer decides what that means for the state.
 */
export type DataAction =
  | { type: 'transaction/added'; transaction: Transaction }
  | { type: 'transaction/updated'; transaction: Transaction }
  | { type: 'transaction/deleted'; id: string }
  | { type: 'budget/set'; budget: Budget }
  | { type: 'budget/removed'; categoryId: ExpenseCategoryId }
  /** Replace everything (restore from backup). Data must already be validated. */
  | { type: 'data/restored'; data: FinanceData };

/**
 * A reducer is a PURE function: (state, action) => newState.
 *  - No side effects (no storage, no network, no Date.now()).
 *  - Never mutate the input. Always return new objects/arrays.
 *
 * Returning the SAME object when nothing changes is deliberate: callers can
 * check `next === prev` to skip a pointless save, and React skips re-renders.
 */
export function dataReducer(data: FinanceData, action: DataAction): FinanceData {
  switch (action.type) {
    case 'transaction/added': {
      if (data.transactions.some((t) => t.id === action.transaction.id)) return data;
      return { ...data, transactions: [...data.transactions, action.transaction] };
    }

    case 'transaction/updated': {
      const index = data.transactions.findIndex((t) => t.id === action.transaction.id);
      if (index === -1) return data;
      const transactions = [...data.transactions];
      transactions[index] = action.transaction;
      return { ...data, transactions };
    }

    case 'transaction/deleted': {
      const transactions = data.transactions.filter((t) => t.id !== action.id);
      if (transactions.length === data.transactions.length) return data;
      return { ...data, transactions };
    }

    case 'budget/set': {
      // "Upsert": replace the budget for this category if one exists, else add.
      const others = data.budgets.filter((b) => b.categoryId !== action.budget.categoryId);
      return { ...data, budgets: [...others, action.budget] };
    }

    case 'budget/removed': {
      const budgets = data.budgets.filter((b) => b.categoryId !== action.categoryId);
      if (budgets.length === data.budgets.length) return data;
      return { ...data, budgets };
    }

    case 'data/restored':
      return action.data;

    default:
      return assertNever(action);
  }
}

/**
 * Exhaustiveness check. If someone adds a new action type and forgets a
 * `case`, `action` here is no longer `never`, and `tsc` reports an error.
 */
export function assertNever(value: never): never {
  throw new Error(`Unhandled action: ${JSON.stringify(value)}`);
}
