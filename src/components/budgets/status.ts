import type { TextColor } from '@/components/ui/AppText';
import type { BudgetStatus } from '@/services/budgets';
import { colors } from '@/theme';

/**
 * Status -> visual mapping, shared by every budget component.
 * Color is never the ONLY signal: each status also has a text label, so
 * color-blind users and screen readers get the same information.
 */
export const STATUS_STYLE: Record<BudgetStatus, { bar: string; text: TextColor; label: string }> = {
  on_track: { bar: colors.income, text: 'income', label: 'On track' },
  warning: { bar: colors.warning, text: 'warning', label: 'Close to limit' },
  over: { bar: colors.expense, text: 'expense', label: 'Over budget' },
};
