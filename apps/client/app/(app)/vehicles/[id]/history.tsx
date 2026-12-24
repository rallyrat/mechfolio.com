import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { listJobs } from '@/src/api/jobs';
import { ListGroup } from '@/src/components/ui/List';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { JobRow } from '@/src/features/records/rows';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';
import { usePagedList } from '@/src/hooks/usePagedList';

export default function VehicleHistoryTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const jobs = usePagedList((page) => listJobs({ vehicle_id: vehicleId, page }), [vehicleId], 'Job history didn’t load.');

  return (
    <VehicleFrame tab="history" onRefresh={jobs.refresh}>
      {() =>
        jobs.items ? (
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
        )
      }
    </VehicleFrame>
  );
}
