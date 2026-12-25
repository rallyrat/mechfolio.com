import { useLocalSearchParams } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { dismissReminder, listReminders, sendReminder } from '@/src/api/reminders';
import type { ReminderDelivery, Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { ListGroup } from '@/src/components/ui/List';
import { ListRow } from '@/src/components/ui/ListRow';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useToast } from '@/src/components/ui/Toast';
import { EmailsOffNotice } from '@/src/features/records/EmailsOffNotice';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';
import { useResource } from '@/src/hooks/useResource';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';
import { needsAction, reminderTiming } from '@/src/utils/reminders';

const MAX_PAGES = 8;

type VehicleReminders = { items: ReminderDelivery[]; complete: boolean; sending: boolean };

/** The API can’t filter reminders by vehicle, so read the pages and pick this vehicle’s. */
async function remindersFor(vehicleId: number): Promise<VehicleReminders> {
  const first = await listReminders();
  const pages = Math.min(first.last_page, MAX_PAGES);
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => listReminders({ page: i + 2 })));
  return {
    items: [first, ...rest].flatMap((p) => p.data).filter((r) => r.vehicle_id === vehicleId),
    complete: first.last_page <= MAX_PAGES,
    sending: first.sending_enabled,
  };
}

function EmailWarning({ vehicle, sending }: { vehicle: Vehicle; sending: boolean }) {
  const c = vehicle.client;
  if (!c) return null;
  if (!c.email) return <Notice tone="warning" title="The owner has no email address">Service reminders can’t be sent until one is added.</Notice>;
  if (c.service_email_preference === 'disabled') return <Notice tone="info" title="The owner has opted out of service emails" />;
  return sending ? null : <EmailsOffNotice />;
}

export default function VehicleRemindersTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const toast = useToast();
  const { data, error, retry, reload, refresh } = useResource(() => remindersFor(vehicleId), [vehicleId], 'Reminders didn’t load.');
  const [busy, setBusy] = useState<'send' | 'dismiss' | null>(null);
  const [dismissing, setDismissing] = useState<ReminderDelivery | null>(null);

  const act = async (kind: 'send' | 'dismiss', r: ReminderDelivery) => {
    setBusy(kind);
    try {
      await (kind === 'send' ? sendReminder(r.id) : dismissReminder(r.id));
      toast.success(kind === 'send' ? 'Email sent.' : 'Reminder dismissed.');
    } catch (e) {
      toast.error(errorMessage(e, kind === 'send' ? 'The email wasn’t sent.' : 'The reminder wasn’t dismissed.'));
    }
    // Also after a failure: the reminder may have changed since it was shown.
    await reload();
    setDismissing(null);
    setBusy(null);
  };

  const actions = (r: ReminderDelivery) => (
    <View style={styles.actions}>
      {r.sending_enabled ? (
        <Button
          label={r.next_attempt_at ? 'Try now' : 'Send now'}
          variant="secondary"
          loading={busy === 'send'}
          disabled={busy !== null && busy !== 'send'}
          onPress={() => act('send', r)}
        />
      ) : null}
      <Button label="Dismiss" variant="secondary" disabled={busy !== null} onPress={() => setDismissing(r)} />
    </View>
  );

  return (
    <VehicleFrame
      tab="reminders"
      onRefresh={refresh}
      overlay={
        <ConfirmDialog
          visible={dismissing !== null}
          title="Dismiss this reminder?"
          message="Do this when you’ve spoken to the client. It moves to History and no email is sent for this service."
          confirmLabel="Dismiss"
          loading={busy === 'dismiss'}
          onCancel={() => setDismissing(null)}
          onConfirm={() => dismissing && act('dismiss', dismissing)}
        />
      }
    >
      {(vehicle) => (
        <>
          <EmailWarning vehicle={vehicle} sending={data?.sending ?? true} />
          {data ? (
            data.items.length ? (
              <ListGroup>
                {data.items.map((r) => (
                  <ListRow
                    key={r.id}
                    title={`Service due ${formatDate(r.due_on)}`}
                    subtitle={reminderTiming(r)}
                    below={
                      <View style={styles.state}>
                        <StatusBadge kind="reminder" reminder={r} />
                        {needsAction(r) ? actions(r) : null}
                      </View>
                    }
                  />
                ))}
              </ListGroup>
            ) : (
              <EmptyState
                title={data.complete ? 'No reminders for this vehicle' : 'No recent reminders for this vehicle'}
                message="Completing a service job schedules the next one."
              />
            )
          ) : error ? (
            <ErrorState message={error} onRetry={retry} />
          ) : (
            <ListSkeleton rows={3} plate={false} />
          )}
        </>
      )}
    </VehicleFrame>
  );
}

const styles = StyleSheet.create({
  state: { flex: 1, gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
