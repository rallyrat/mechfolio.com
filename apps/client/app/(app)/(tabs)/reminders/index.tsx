import React, { useState } from 'react';

import { listReminders, type ReminderCounts } from '@/src/api/reminders';
import type { Paginated, ReminderBucket, ReminderDelivery, ServiceDue } from '@/src/api/types';
import { listServicesDue } from '@/src/api/vehicles';
import { type Column, DataTable } from '@/src/components/ui/DataTable';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { FilterTabs } from '@/src/components/ui/SegmentedControl';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Txt } from '@/src/components/ui/Txt';
import { EmailsOffNotice } from '@/src/features/records/EmailsOffNotice';
import { noEmailReason, ReminderRow, ServiceRow } from '@/src/features/records/rows';
import { usePagedList } from '@/src/hooks/usePagedList';
import { spacing } from '@/src/theme/tokens';
import { clientDisplayName, dueSoon, formatDate, vehicleName } from '@/src/utils/format';
import { reminderTiming } from '@/src/utils/reminders';

const EMPTY: Record<ReminderBucket, { title: string; message: string }> = {
  upcoming: { title: 'No upcoming reminders', message: 'Completing a service job schedules the client’s next one.' },
  overdue: { title: 'Nothing overdue', message: 'Vehicles that passed their service date are listed here, whether or not an email went out.' },
  needs_attention: { title: 'Nothing needs attention', message: 'Reminders that couldn’t be sent are listed here.' },
  closed: { title: 'No past reminders', message: 'Sent and cancelled reminders are kept here.' },
};

const COLUMNS: Column<ReminderDelivery>[] = [
  { key: 'plate', title: 'Plate', width: 120, render: (r) => (r.vehicle ? <RegPlate value={r.vehicle.plate_display} /> : '—') },
  {
    key: 'vehicle',
    title: 'Vehicle',
    flex: 1.1,
    render: (r) => (
      <Txt variant="label" numberOfLines={1}>
        {r.vehicle ? vehicleName(r.vehicle) : '—'}
      </Txt>
    ),
  },
  { key: 'client', title: 'Client', flex: 1, wideOnly: true, render: (r) => (r.client ? clientDisplayName(r.client) : '—') },
  { key: 'due', title: 'Service due', width: 92, render: (r) => formatDate(r.due_on) },
  { key: 'email', title: 'Email', flex: 1.4, render: reminderTiming },
  { key: 'status', title: 'Status', width: 140, render: (r) => <StatusBadge kind="reminder" reminder={r} /> },
];

// Almost every upcoming reminder has the same status, so the column would only repeat the tab.
const UPCOMING_COLUMNS = COLUMNS.filter((c) => c.key !== 'status');

// These are for calling, so the phone number is on the row.
const OVERDUE_COLUMNS: Column<ServiceDue>[] = [
  { key: 'plate', title: 'Plate', width: 120, render: (s) => <RegPlate value={s.vehicle.plate_display} /> },
  {
    key: 'vehicle',
    title: 'Vehicle',
    flex: 1,
    render: (s) => (
      <Txt variant="label" numberOfLines={1}>
        {vehicleName(s.vehicle)}
      </Txt>
    ),
  },
  { key: 'client', title: 'Client', flex: 1, render: (s) => (s.vehicle.client ? clientDisplayName(s.vehicle.client) : '—') },
  { key: 'phone', title: 'Phone', flex: 0.9, render: (s) => s.vehicle.client?.phone ?? 'No phone number' },
  { key: 'due', title: 'Service due', width: 92, render: (s) => formatDate(s.next_due_on) },
  {
    key: 'email',
    title: 'Email',
    flex: 1.2,
    wideOnly: true,
    render: (s) => noEmailReason(s.vehicle.client) ?? (s.latest_reminder ? reminderTiming(s.latest_reminder) : 'None planned'),
  },
  {
    key: 'status',
    title: 'Status',
    width: 140,
    render: (s) => {
      const late = dueSoon(s.next_due_on);
      return late ? <StatusBadge kind="custom" tone={late.tone} label={late.label} /> : null;
    },
  },
];

/** Overdue lists vehicles; the other tabs list emails. */
type Row = { id: number; reminder: ReminderDelivery; service?: undefined } | { id: number; service: ServiceDue; reminder?: undefined };

export default function RemindersIndex() {
  const [bucket, setBucket] = useState<ReminderBucket>('upcoming');
  const [counts, setCounts] = useState<ReminderCounts | null>(null);
  const [emailsOff, setEmailsOff] = useState(false);

  const fetchPage = async (page: number): Promise<Paginated<Row>> => {
    if (bucket === 'overdue') {
      const next = await listServicesDue({ overdue: true, page });
      setCounts((c) => c && { ...c, overdue: next.total });
      return { ...next, data: next.data.map((service) => ({ id: service.id, service })) };
    }
    const next = await listReminders({ bucket, page });
    setCounts(next.counts);
    setEmailsOff(!next.sending_enabled);
    return { ...next, data: next.data.map((reminder) => ({ id: reminder.id, reminder })) };
  };
  const list = usePagedList(fetchPage, [bucket], 'Reminders didn’t load.');
  const reminders = (list.items ?? []).flatMap((r) => r.reminder ?? []);
  const services = (list.items ?? []).flatMap((r) => r.service ?? []);
  // Just after changing tabs, the previous tab's rows are still here.
  const ready = list.items !== null && (bucket === 'overdue' ? !reminders.length : !services.length);

  return (
    <Screen gap={spacing.lg} refreshing={list.refreshing} onRefresh={list.refresh}>
      <ScreenHeader title="Reminders" subtitle="Emails that tell clients their service is due." />
      <FilterTabs
        label="Reminder status"
        value={bucket}
        onChange={setBucket}
        options={[
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'overdue', label: 'Overdue', count: counts?.overdue },
          { value: 'needs_attention', label: 'Needs attention', count: counts?.needs_attention },
          { value: 'closed', label: 'History' },
        ]}
      />
      {emailsOff ? <EmailsOffNotice /> : null}
      {ready ? (
        <>
          {services.length ? (
            <DataTable
              label="Overdue services"
              items={services}
              columns={OVERDUE_COLUMNS}
              keyOf={(s) => s.id}
              href={(s) => `/vehicles/${s.vehicle_id}/reminders`}
              renderRow={(s) => <ServiceRow service={s} email />}
            />
          ) : reminders.length ? (
            <DataTable
              label="Reminders"
              items={reminders}
              columns={bucket === 'upcoming' ? UPCOMING_COLUMNS : COLUMNS}
              keyOf={(r) => r.id}
              href={(r) => `/vehicles/${r.vehicle_id}/reminders`}
              renderRow={(r) => <ReminderRow reminder={r} />}
            />
          ) : (
            <EmptyState {...EMPTY[bucket]} />
          )}
          {list.hasMore ? (
            <ListFooter
              shown={services.length || reminders.length}
              total={list.total}
              noun={bucket === 'overdue' ? ['vehicle', 'vehicles'] : ['reminder', 'reminders']}
              hasMore
              loading={list.loadingMore}
              onMore={list.loadMore}
            />
          ) : null}
        </>
      ) : list.error ? (
        <ErrorState message={list.error} onRetry={list.retry} />
      ) : (
        <ListSkeleton rows={6} />
      )}
    </Screen>
  );
}
