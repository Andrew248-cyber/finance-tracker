import { router } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';

import { FinanceBanners } from '@/components/app/FinanceBanners';
import { TransactionRow } from '@/components/transactions/TransactionRow';
import { AppText, EmptyState, netAmountColor, SearchField, SegmentedControl } from '@/components/ui';
import { useTransactions } from '@/hooks/useTransactions';
import { filterTransactions, groupByDay, type TypeFilter } from '@/services/transactions';
import { colors, radii, spacing } from '@/theme';
import { todayIso } from '@/utils/date';
import { formatCents } from '@/utils/money';

const FILTER_OPTIONS = [
  { value: 'all', label: 'All' },
  { value: 'expense', label: 'Expenses' },
  { value: 'income', label: 'Income' },
] as const;

const openNew = () => router.push('/transaction/new');

/** Defined outside the component so it isn't recreated on every render. */
function Separator() {
  // Outer view keeps the card's white background; the inset line starts after the icon.
  return (
    <View style={styles.separatorTrack}>
      <View style={styles.separator} />
    </View>
  );
}

/** Transaction history: search, type filter, grouped by day. */
export default function TransactionsScreen() {
  const { transactions } = useTransactions();
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [query, setQuery] = useState('');
  const today = todayIso();

  // Derived data: computed from state, never stored in state. useMemo caches
  // it until an input changes. Typing in search re-filters; scrolling doesn't.
  const sections = useMemo(
    () => groupByDay(filterTransactions(transactions, { type: typeFilter, query }), today),
    [transactions, typeFilter, query, today],
  );

  const openTransaction = useCallback((id: string) => router.push(`/transaction/${id}`), []);
  const hasAny = transactions.length > 0;

  return (
    // SectionList virtualizes: only rows near the screen are rendered, so
    // thousands of transactions stay smooth. Don't nest it in a ScrollView.
    <SectionList
      style={styles.root}
      contentContainerStyle={styles.content}
      sections={sections}
      keyExtractor={(t) => t.id}
      stickySectionHeadersEnabled={false}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      ListHeaderComponent={
        <View style={styles.header}>
          <FinanceBanners />
          {hasAny && (
            <>
              <SearchField value={query} onChangeText={setQuery} placeholder="Search transactions" />
              <SegmentedControl
                options={FILTER_OPTIONS}
                value={typeFilter}
                onChange={setTypeFilter}
                accessibilityLabel="Filter by type"
              />
            </>
          )}
        </View>
      }
      renderSectionHeader={({ section }) => (
        <View style={styles.sectionHeader} accessibilityRole="header">
          <AppText variant="label" color="secondary">
            {section.title}
          </AppText>
          <AppText variant="caption" color={netAmountColor(section.netCents)}>
            {formatCents(section.netCents, { showPlus: true })}
          </AppText>
        </View>
      )}
      renderItem={({ item, index, section }) => (
        // Round the corners of the first/last row so each day looks like one card.
        <View
          style={[
            styles.rowWrap,
            index === 0 && styles.rowFirst,
            index === section.data.length - 1 && styles.rowLast,
          ]}
        >
          <TransactionRow transaction={item} onPress={openTransaction} />
        </View>
      )}
      ItemSeparatorComponent={Separator}
      ListEmptyComponent={
        hasAny ? (
          <EmptyState icon="search-outline" title="No matches" message="Try a different search or filter." />
        ) : (
          <EmptyState
            icon="receipt-outline"
            title="No transactions yet"
            message="Add your first income or expense to start tracking."
            action={{ label: 'Add transaction', onPress: openNew }}
          />
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: {
    padding: spacing.md,
    paddingBottom: spacing.xl,
    width: '100%',
    maxWidth: 640,
    alignSelf: 'center',
    flexGrow: 1,
  },
  header: { gap: spacing.md, marginBottom: spacing.xs },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xs,
  },
  rowWrap: { overflow: 'hidden', backgroundColor: colors.surface },
  rowFirst: { borderTopLeftRadius: radii.lg, borderTopRightRadius: radii.lg },
  rowLast: { borderBottomLeftRadius: radii.lg, borderBottomRightRadius: radii.lg },
  separatorTrack: { backgroundColor: colors.surface },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border, marginLeft: 72 },
});
