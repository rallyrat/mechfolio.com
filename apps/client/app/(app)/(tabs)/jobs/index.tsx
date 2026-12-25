import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { listJobs } from '@/src/api/jobs';
import type { JobStatus, WorkJob } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { type Column, DataTable } from '@/src/components/ui/DataTable';
import { PlusIcon } from '@/src/components/ui/icons';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { SearchField } from '@/src/components/ui/SearchField';
import { FilterTabs } from '@/src/components/ui/SegmentedControl';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { Txt } from '@/src/components/ui/Txt';
import { JobRow } from '@/src/features/records/rows';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { usePagedList } from '@/src/hooks/usePagedList';
import { spacing } from '@/src/theme/tokens';
import { clientDisplayName, formatDate, jobTypeLabel, vehicleName } from '@/src/utils/format';

type Filter = JobStatus | 'all';
const FILTERS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in_progress', label: 'In progress' },
  { value: 'draft', label: 'Drafts' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
];

const COLUMNS: Column<WorkJob>[] = [
  { key: 'plate', title: 'Plate', width: 120, render: (j) => (j.vehicle ? <RegPlate value={j.vehicle.plate_display} /> : '—') },
  {
    key: 'vehicle',
    title: 'Vehicle',
    flex: 1.3,
    render: (j) => (
      <Txt variant="label" numberOfLines={1}>
        {j.vehicle ? vehicleName(j.vehicle) : `Job ${j.id}`}
      </Txt>
    ),
  },
  { key: 'type', title: 'Type', width: 90, render: (j) => jobTypeLabel(j.type) },
  { key: 'client', title: 'Client', flex: 1.2, wideOnly: true, render: (j) => (j.client ? clientDisplayName(j.client) : '—') },
  { key: 'date', title: 'Date', width: 92, render: (j) => formatDate(j.performed_on) },
  { key: 'status', title: 'Status', width: 116, render: (j) => <StatusBadge kind="job" status={j.status} /> },
];

export default function JobsIndex() {
  const router = useRouter();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const q = useDebouncedValue(query.trim(), 250);
  const jobs = usePagedList(
    (page) => listJobs({ status: filter === 'all' ? undefined : filter, q: q || undefined, page }),
    [filter, q],
    'Jobs didn’t load.',
  );
  const label = FILTERS.find((f) => f.value === filter)!.label.toLowerCase();

  return (
    <Screen gap={spacing.lg} refreshing={jobs.refreshing} onRefresh={jobs.refresh}>
      <ScreenHeader inlineAction title="Jobs" actions={<Button label="New job" icon={PlusIcon} onPress={() => router.push('/jobs/new')} />} />
      <SearchField placeholder="Plate, client or vehicle" value={query} onChange={setQuery} />
      <FilterTabs label="Job status" options={FILTERS} value={filter} onChange={setFilter} />
      {jobs.items ? (
        jobs.items.length ? (
          <>
            <DataTable
              label="Jobs"
              items={jobs.items}
              columns={COLUMNS}
              keyOf={(j) => j.id}
              href={(j) => `/jobs/${j.id}`}
              renderRow={(j) => <JobRow job={j} />}
            />
            <ListFooter shown={jobs.items.length} total={jobs.total} noun={['job', 'jobs']} hasMore={jobs.hasMore} loading={jobs.loadingMore} onMore={jobs.loadMore} />
          </>
        ) : q ? (
          <EmptyState title={`No jobs match “${q}”`} message="Search by plate, by the client’s name, or by make and model." />
        ) : (
          <EmptyState
            title={filter === 'all' ? 'No jobs yet' : `No ${label === 'drafts' ? 'draft' : label} jobs`}
            message={filter === 'all' ? 'Start the first one from here or from a vehicle.' : undefined}
          />
        )
      ) : jobs.error ? (
        <ErrorState message={jobs.error} onRetry={jobs.retry} />
      ) : (
        <ListSkeleton rows={7} />
      )}
    </Screen>
  );
}
