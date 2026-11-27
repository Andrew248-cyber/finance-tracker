import { useState, type ReactNode } from 'react';
import { Alert, StyleSheet, View } from 'react-native';

import { AppText, Banner, Button, Card, Icon, Screen } from '@/components/ui';
import { useAuth } from '@/hooks/useAuth';
import { useBackup, type PreparedRestore } from '@/hooks/useBackup';
import type { BackupSummary } from '@/services/backup';
import type { Result } from '@/types/result';
import { colors, spacing } from '@/theme';
import { formatDisplayDate } from '@/utils/date';

type Busy = null | 'backup' | 'csv' | 'restore';
type Notice = { tone: 'success' | 'error'; message: string } | null;

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function describe(summary: BackupSummary): string {
  const counts = `${plural(summary.transactionCount, 'transaction')} and ${plural(summary.budgetCount, 'budget')}`;
  if (!summary.dateRange) return counts;
  return `${counts} (${formatDisplayDate(summary.dateRange.from)} – ${formatDisplayDate(summary.dateRange.to)})`;
}

/** Route: /settings (modal). Export a backup or CSV, or restore from a backup file. */
export default function SettingsScreen() {
  const { current, exportBackup, exportCsv, prepareRestore, restore } = useBackup();
  const { state: auth, signOut } = useAuth();
  const email = auth.status === 'signedIn' ? auth.user.email : '';
  const [busy, setBusy] = useState<Busy>(null);
  const [notice, setNotice] = useState<Notice>(null);
  const hasData = current.transactionCount + current.budgetCount > 0;

  async function run(kind: Exclude<Busy, null>, action: () => Promise<Result<void, string>>) {
    setBusy(kind);
    setNotice(null);
    const result = await action();
    setBusy(null);
    if (!result.ok) setNotice({ tone: 'error', message: result.error });
  }

  async function startRestore() {
    setBusy('restore');
    setNotice(null);
    const prepared = await prepareRestore();
    setBusy(null);

    if (!prepared.ok) return setNotice({ tone: 'error', message: prepared.error });
    if (prepared.data === null) return; // user cancelled the picker
    confirmRestore(prepared.data);
  }

  function confirmRestore(prepared: PreparedRestore) {
    const skipped =
      prepared.droppedRecords > 0 ? `\n\n${plural(prepared.droppedRecords, 'invalid record')} will be skipped.` : '';
    Alert.alert(
      'Replace your data?',
      `This backup has ${describe(prepared.summary)}.\n\nYour current ${plural(current.transactionCount, 'transaction')} and ${plural(current.budgetCount, 'budget')} will be replaced. This can't be undone.${skipped}`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Replace',
          style: 'destructive',
          onPress: async () => {
            setBusy('restore');
            const result = await restore(prepared);
            setBusy(null);
            setNotice(
              result.ok
                ? { tone: 'success', message: `Restored ${describe(prepared.summary)}.` }
                : { tone: 'error', message: result.error },
            );
          },
        },
      ],
    );
  }

  function confirmSignOut() {
    Alert.alert('Sign out?', 'You can sign back in any time with your email and password.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          // On success the root layout's guard switches to the sign-in screen.
          const result = await signOut();
          if (!result.ok && result.error.kind === 'auth') setNotice({ tone: 'error', message: result.error.message });
        },
      },
    ]);
  }

  return (
    <Screen>
      {notice && <Banner tone={notice.tone} message={notice.message} onDismiss={() => setNotice(null)} />}

      <Card style={styles.card}>
        <View style={styles.row}>
          <Icon name="person-circle-outline" size={22} color={colors.primary} />
          <AppText variant="heading">Account</AppText>
        </View>
        <AppText color="secondary" numberOfLines={1}>
          {email}
        </AppText>
        <Button title="Sign out" variant="secondary" icon="log-out-outline" onPress={confirmSignOut} disabled={busy !== null} />
      </Card>

      <Card style={styles.card}>
        <View style={styles.row}>
          <Icon name="phone-portrait-outline" size={22} color={colors.primary} />
          <AppText variant="heading">Stored on this device</AppText>
        </View>
        <AppText color="secondary">{describe(current)}</AppText>
        <AppText variant="caption" color="muted">
          Your data isn’t synced anywhere. If you delete the app, it’s gone. Export a backup regularly and keep it
          somewhere safe (Files, iCloud Drive, email).
        </AppText>
      </Card>

      <Section title="Export">
        <Button
          title="Export backup"
          icon="cloud-upload-outline"
          onPress={() => run('backup', exportBackup)}
          loading={busy === 'backup'}
          disabled={!hasData || busy !== null}
          accessibilityHint="Creates a backup file and opens the share sheet to save it"
        />
        <AppText variant="caption" color="muted">
          A .json file with all transactions and budgets. Use it to restore later.
        </AppText>
        <Button
          title="Export transactions (CSV)"
          icon="document-text-outline"
          variant="secondary"
          onPress={() => run('csv', exportCsv)}
          loading={busy === 'csv'}
          disabled={current.transactionCount === 0 || busy !== null}
          accessibilityHint="Creates a spreadsheet file and opens the share sheet"
        />
        <AppText variant="caption" color="muted">
          Opens in Excel, Numbers or Google Sheets. For viewing only; it can’t be restored.
        </AppText>
      </Section>

      <Section title="Restore">
        <Button
          title="Restore from backup"
          icon="cloud-download-outline"
          variant="secondary"
          onPress={startRestore}
          loading={busy === 'restore'}
          disabled={busy !== null}
          accessibilityHint="Choose a backup file. You'll be asked to confirm before anything is replaced."
        />
        <AppText variant="caption" color="muted">
          Replaces everything in the app with the backup’s contents. You’ll see what’s in the file and confirm first.
        </AppText>
      </Section>
    </Screen>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={styles.section}>
      <AppText variant="label" color="secondary" accessibilityRole="header" style={styles.sectionTitle}>
        {title}
      </AppText>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { gap: spacing.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  section: { gap: spacing.sm },
  sectionTitle: { paddingHorizontal: spacing.xs, marginTop: spacing.sm },
});
