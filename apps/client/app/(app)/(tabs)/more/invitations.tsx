import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createInvitation, listInvitations, resendInvitation, revokeInvitation } from '@/src/api/admin';
import type { Invitation } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { EnvelopeSimpleIcon, PaperPlaneTiltIcon } from '@/src/components/ui/icons';
import { ListGroup, Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge, type StatusTone } from '@/src/components/ui/StatusBadge';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { isEmail, useForm } from '@/src/hooks/useForm';
import { useResource } from '@/src/hooks/useResource';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';

function stateOf(i: Invitation): { label: string; tone: StatusTone; detail: string; open: boolean } {
  if (i.accepted_at) return { label: 'Accepted', tone: 'success', detail: `Joined ${formatDate(i.accepted_at)}`, open: false };
  if (i.revoked_at) return { label: 'Withdrawn', tone: 'muted', detail: `Withdrawn ${formatDate(i.revoked_at)}`, open: false };
  if (!i.sent_at) return { label: 'Not sent', tone: 'error', detail: 'The email didn’t go out. Check the address, then send it again.', open: true };
  if (new Date(i.expires_at) < new Date()) return { label: 'Expired', tone: 'warning', detail: `Expired ${formatDate(i.expires_at)}`, open: true };
  return { label: 'Waiting', tone: 'info', detail: `Expires ${formatDate(i.expires_at)}`, open: true };
}

export default function InvitationsScreen() {
  const toast = useToast();
  const { data: items, error: loadError, retry, reload, refresh, refreshing } = useResource(listInvitations, [], 'Invitations didn’t load.');
  const form = useForm({ name: '', email: '' });
  const { values, set, reset, errors, error, setError, check, fail } = form;
  const [busy, setBusy] = useState<number | 'new' | null>(null);
  const [revoking, setRevoking] = useState<Invitation | null>(null);

  const invite = async () => {
    const ok = check({
      name: values.name.trim() ? undefined : 'Enter their name.',
      email: isEmail(values.email) ? undefined : 'Enter a complete email.',
    });
    setError(null);
    if (!ok || busy) return;
    setBusy('new');
    try {
      const email = values.email.trim();
      report(await createInvitation({ email, name: values.name.trim() }), `Invitation sent to ${email}.`);
      reset({ name: '', email: '' });
      await reload();
    } catch (e) {
      fail(e, 'The invitation wasn’t sent.');
    } finally {
      setBusy(null);
    }
  };

  /** The invitation is saved either way, but its email can fail. */
  const report = (saved: Invitation | void, done: string) => {
    if (saved && !saved.sent_at) toast.error(`The invitation is saved, but the email to ${saved.email} didn’t go out. Send it again in a few minutes.`);
    else toast.success(done);
  };

  const act = async (i: Invitation, run: (id: number) => Promise<Invitation | void>, done: string, failed: string) => {
    setBusy(i.id);
    try {
      report(await run(i.id), done);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, failed));
    } finally {
      setBusy(null);
      setRevoking(null);
    }
  };

  return (
    <Screen
      width="form"
      refreshing={refreshing}
      onRefresh={refresh}
      overlay={
        <ConfirmDialog
          visible={!!revoking}
          title="Withdraw this invitation?"
          message={`The link sent to ${revoking?.email ?? ''} stops working.`}
          confirmLabel="Withdraw"
          destructive
          loading={busy !== null}
          onCancel={() => setRevoking(null)}
          onConfirm={() => revoking && act(revoking, revokeInvitation, 'Invitation withdrawn.', 'The invitation wasn’t withdrawn.')}
        />
      }
    >
      <ScreenHeader title="Invitations" trail={[{ label: 'More', href: '/more' }]} />
      <Section title="Invite someone">
        <Panel>
          {error ? <Notice tone="error">{error}</Notice> : null}
          <TextField label="Name" required value={values.name} onChangeText={set('name')} autoCapitalize="words" autoComplete="off" error={errors.name} />
          <TextField
            label="Email"
            required
            value={values.email}
            onChangeText={set('email')}
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            onSubmitEditing={invite}
            error={errors.email}
            hint="They get a link to choose their own password."
          />
          <Button label="Send invitation" icon={PaperPlaneTiltIcon} onPress={invite} loading={busy === 'new'} style={styles.start} />
        </Panel>
      </Section>
      <Section title="Sent">
        {items ? (
          items.length ? (
            <ListGroup>
              {items.map((i) => {
                const s = stateOf(i);
                return (
                  <View key={i.id} style={styles.item}>
                    <View style={styles.head}>
                      <View style={styles.fill}>
                        <Txt variant="label" style={styles.name}>
                          {i.name}
                        </Txt>
                        <Txt variant="secondary" tone="muted">
                          {i.email}
                        </Txt>
                        <Txt variant="secondary" tone="muted">
                          {s.detail}
                        </Txt>
                      </View>
                      <StatusBadge kind="custom" tone={s.tone} label={s.label} />
                    </View>
                    {s.open ? (
                      <View style={styles.actions}>
                        <Button
                          label="Send again"
                          accessibilityLabel={`Send again to ${i.name}`}
                          variant="secondary"
                          loading={busy === i.id && !revoking}
                          onPress={() => act(i, resendInvitation, `New link sent to ${i.email}.`, 'The invitation wasn’t sent.')}
                        />
                        <Button label="Withdraw" accessibilityLabel={`Withdraw invitation for ${i.name}`} variant="ghost" onPress={() => setRevoking(i)} />
                      </View>
                    ) : null}
                  </View>
                );
              })}
            </ListGroup>
          ) : (
            <EmptyState icon={EnvelopeSimpleIcon} title="No invitations yet" message="People you invite are listed here until they join." />
          )
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={retry} />
        ) : (
          <ListSkeleton rows={2} plate={false} />
        )}
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: 'flex-start' },
  item: { paddingHorizontal: spacing.lg, paddingVertical: spacing.md, gap: spacing.md },
  head: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  fill: { flex: 1, minWidth: 0 },
  name: { fontSize: 16, lineHeight: 22 },
  actions: { flexDirection: 'row', gap: spacing.sm },
});
