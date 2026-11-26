import { Pressable, StyleSheet, View } from 'react-native';

import { TransactionRow } from '@/components/transactions/TransactionRow';
import { AppText, Card } from '@/components/ui';
import { colors, spacing } from '@/theme';
import type { Transaction } from '@/types/finance';

interface RecentTransactionsCardProps {
  transactions: Transaction[];
  onPressTransaction: (id: string) => void;
  onSeeAll: () => void;
}

export function RecentTransactionsCard({ transactions, onPressTransaction, onSeeAll }: RecentTransactionsCardProps) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <AppText variant="heading" accessibilityRole="header">
          Recent transactions
        </AppText>
        <Pressable onPress={onSeeAll} accessibilityRole="link" accessibilityLabel="See all transactions" hitSlop={12}>
          {({ pressed }) => (
            <AppText variant="label" color="link" style={pressed && styles.pressed}>
              See all
            </AppText>
          )}
        </Pressable>
      </View>

      {/* `flush` = no padding, so rows run edge to edge; overflow hidden clips them to rounded corners. */}
      <Card flush style={styles.card}>
        {transactions.map((t, i) => (
          <View key={t.id}>
            {i > 0 && <View style={styles.separator} />}
            <TransactionRow transaction={t} onPress={onPressTransaction} showDate />
          </View>
        ))}
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: spacing.xs },
  card: { overflow: 'hidden' },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 72 },
  pressed: { opacity: 0.5 },
});
