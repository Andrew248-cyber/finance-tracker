import { usePreventRemove } from 'expo-router';
import { useCallback, useState } from 'react';
import { Alert } from 'react-native';

/**
 * Asks "Discard changes?" when the user tries to leave a screen with unsaved
 * edits: Cancel button, iOS swipe-down on a modal, or Android back.
 *
 * Built on `usePreventRemove`, which blocks the navigation and calls us with
 * `repeat()` to retry it if the user chooses Discard.
 *
 * `released` mirrors the hook's internal state. When we deliberately let the
 * user go (Discard, or after Save/Delete), we flip it in the SAME handler, so
 * the `preventRemove` flag we pass never says "protect" while the hook has
 * already stopped protecting. (The library warns if those drift apart.)
 */
export function useConfirmDiscard(hasUnsavedChanges: boolean) {
  const [released, setReleased] = useState(false);

  const disablePrevention = usePreventRemove(hasUnsavedChanges && !released, ({ repeat }) => {
    Alert.alert('Discard changes?', 'Your changes haven’t been saved.', [
      { text: 'Keep editing', style: 'cancel' },
      {
        text: 'Discard',
        style: 'destructive',
        onPress: () => {
          setReleased(true);
          repeat(); // re-runs the navigation that was blocked
        },
      },
    ]);
  });

  /** Navigate away WITHOUT asking (after a successful save or delete). */
  const leave = useCallback(
    (navigate: () => void) => {
      setReleased(true);
      disablePrevention();
      navigate();
    },
    [disablePrevention],
  );

  return { leave };
}
