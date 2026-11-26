import { useRef, useState, type ReactNode } from 'react';
import { StyleSheet, View, type TextInputInstance } from 'react-native';

import { AppText, Banner, Button, Chip, Screen, SegmentedControl, TextField } from '@/components/ui';
import { isExpenseCategoryId, isIncomeCategoryId, type CategoryId } from '@/constants/categories';
import { useConfirmDiscard } from '@/hooks/useConfirmDiscard';
import type { SaveTransactionError } from '@/hooks/useTransactions';
import { spacing } from '@/theme';
import type { TransactionType } from '@/types/finance';
import type { Result } from '@/types/result';
import { addDays, todayIso } from '@/utils/date';
import { hasChanges } from '@/utils/object';
import {
  MAX_DESCRIPTION_LENGTH,
  type TransactionField,
  type TransactionFieldErrors,
  type TransactionFormValues,
} from '@/validation/transaction';
import { CategoryPicker } from './CategoryPicker';

/** Which error each form value's validation message belongs to (`type` has none). */
const ERROR_FIELD: Partial<Record<keyof TransactionFormValues, TransactionField>> = {
  amountText: 'amount',
  description: 'description',
  categoryId: 'categoryId',
  date: 'date',
};

const TYPE_OPTIONS = [
  { value: 'expense', label: 'Expense' },
  { value: 'income', label: 'Income' },
] as const;

interface TransactionFormProps {
  initialValues: TransactionFormValues;
  submitLabel: string;
  /** Called with raw values. Validation happens in the hook so rules live in one place. */
  onSubmit: (values: TransactionFormValues) => Promise<Result<unknown, SaveTransactionError>>;
  /** Called after a successful save (typically navigates back). */
  onSaved: () => void;
  /**
   * Rendered under the submit button (e.g. Delete when editing). It's a
   * "render prop": a function that receives `leave`, so the footer can close
   * the screen without triggering the "Discard changes?" prompt.
   */
  footer?: (leave: (navigate: () => void) => void) => ReactNode;
}

/**
 * A "controlled" form: React state is the single source of truth for every
 * input, and each TextInput displays `values.x` and reports changes back.
 */
export function TransactionForm({ initialValues, submitLabel, onSubmit, onSaved, footer }: TransactionFormProps) {
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<TransactionFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const descriptionRef = useRef<TextInputInstance>(null);

  // Prompts before leaving with unsaved edits (Cancel, swipe-down, Android back).
  const { leave } = useConfirmDiscard(hasChanges(values, initialValues));

  // Computed once per mount, used for the quick-date chips.
  const [today] = useState(todayIso);
  const yesterday = addDays(today, -1);

  /** Update one field and clear its error, so red text disappears as the user fixes it. */
  function setField<K extends keyof TransactionFormValues>(key: K, value: TransactionFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    const errorKey = ERROR_FIELD[key];
    if (errorKey === undefined) return;
    setErrors((prev) => (prev[errorKey] === undefined ? prev : { ...prev, [errorKey]: undefined }));
  }

  function changeType(type: TransactionType) {
    setValues((prev) => {
      // Keep the category only if it's valid for the new type (Food isn't an income category).
      const keep = type === 'expense' ? isExpenseCategoryId(prev.categoryId) : isIncomeCategoryId(prev.categoryId);
      return { ...prev, type, categoryId: keep ? prev.categoryId : null };
    });
    setErrors((prev) => ({ ...prev, categoryId: undefined }));
  }

  async function handleSubmit() {
    if (submitting) return; // guard against double taps
    setSubmitting(true);
    setFormError(null);
    const result = await onSubmit(values);
    setSubmitting(false);

    if (result.ok) {
      leave(onSaved); // saved, so close without asking
      return;
    }
    switch (result.error.kind) {
      case 'validation':
        setErrors(result.error.fieldErrors);
        break;
      case 'not_found':
        setFormError('This transaction no longer exists. It may have been deleted.');
        break;
      case 'storage':
        setFormError(result.error.message);
        break;
    }
  }

  return (
    <Screen>
      {formError !== null && <Banner tone="error" message={formError} onDismiss={() => setFormError(null)} />}

      <SegmentedControl
        options={TYPE_OPTIONS}
        value={values.type}
        onChange={changeType}
        accessibilityLabel="Transaction type"
      />

      <TextField
        label="Amount"
        value={values.amountText}
        onChangeText={(text) => setField('amountText', text)}
        placeholder="0.00"
        keyboardType="decimal-pad"
        error={errors.amount}
        returnKeyType="next"
        onSubmitEditing={() => descriptionRef.current?.focus()}
      />

      <TextField
        ref={descriptionRef}
        label="Description"
        value={values.description}
        onChangeText={(text) => setField('description', text)}
        placeholder={values.type === 'expense' ? 'e.g. Groceries' : 'e.g. Paycheck'}
        maxLength={MAX_DESCRIPTION_LENGTH}
        autoCapitalize="sentences"
        error={errors.description}
        returnKeyType="done"
      />

      <CategoryPicker
        type={values.type}
        value={values.categoryId}
        onChange={(id: CategoryId) => setField('categoryId', id)}
        error={errors.categoryId}
      />

      <View style={styles.dateBlock}>
        <TextField
          label="Date"
          value={values.date}
          onChangeText={(text) => setField('date', text)}
          placeholder="YYYY-MM-DD"
          hint="Format: YYYY-MM-DD"
          keyboardType="numbers-and-punctuation"
          autoCorrect={false}
          maxLength={10}
          error={errors.date}
        />
        <View style={styles.quickDates}>
          <Chip label="Today" selected={values.date === today} onPress={() => setField('date', today)} />
          <Chip label="Yesterday" selected={values.date === yesterday} onPress={() => setField('date', yesterday)} />
        </View>
      </View>

      <Button title={submitLabel} onPress={handleSubmit} loading={submitting} style={styles.submit} />
      {footer?.(leave)}
      {Object.values(errors).some(Boolean) && (
        <AppText variant="caption" color="expense" align="center">
          Please fix the highlighted fields.
        </AppText>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  dateBlock: { gap: spacing.sm },
  quickDates: { flexDirection: 'row', gap: spacing.sm },
  submit: { marginTop: spacing.sm },
});
