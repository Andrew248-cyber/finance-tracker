import { router } from 'expo-router';
import { useState } from 'react';

import { TransactionForm } from '@/components/transactions/TransactionForm';
import { useTransactions } from '@/hooks/useTransactions';
import { todayIso } from '@/utils/date';
import { emptyTransactionForm } from '@/validation/transaction';

/** Route: /transaction/new (presented as a modal, see app/_layout.tsx). */
export default function NewTransactionScreen() {
  const { add } = useTransactions();
  // Lazy initial state: the function runs once on mount, not on every render.
  const [initialValues] = useState(() => emptyTransactionForm(todayIso()));

  return (
    <TransactionForm
      initialValues={initialValues}
      submitLabel="Add transaction"
      onSubmit={add}
      onSaved={() => router.back()}
    />
  );
}
