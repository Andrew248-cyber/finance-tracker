import { StyleSheet, View } from 'react-native';

import { AppText, Icon } from '@/components/ui';
import type { Totals } from '@/services/summary';
import { colors, radii, spacing } from '@/theme';
import { formatCents } from '@/utils/money';

/** The hero card: total balance plus all-time income and expenses. */
export function BalanceCard({ totals }: { totals: Totals }) {
  return (
    <View
      style={styles.card}
      // Group into one accessible element with a sentence, rather than 6 fragments.
      accessible
      accessibilityLabel={`Total balance ${formatCents(totals.netCents)}. Income ${formatCents(totals.incomeCents)}. Expenses ${formatCents(totals.expenseCents)}.`}
    >
      <AppText variant="label" color="onPrimary" style={styles.muted}>
        Total balance
      </AppText>
      <AppText variant="display" color="onPrimary" adjustsFontSizeToFit numberOfLines={1}>
        {formatCents(totals.netCents)}
      </AppText>

      <View style={styles.row}>
        <Stat icon="arrow-down-circle" label="Income" value={formatCents(totals.incomeCents)} />
        <View style={styles.divider} />
        <Stat icon="arrow-up-circle" label="Expenses" value={formatCents(totals.expenseCents)} />
      </View>
    </View>
  );
}

function Stat({ icon, label, value }: { icon: 'arrow-down-circle' | 'arrow-up-circle'; label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <View style={styles.statLabel}>
        <Icon name={icon} size={16} color={colors.textOnPrimary} />
        <AppText variant="caption" color="onPrimary" style={styles.muted}>
          {label}
        </AppText>
      </View>
      <AppText variant="amount" color="onPrimary" numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.primary,
    borderRadius: radii.lg,
    padding: spacing.lg,
    gap: spacing.xs,
    boxShadow: '0px 6px 16px rgba(37, 99, 235, 0.25)',
  },
  muted: { opacity: 0.85 },
  row: {
    flexDirection: 'row',
    marginTop: spacing.md,
    paddingTop: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: 'rgba(255, 255, 255, 0.35)',
  },
  divider: { width: StyleSheet.hairlineWidth, backgroundColor: 'rgba(255, 255, 255, 0.35)', marginHorizontal: spacing.md },
  stat: { flex: 1, gap: spacing.xxs },
  statLabel: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
