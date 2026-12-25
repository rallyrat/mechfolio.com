import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { listJobs } from '@/src/api/jobs';
import { ListGroup, Section } from '@/src/components/ui/List';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { ListRow } from '@/src/components/ui/ListRow';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { JobRow } from '@/src/features/records/rows';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';
import { usePagedList } from '@/src/hooks/usePagedList';
import { clientDisplayName, formatDate } from '@/src/utils/format';

export default function VehicleHistoryTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const jobs = usePagedList((page) => listJobs({ vehicle_id: vehicleId, page }), [vehicleId], 'Job history didn’t load.');

  return (
    <VehicleFrame tab="history" onRefresh={jobs.refresh}>
      {(vehicle) => {
        const owners = vehicle.ownerships ?? [];
        const transferred = owners.length > 1;
        const list = jobs.items ? (
          jobs.items.length ? (
            <>
              <ListGroup>
                {jobs.items.map((j) => (
                  <JobRow key={j.id} job={j} vehicle={false} />
                ))}
              </ListGroup>
              <ListFooter
                shown={jobs.items.length}
                total={jobs.total}
                noun={['job', 'jobs']}
                hasMore={jobs.hasMore}
                loading={jobs.loadingMore}
                onMore={jobs.loadMore}
              />
            </>
          ) : (
            <EmptyState title="No jobs yet" message="Every job on this vehicle is listed here, newest first." />
          )
        ) : jobs.error ? (
          <ErrorState message={jobs.error} onRetry={jobs.retry} />
        ) : (
          <ListSkeleton rows={5} plate={false} />
        );
        // With one owner, who is named at the top of the page, there is nothing to add.
        return transferred ? (
          <>
            <Section title="Owners">
              <ListGroup>
                {owners.map((o) => (
                  <ListRow
                    key={o.id}
                    title={o.client ? clientDisplayName(o.client) : 'Unknown'}
                    subtitle={o.ended_at ? `Owned from ${formatDate(o.started_at)} until ${formatDate(o.ended_at)}` : `Owner since ${formatDate(o.started_at)}`}
                    href={o.client ? `/clients/${o.client.id}` : undefined}
                  />
                ))}
              </ListGroup>
            </Section>
            <Section title="Jobs">{list}</Section>
          </>
        ) : (
          list
        );
      }}
    </VehicleFrame>
  );
}
