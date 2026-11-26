import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { CategoryBadge } from '@/components/transactions/CategoryBadge';
import { AppText, Banner, Button, Card, EmptyState, Screen, TextField } from '@/components/ui';
import { CATEGORIES, isExpenseCategoryId, type ExpenseCategoryId } from '@/constants/categories';
import { useBudgets } from '@/hooks/useBudgets';
import { useConfirmDiscard } from '@/hooks/useConfirmDiscard';
import { spacing } from '@/theme';
import { formatMonthLabel } from '@/utils/date';
import { centsToInputString, formatCents } from '@/utils/money';

/** Route: /budget/:categoryId. Set, change or remove one category's monthly budget. */
export default function BudgetScreen() {
  const { categoryId } = useLocalSearchParams<{ categoryId: string }>();

  // URL params are just strings. Validate before trusting it as a category.
  if (!isExpenseCategoryId(categoryId)) {
    return (
      <Screen>
        <EmptyState
          icon="help-circle-outline"
          title="Category not found"
          message="This budget link isn't valid."
          action={{ label: 'Go back', onPress: () => router.back() }}
        />
      </Screen>
    );
  }
  return <BudgetEditor categoryId={categoryId} />;
}

/**
 * Split into its own component so hooks are never called conditionally.
 * (The early return above happens before any hooks run in this child.)
 */
function BudgetEditor({ categoryId }: { categoryId: ExpenseCategoryId }) {
  const { getBudget, spentThisMonth, setBudget, removeBudget, overview } = useBudgets();
  const existing = getBudget(categoryId);
  const { label } = CATEGORIES[categoryId];
  const spent = spentThisMonth(categoryId);

  const [initialAmount] = useState(() => (existing ? centsToInputString(existing.monthlyLimitCents) : ''));
  const [amountText, setAmountText] = useState(initialAmount);
  // Prompts before leaving with an unsaved amount (Cancel, swipe-down, Android back).
  const { leave } = useConfirmDiscard(amountText !== initialAmount);
  const [error, setError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (busy) return;
    setBusy(true);
    setSaveError(null);
    const result = await setBudget(categoryId, amountText);
    setBusy(false);
    if (result.ok) leave(() => router.back());
    else if (result.error.kind === 'validation') setError(result.error.message);
    else setSaveError(result.error.message);
  }

  function confirmRemove() {
    Alert.alert(`Remove ${label} budget?`, 'Your transactions are not affected.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: async () => {
          setBusy(true);
          const result = await removeBudget(categoryId);
          setBusy(false);
          if (result.ok) leave(() => router.back());
          else setSaveError(result.error.message);
        },
      },
    ]);
  }

  return (
    <Screen>
      {/* Screens can set their own header options. The title becomes e.g. "Food budget". */}
      <Stack.Screen options={{ title: `${label} budget` }} />

      {saveError !== null && <Banner tone="error" message={saveError} onDismiss={() => setSaveError(null)} />}

      <Card style={styles.context}>
        <CategoryBadge categoryId={categoryId} size={44} />
        <View style={styles.contextText}>
          <AppText variant="heading">{label}</AppText>
          <AppText variant="caption" color="muted">
            {formatCents(spent)} spent in {formatMonthLabel(overview.month)}
          </AppText>
        </View>
      </Card>

      <TextField
        label="Monthly limit"
        value={amountText}
        onChangeText={(text) => {
          setAmountText(text);
          setError(null);
        }}
        placeholder="e.g. 400"
        keyboardType="decimal-pad"
        hint="Applies to every month until you change it."
        error={error}
        autoFocus={!existing}
      />

      <Button title={existing ? 'Save budget' : 'Set budget'} onPress={save} loading={busy} />
      {existing && (
        <Button
          title="Remove budget"
          variant="danger"
          icon="trash-outline"
          onPress={confirmRemove}
          disabled={busy}
          accessibilityHint="Asks for confirmation. Transactions are not affected."
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  context: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  contextText: { flex: 1, gap: spacing.xxs },
});
