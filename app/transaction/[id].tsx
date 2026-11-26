import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert } from 'react-native';

import { TransactionForm } from '@/components/transactions/TransactionForm';
import { Button, EmptyState, Screen } from '@/components/ui';
import { useTransactions } from '@/hooks/useTransactions';
import { transactionToForm, type TransactionFormValues } from '@/validation/transaction';

/**
 * Route: /transaction/:id. The [id] in the file name is a DYNAMIC SEGMENT,
 * so /transaction/abc123 renders this screen with id = "abc123".
 */
export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { getById, update, remove } = useTransactions();
  const transaction = getById(id);

  // Snapshot the form values once. Later state changes shouldn't reset what the user is typing.
  const [initialValues] = useState(() => (transaction ? transactionToForm(transaction) : null));
  const [deleting, setDeleting] = useState(false);

  if (!transaction || !initialValues) {
    // Just deleted: render nothing for the instant before the modal closes.
    if (deleting) return null;
    return (
      <Screen>
        <EmptyState
          icon="help-circle-outline"
          title="Transaction not found"
          message="It may have been deleted."
          action={{ label: 'Go back', onPress: () => router.back() }}
        />
      </Screen>
    );
  }

  /** `leave` comes from the form, so closing after a delete skips the "Discard changes?" prompt. */
  function confirmDelete(leave: (navigate: () => void) => void) {
    // Native confirmation dialog. Destructive actions should always ask first.
    Alert.alert('Delete transaction?', `"${transaction?.description}" will be permanently removed.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setDeleting(true);
          const result = await remove(id);
          if (result.ok) {
            leave(() => router.back());
          } else {
            setDeleting(false);
            Alert.alert("Couldn't delete", result.error.kind === 'storage' ? result.error.message : 'Please try again.');
          }
        },
      },
    ]);
  }

  return (
    <TransactionForm
      initialValues={initialValues}
      submitLabel="Save changes"
      onSubmit={(values: TransactionFormValues) => update(id, values)}
      onSaved={() => router.back()}
      footer={(leave) => (
        <Button
          title="Delete transaction"
          variant="danger"
          icon="trash-outline"
          onPress={() => confirmDelete(leave)}
          loading={deleting}
          accessibilityHint="Asks for confirmation before deleting"
        />
      )}
    />
  );
}
