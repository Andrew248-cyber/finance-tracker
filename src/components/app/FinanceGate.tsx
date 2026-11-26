import { useState, type ReactNode } from 'react';

import { ErrorState, LoadingState } from '@/components/ui';
import { useFinance } from '@/hooks/useFinance';

/**
 * Renders children only once data is loaded. Every screen inside can assume
 * `status === 'ready'` (see useFinanceData), so loading and fatal-error
 * handling live in exactly one place.
 */
export function FinanceGate({ children }: { children: ReactNode }) {
  const { state, reload, resetAllData } = useFinance();
  const [confirmingReset, setConfirmingReset] = useState(false);

  if (state.status === 'loading') return <LoadingState message="Loading your finances…" />;

  if (state.status === 'ready') return <>{children}</>;

  // status === 'error'. TypeScript knows `state.error` exists here.
  const { error } = state;

  if (error.code === 'newer_version') {
    // Never offer "reset" here: that would destroy data a newer app version wrote.
    return (
      <ErrorState
        icon="arrow-up-circle-outline"
        title="Update required"
        message={error.message}
        primaryAction={{ label: 'Try again', onPress: () => void reload() }}
      />
    );
  }

  if (error.code === 'corrupt') {
    // Destructive actions get a confirmation step built into the screen.
    return confirmingReset ? (
      <ErrorState
        icon="trash-outline"
        title="Start fresh?"
        message="This removes your saved transactions and budgets from the app. A backup copy of the unreadable data stays on this device."
        primaryAction={{ label: 'Yes, start fresh', onPress: () => void resetAllData() }}
        secondaryAction={{ label: 'Cancel', onPress: () => setConfirmingReset(false) }}
      />
    ) : (
      <ErrorState
        icon="document-text-outline"
        title="Couldn't read your data"
        message={error.message}
        primaryAction={{ label: 'Try again', onPress: () => void reload() }}
        secondaryAction={{ label: 'Start fresh', onPress: () => setConfirmingReset(true) }}
      />
    );
  }

  // read_failed / write_failed: usually temporary, so retrying is the right move.
  return (
    <ErrorState
      title="Something went wrong"
      message={error.message}
      primaryAction={{ label: 'Try again', onPress: () => void reload() }}
    />
  );
}
