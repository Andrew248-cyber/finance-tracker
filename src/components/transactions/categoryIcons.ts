import type { CategoryId } from '@/constants/categories';
import type { IconName } from '@/components/ui';

/**
 * Icons live here (UI layer), not in constants/categories.ts, so the
 * constants and services never depend on an icon library. Dependencies
 * point one way: UI -> logic, never logic -> UI.
 */
export const CATEGORY_ICONS: Record<CategoryId, IconName> = {
  food: 'fast-food-outline',
  transportation: 'bus-outline',
  entertainment: 'film-outline',
  shopping: 'bag-handle-outline',
  housing: 'home-outline',
  bills: 'receipt-outline',
  healthcare: 'medkit-outline',
  education: 'school-outline',
  other_expense: 'ellipsis-horizontal-circle-outline',
  salary: 'briefcase-outline',
  freelance: 'laptop-outline',
  gifts: 'gift-outline',
  refunds: 'return-down-back-outline',
  other_income: 'ellipsis-horizontal-circle-outline',
};
