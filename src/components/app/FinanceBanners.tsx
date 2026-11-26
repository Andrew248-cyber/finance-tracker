import { Banner } from '@/components/ui';
import { useFinance } from '@/hooks/useFinance';

/** Non-blocking warnings shown at the top of tab screens. Renders nothing when all is well. */
export function FinanceBanners() {
  const { state, dismissSaveError, dismissDroppedWarning } = useFinance();
  if (state.status !== 'ready') return null;

  const { saveError, droppedRecords } = state;

  return (
    <>
      {saveError !== null && <Banner tone="error" message={saveError} onDismiss={dismissSaveError} />}
      {droppedRecords > 0 && (
        <Banner
          tone="warning"
          message={`${droppedRecords} saved ${droppedRecords === 1 ? 'record was' : 'records were'} unreadable and skipped. A backup was kept.`}
          onDismiss={dismissDroppedWarning}
        />
      )}
    </>
  );
}
