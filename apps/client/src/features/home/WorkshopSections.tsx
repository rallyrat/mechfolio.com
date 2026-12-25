import React, { useState } from 'react';

import { listServicesDue } from '@/src/api/vehicles';
import { ListGroup, Section } from '@/src/components/ui/List';
import { ListFooter } from '@/src/components/ui/ListFooter';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import type { useWorkshop } from '@/src/features/home/useWorkshop';
import { JobRow, ServiceRow } from '@/src/features/records/rows';
import { usePagedList } from '@/src/hooks/usePagedList';

type Resource = ReturnType<typeof useWorkshop>;

/** Work on the floor: what is being done now, then what has been written up but not started. */
export function OpenJobs({ workshop, limit }: { workshop: Resource; limit: number }) {
  const { data, loading, error, retry } = workshop;
  if (loading) {
    return (
      <Section title="Open jobs">
        <ListSkeleton rows={3} />
      </Section>
    );
  }
  if (!data) return <ErrorState message={error ?? 'Open jobs didn’t load.'} onRetry={retry} />;
  const jobs = [...data.inProgress, ...data.drafts].slice(0, limit);
  const total = data.inProgressTotal + data.draftsTotal;
  return (
    <Section
      title="Open jobs"
      action={total > jobs.length ? <TextLink label={`All ${total}`} accessibilityLabel={`All ${total} open jobs`} href="/jobs" /> : undefined}
    >
      {jobs.length ? (
        <ListGroup>
          {jobs.map((j) => (
            <JobRow key={j.id} job={j} />
          ))}
        </ListGroup>
      ) : (
        <EmptyState title="No open jobs" message="Start a job and it stays here until it’s completed." />
      )}
    </Section>
  );
}

/** Every vehicle with a service date, the longest overdue first, including clients who get no email. */
export function NextServices({ limit }: { limit: number }) {
  const [open, setOpen] = useState(false);
  const list = usePagedList((page) => listServicesDue({ page }), [], 'Next services didn’t load.');
  if (!list.items) return list.error ? <ErrorState message={list.error} onRetry={list.retry} /> : null;
  if (!list.items.length) return null;
  const shown = open ? list.items : list.items.slice(0, limit);
  return (
    <Section title="Next services" action={<TextLink label="All reminders" href="/reminders" />}>
      <ListGroup>
        {shown.map((s) => (
          <ServiceRow key={s.id} service={s} />
        ))}
      </ListGroup>
      {list.total > shown.length ? (
        <ListFooter
          shown={shown.length}
          total={list.total}
          noun={['service', 'services']}
          hasMore
          loading={list.loadingMore}
          onMore={open ? list.loadMore : () => setOpen(true)}
        />
      ) : null}
    </Section>
  );
}
