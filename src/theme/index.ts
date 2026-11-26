import type { TextStyle } from 'react-native';

/**
 * Design tokens. Components read from here instead of hard-coding values, so
 * the whole app stays visually consistent and can be restyled in one place.
 */

export const colors = {
  background: '#F5F7FA',
  surface: '#FFFFFF',
  surfaceMuted: '#EEF1F5',
  border: '#E2E8F0',

  textPrimary: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#5B6B80', // darkened in Phase 7: was 4.2:1 on grey, now >= 4.8:1 (WCAG AA)
  textOnPrimary: '#FFFFFF',

  primary: '#2563EB',
  primaryPressed: '#1D4ED8',

  income: '#15803D',
  expense: '#B91C1C', // darkened in Phase 7: was 3.95:1 on expenseSoft, now 5.3:1
  warning: '#B45309',

  incomeSoft: '#DCFCE7',
  expenseSoft: '#FEE2E2',
  expenseSoftPressed: '#FECACA',
  warningSoft: '#FEF3C7',
} as const;

/** 4-point spacing scale. Use `spacing.md`, never a bare `16`. */
export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radii = {
  sm: 6,
  md: 12,
  lg: 16,
  pill: 999,
} as const;

/**
 * Typography roles rather than raw sizes. `fontVariant: ['tabular-nums']`
 * makes digits equal width so amounts line up in lists.
 */
export const typography = {
  display: { fontSize: 32, lineHeight: 40, fontWeight: '700' },
  title: { fontSize: 22, lineHeight: 28, fontWeight: '700' },
  heading: { fontSize: 17, lineHeight: 24, fontWeight: '600' },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' },
  amount: { fontSize: 15, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  // `satisfies` checks every entry is a valid RN TextStyle while keeping the
  // exact keys/literal values for autocomplete. A typo like fontWeight: 'bolder'
  // becomes a compile error here instead of a silent no-op on device.
} satisfies Record<string, TextStyle>;
