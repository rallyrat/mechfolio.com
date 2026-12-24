import React from 'react';

import { ListGroup, Section } from '@/src/components/ui/List';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import type { useWorkshop } from '@/src/features/home/useWorkshop';
import { JobRow, ReminderRow } from '@/src/features/records/rows';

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

export function NextServices({ workshop, limit }: { workshop: Resource; limit: number }) {
  const { data } = workshop;
  if (!data?.services.length) return null;
  return (
    <Section title="Next services" action={<TextLink label="All reminders" href="/reminders" />}>
      <ListGroup>
        {data.services.slice(0, limit).map((r) => (
          <ReminderRow key={r.id} reminder={r} show="service" />
        ))}
      </ListGroup>
    </Section>
  );
}
