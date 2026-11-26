import { CATEGORIES } from '@/constants/categories';
import type { Cents, IsoDate, Transaction, TransactionType } from '@/types/finance';
import { formatRelativeDay } from '@/utils/date';
import type { TransactionDraft } from '@/validation/transaction';

/**
 * Pure business logic for transactions. No React, no storage, no clock:
 * everything they need is passed in, so every function is easy to test.
 */

export function createTransaction(draft: TransactionDraft, meta: { id: string; nowIso: string }): Transaction {
  return { ...draft, id: meta.id, createdAt: meta.nowIso, updatedAt: meta.nowIso };
}

/** Applies an edit. Keeps the original id and createdAt, bumps updatedAt. */
export function editTransaction(existing: Transaction, draft: TransactionDraft, nowIso: string): Transaction {
  return { ...draft, id: existing.id, createdAt: existing.createdAt, updatedAt: nowIso };
}

/** +amount for income, -amount for expenses. */
export function signedAmount(t: Transaction): Cents {
  return t.type === 'income' ? t.amountCents : -t.amountCents;
}

/**
 * Newest first: by date, then by creation time for same-day entries (so the
 * one you just added appears on top). Returns a NEW array. `.sort()` mutates
 * in place, which would corrupt React state, so we copy first.
 */
export function sortByNewest(transactions: readonly Transaction[]): Transaction[] {
  return [...transactions].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    if (a.createdAt !== b.createdAt) return a.createdAt < b.createdAt ? 1 : -1;
    return 0;
  });
}

export type TypeFilter = 'all' | TransactionType;

export interface TransactionFilter {
  type: TypeFilter;
  /** Case-insensitive match against description or category name. */
  query: string;
}

export function filterTransactions(transactions: readonly Transaction[], filter: TransactionFilter): Transaction[] {
  const query = filter.query.trim().toLowerCase();
  return transactions.filter((t) => {
    if (filter.type !== 'all' && t.type !== filter.type) return false;
    if (query === '') return true;
    return t.description.toLowerCase().includes(query) || CATEGORIES[t.categoryId].label.toLowerCase().includes(query);
  });
}

export interface DaySection {
  date: IsoDate;
  /** "Today", "Yesterday", or "Nov 26, 2026". */
  title: string;
  /** Income minus expenses for that day. */
  netCents: Cents;
  data: Transaction[];
}

/**
 * Groups an already-sorted list into one section per day, the shape
 * React Native's <SectionList> expects. Preserves input order.
 */
export function groupByDay(sorted: readonly Transaction[], today: IsoDate): DaySection[] {
  const sections: DaySection[] = [];
  for (const t of sorted) {
    let section = sections[sections.length - 1];
    if (section?.date !== t.date) {
      section = { date: t.date, title: formatRelativeDay(t.date, today), netCents: 0, data: [] };
      sections.push(section);
    }
    section.data.push(t);
    section.netCents += signedAmount(t);
  }
  return sections;
}
