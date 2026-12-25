import React from 'react';

import type { Client, ReminderDelivery, ServiceDue, Vehicle, WorkJob } from '@/src/api/types';
import { ListRow } from '@/src/components/ui/ListRow';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { clientDisplayName, dueSoon, formatDate, formatDistance, isReminderOverdue, jobTypeLabel, vehicleName } from '@/src/utils/format';
import { needsAction, reminderTiming } from '@/src/utils/reminders';

const join = (...parts: (string | null | undefined | false)[]) => parts.filter(Boolean).join(' · ') || undefined;

type Nav = { href?: string; onPress?: () => void; selected?: boolean };

/** On the owner's page, where someone may be asking by phone: when it is due, in words. */
function nextService(v: Vehicle): string {
  const due = v.service_schedule?.next_due_on;
  if (!due) return 'No service recorded';
  return v.next_service_status === 'overdue' ? `Service was due ${formatDate(due)}` : `Next service ${formatDate(due)}`;
}

/**
 * One badge at most, the most pressing: work under way, then a due service, then a draft.
 * `owner={false}` on the owner's own page, which shows the next service instead.
 */
export function VehicleRow({ vehicle: v, owner = true, ...nav }: { vehicle: Vehicle; owner?: boolean } & Nav) {
  const due = v.next_service_status === 'overdue' || v.next_service_status === 'due_soon' ? v.next_service_status : null;
  const open = v.active_job ?? null;
  return (
    <ListRow
      {...nav}
      testID={`vehicle-${v.id}`}
      leading={<RegPlate value={v.plate_display} />}
      title={vehicleName(v)}
      subtitle={
        owner
          ? v.client
            ? clientDisplayName(v.client)
            : formatDistance(v.odometer_value, v.odometer_unit)
          : `${formatDistance(v.odometer_value, v.odometer_unit)}\n${nextService(v)}`
      }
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

/** `vehicle={false}` on pages that already name the vehicle: the row then says what was done. */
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
          : [join(formatDate(job.performed_on), job.mileage != null && formatDistance(job.mileage, job.mileage_unit)), job.summary].filter(Boolean).join('\n')
      }
      subtitleLines={v ? 2 : 3}
      meta={isMobile && v ? undefined : badge}
      below={isMobile && v ? badge : undefined}
    />
  );
}

/** Why no email goes to this client, or null when one can. */
export function noEmailReason(client: Client | undefined): string | null {
  return !client?.email ? 'No email' : client.service_email_preference === 'disabled' ? 'Opted out of emails' : null;
}

/** How soon a car is due, and whom to call when no email will go out. `email`: also say what became of the email. */
export function ServiceRow({ service: s, email }: { service: ServiceDue; email?: boolean }) {
  const { isMobile } = useResponsive();
  const soon = dueSoon(s.next_due_on);
  const badge = soon ? <StatusBadge kind="custom" tone={soon.tone} label={soon.label} /> : undefined;
  const client = s.vehicle.client;
  const silent = noEmailReason(client);
  return (
    <ListRow
      href={`/vehicles/${s.vehicle_id}`}
      testID={`service-${s.vehicle_id}`}
      leading={<RegPlate value={s.vehicle.plate_display} />}
      title={vehicleName(s.vehicle)}
      subtitle={[
        join(`Due ${formatDate(s.next_due_on)}`, client && clientDisplayName(client)),
        silent
          ? client?.phone
            ? `${silent}: call ${client.phone}`
            : `${silent}, no phone number`
          : email && s.latest_reminder && reminderTiming(s.latest_reminder),
      ]
        .filter(Boolean)
        .join('\n')}
      // Room for a long name: the phone number after it must not be cut off.
      subtitleLines={4}
      meta={isMobile ? undefined : badge}
      below={isMobile ? badge : undefined}
    />
  );
}

export function ReminderRow({ reminder: r }: { reminder: ReminderDelivery }) {
  const { isMobile } = useResponsive();
  const pending = r.status === 'pending' || r.status === 'claimed';
  const badge = pending && !isReminderOverdue(r) ? undefined : <StatusBadge kind="reminder" reminder={r} />;
  return (
    <ListRow
      href={`/vehicles/${r.vehicle_id}/reminders`}
      leading={r.vehicle ? <RegPlate value={r.vehicle.plate_display} /> : undefined}
      title={r.vehicle ? vehicleName(r.vehicle) : `Vehicle ${r.vehicle_id}`}
      subtitle={
        pending
          ? `Service due ${formatDate(r.due_on)}\n${reminderTiming(r)}`
          : [join(`Due ${formatDate(r.due_on)}`, r.client && clientDisplayName(r.client)), needsAction(r) && reminderTiming(r)]
              .filter(Boolean)
              .join('\n')
      }
      subtitleLines={3}
      meta={isMobile ? undefined : badge}
      below={isMobile ? badge : undefined}
    />
  );
}
