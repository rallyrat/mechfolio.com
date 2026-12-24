import React from 'react';

import type { Client, ReminderDelivery, Vehicle, WorkJob } from '@/src/api/types';
import { ListRow } from '@/src/components/ui/ListRow';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { clientDisplayName, dueSoon, formatDate, formatDistance, jobTypeLabel, vehicleName } from '@/src/utils/format';
import { reminderTiming } from '@/src/utils/reminders';

const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ') || undefined;

type Nav = { href?: string; onPress?: () => void; selected?: boolean };

/** One badge at most, the most pressing: work under way, then a due service, then a draft. */
export function VehicleRow({ vehicle: v, owner = true, ...nav }: { vehicle: Vehicle; owner?: boolean } & Nav) {
  const due = v.next_service_status === 'overdue' || v.next_service_status === 'due_soon' ? v.next_service_status : null;
  const open = v.active_job ?? null;
  return (
    <ListRow
      {...nav}
      testID={`vehicle-${v.id}`}
      accessibilityLabel={`${v.plate_display}, ${vehicleName(v)}${v.client ? `, ${clientDisplayName(v.client)}` : ''}`}
      leading={<RegPlate value={v.plate_display} />}
      title={vehicleName(v)}
      subtitleLines={1}
      subtitle={join(owner && v.client && clientDisplayName(v.client), formatDistance(v.odometer_value, v.odometer_unit))}
      below={
        open ? (
          <StatusBadge kind="job" status={open.status} />
        ) : due ? (
          <StatusBadge kind="service" status={due} />
        ) : v.has_draft_job ? (
          <StatusBadge kind="custom" tone="muted" label="Draft job" />
        ) : undefined
      }
    />
  );
}

export function ClientRow({ client, ...nav }: { client: Client } & Nav) {
  return (
    <ListRow
      {...nav}
      testID={`client-${client.id}`}
      title={clientDisplayName(client)}
      subtitle={join(client.phone, client.email) ?? 'No contact details'}
    />
  );
}

/** `vehicle={false}` on pages that already name the vehicle. */
export function JobRow({ job, vehicle = true }: { job: WorkJob; vehicle?: boolean }) {
  const { isMobile } = useResponsive();
  const badge = <StatusBadge kind="job" status={job.status} />;
  const v = vehicle ? job.vehicle : undefined;
  return (
    <ListRow
      href={`/jobs/${job.id}`}
      testID={`job-${job.id}`}
      leading={v ? <RegPlate value={v.plate_display} /> : undefined}
      title={v ? vehicleName(v) : jobTypeLabel(job.type)}
      subtitle={
        v
          ? join(jobTypeLabel(job.type), formatDate(job.performed_on), !isMobile && job.client && clientDisplayName(job.client))
          : join(formatDate(job.performed_on), job.mileage != null && formatDistance(job.mileage, job.mileage_unit))
      }
      meta={isMobile && v ? undefined : badge}
      below={isMobile && v ? badge : undefined}
    />
  );
}

type ReminderProps = {
  reminder: ReminderDelivery;
  /** `service`: how soon the car is due. `email`: what is happening with the reminder. */
  show: 'service' | 'email';
};

export function ReminderRow({ reminder: r, show }: ReminderProps) {
  const { isMobile } = useResponsive();
  const soon = dueSoon(r.due_on);
  const pending = r.status === 'pending' || r.status === 'claimed';
  const badge =
    show === 'service' ? (
      soon ? <StatusBadge kind="custom" tone={soon.tone} label={soon.label} /> : undefined
    ) : pending ? undefined : (
      <StatusBadge kind="reminder" status={r.status} />
    );
  return (
    <ListRow
      href={`/vehicles/${r.vehicle_id}/reminders`}
      leading={r.vehicle ? <RegPlate value={r.vehicle.plate_display} /> : undefined}
      title={r.vehicle ? vehicleName(r.vehicle) : `Vehicle ${r.vehicle_id}`}
      subtitle={
        show === 'email' && pending
          ? `Service due ${formatDate(r.due_on)}\n${reminderTiming(r)}`
          : join(`Due ${formatDate(r.due_on)}`, r.client && clientDisplayName(r.client))
      }
      meta={isMobile ? undefined : badge}
      below={isMobile ? badge : undefined}
    />
  );
}
