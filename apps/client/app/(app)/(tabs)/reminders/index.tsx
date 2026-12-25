import React, { useState } from 'react';

import { listReminders } from '@/src/api/reminders';
import type { ReminderDelivery } from '@/src/api/types';
import { type Column, DataTable } from '@/src/components/ui/DataTable';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { FilterTabs } from '@/src/components/ui/SegmentedControl';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Txt } from '@/src/components/ui/Txt';
import { EmailsOffNotice } from '@/src/features/records/EmailsOffNotice';
import { ReminderRow } from '@/src/features/records/rows';
import { usePagedList } from '@/src/hooks/usePagedList';
import { spacing } from '@/src/theme/tokens';
import { clientDisplayName, formatDate, type ReminderBucket, reminderFilterBucket, vehicleName } from '@/src/utils/format';
import { reminderTiming } from '@/src/utils/reminders';

const EMPTY: Record<ReminderBucket, { title: string; message: string }> = {
  upcoming: { title: 'No upcoming reminders', message: 'Completing a service job schedules the client’s next one.' },
  overdue: { title: 'Nothing overdue', message: 'Services that passed their date with no email sent are listed here.' },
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

export default function RemindersIndex() {
  const [bucket, setBucket] = useState<ReminderBucket>('upcoming');
  const [emailsOff, setEmailsOff] = useState(false);
  const fetchPage = async (page: number) => {
    const next = await listReminders({ page });
    setEmailsOff(!next.sending_enabled);
    return next;
  };
  const list = usePagedList(fetchPage, [], 'Reminders didn’t load.');
  const by = (b: ReminderBucket) => (list.items ?? []).filter((r) => reminderFilterBucket(r) === b);
  const shown = by(bucket);
  // Soonest first for what is ahead; newest first for what is done.
  if (bucket !== 'closed') shown.sort((a, b) => a.due_on.localeCompare(b.due_on));

  return (
    <Screen gap={spacing.lg} refreshing={list.refreshing} onRefresh={list.refresh}>
      <ScreenHeader title="Reminders" subtitle="Emails that tell clients their service is due." />
      <FilterTabs
        label="Reminder status"
        value={bucket}
        onChange={setBucket}
        options={[
          { value: 'upcoming', label: 'Upcoming' },
          { value: 'overdue', label: 'Overdue', count: by('overdue').length },
          { value: 'needs_attention', label: 'Needs attention', count: by('needs_attention').length },
          { value: 'closed', label: 'History' },
        ]}
      />
      {emailsOff ? <EmailsOffNotice /> : null}
      {list.items ? (
        <>
          {shown.length ? (
            <DataTable
              label="Reminders"
              items={shown}
              columns={bucket === 'upcoming' ? UPCOMING_COLUMNS : COLUMNS}
              keyOf={(r) => r.id}
              href={(r) => `/vehicles/${r.vehicle_id}/reminders`}
              renderRow={(r) => <ReminderRow reminder={r} />}
            />
          ) : (
            <EmptyState {...EMPTY[bucket]} />
          )}
          {list.hasMore ? (
            <ListFooter shown={list.items.length} total={list.total} noun={['reminder', 'reminders']} hasMore loading={list.loadingMore} onMore={list.loadMore} />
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
