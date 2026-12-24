import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { listReminders } from '@/src/api/reminders';
import type { ReminderDelivery, Vehicle } from '@/src/api/types';
import { ListGroup } from '@/src/components/ui/List';
import { ListRow } from '@/src/components/ui/ListRow';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';
import { useResource } from '@/src/hooks/useResource';
import { formatDate } from '@/src/utils/format';
import { reminderTiming } from '@/src/utils/reminders';

const MAX_PAGES = 8;

/** The API can’t filter reminders by vehicle, so read the pages and pick this vehicle’s. */
async function remindersFor(vehicleId: number): Promise<{ items: ReminderDelivery[]; complete: boolean }> {
  const first = await listReminders();
  const pages = Math.min(first.last_page, MAX_PAGES);
  const rest = await Promise.all(Array.from({ length: pages - 1 }, (_, i) => listReminders({ page: i + 2 })));
  return {
    items: [first, ...rest].flatMap((p) => p.data).filter((r) => r.vehicle_id === vehicleId),
    complete: first.last_page <= MAX_PAGES,
  };
}

function EmailWarning({ vehicle }: { vehicle: Vehicle }) {
  const c = vehicle.client;
  if (!c) return null;
  if (!c.email) return <Notice tone="warning" title="The owner has no email address">Service reminders can’t be sent until one is added.</Notice>;
  if (c.service_email_preference === 'disabled') return <Notice tone="info" title="The owner has opted out of service emails" />;
  return null;
}

export default function VehicleRemindersTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const { data, error, retry, refresh } = useResource(() => remindersFor(vehicleId), [vehicleId], 'Reminders didn’t load.');

  return (
    <VehicleFrame tab="reminders" onRefresh={refresh}>
      {(vehicle) => (
        <>
          <EmailWarning vehicle={vehicle} />
          {data ? (
            data.items.length ? (
              <ListGroup>
                {data.items.map((r) => (
                  <ListRow
                    key={r.id}
                    title={`Service due ${formatDate(r.due_on)}`}
                    subtitle={reminderTiming(r)}
                    below={<StatusBadge kind="reminder" status={r.status} />}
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
