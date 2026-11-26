/**
 * Category IDs are declared once, `as const`, and every type is derived from
 * these arrays. Adding a category here automatically updates the types, so the
 * compiler points at every place that needs to handle it.
 */
export const EXPENSE_CATEGORY_IDS = [
  'food',
  'transportation',
  'entertainment',
  'shopping',
  'housing',
  'bills',
  'healthcare',
  'education',
  'other_expense',
] as const;

export const INCOME_CATEGORY_IDS = [
  'salary',
  'freelance',
  'gifts',
  'refunds',
  'other_income',
] as const;

export type ExpenseCategoryId = (typeof EXPENSE_CATEGORY_IDS)[number];
export type IncomeCategoryId = (typeof INCOME_CATEGORY_IDS)[number];
export type CategoryId = ExpenseCategoryId | IncomeCategoryId;

export interface CategoryInfo {
  label: string;
  /** Used for chart bars, legend dots and icon backgrounds. */
  color: string;
}

// `Record<CategoryId, ...>` means: if you add an ID above and forget it here,
// `tsc` fails. Completeness is checked at compile time.
export const CATEGORIES: Record<CategoryId, CategoryInfo> = {
  food: { label: 'Food', color: '#F97316' },
  transportation: { label: 'Transportation', color: '#0EA5E9' },
  entertainment: { label: 'Entertainment', color: '#A855F7' },
  shopping: { label: 'Shopping', color: '#EC4899' },
  housing: { label: 'Housing', color: '#6366F1' },
  bills: { label: 'Bills', color: '#EAB308' },
  healthcare: { label: 'Healthcare', color: '#EF4444' },
  education: { label: 'Education', color: '#14B8A6' },
  other_expense: { label: 'Other', color: '#64748B' },
  salary: { label: 'Salary', color: '#16A34A' },
  freelance: { label: 'Freelance', color: '#22C55E' },
  gifts: { label: 'Gifts', color: '#84CC16' },
  refunds: { label: 'Refunds', color: '#10B981' },
  other_income: { label: 'Other', color: '#64748B' },
};

// Type guards: turn an `unknown`/`string` into a narrowed type safely.
// Used when reading data back from storage, where nothing can be trusted.
export function isExpenseCategoryId(value: unknown): value is ExpenseCategoryId {
  return (EXPENSE_CATEGORY_IDS as readonly unknown[]).includes(value);
}

export function isIncomeCategoryId(value: unknown): value is IncomeCategoryId {
  return (INCOME_CATEGORY_IDS as readonly unknown[]).includes(value);
}
