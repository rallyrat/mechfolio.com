import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/src/api/client';
import { getJob, updateJob } from '@/src/api/jobs';
import type { WorkJob } from '@/src/api/types';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { PencilSimpleIcon, ProhibitIcon } from '@/src/components/ui/icons';
import { DetailList, ListGroup, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useToast } from '@/src/components/ui/Toast';
import { Checklist } from '@/src/features/jobs/Checklist';
import { CancelJobDialog, EditJobDialog } from '@/src/features/jobs/JobDialogs';
import type { JobValues } from '@/src/features/jobs/JobFields';
import { JobNotes } from '@/src/features/jobs/JobNotes';
import { Parts } from '@/src/features/jobs/Parts';
import { Attachments, useAttachments } from '@/src/features/records/Attachments';
import { VehicleRow } from '@/src/features/records/rows';
import { nullable, wholeNumber } from '@/src/hooks/useForm';
import { useResource } from '@/src/hooks/useResource';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { formatDate, formatDistance, jobTypeLabel } from '@/src/utils/format';

type Changes = Parameters<typeof updateJob>[1];
type Task = 'notes' | 'details' | 'start' | 'cancel' | 'review';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const router = useRouter();
  const toast = useToast();
  const { isDeveloper } = useAuth();
  const { isWide, isMobile } = useResponsive();
  const { data: job, setData: setJob, error, retry, refresh, refreshing } = useResource(() => getJob(jobId), [jobId], 'This job didn’t load.');
  const files = useAttachments('work_job', jobId);
  const [notes, setNotes] = useState('');
  const [theirNotes, setTheirNotes] = useState<string | null>(null);
  const [dialogError, setDialogError] = useState<string | null>(null);
  const [busy, setBusy] = useState<Task | null>(null);
  const [editing, setEditing] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Follow the saved notes, unless something is being typed. Then show both and let the person choose.
  const savedNotes = job?.notes ?? '';
  const lastSaved = useRef('');
  const typed = useRef(notes);
  useEffect(() => {
    typed.current = notes;
  });
  useEffect(() => {
    const previous = lastSaved.current;
    if (savedNotes === previous) return;
    lastSaved.current = savedNotes;
    if (typed.current === previous || typed.current === savedNotes) {
      setNotes(savedNotes);
      setTheirNotes(null);
    } else setTheirNotes(savedNotes);
  }, [savedNotes]);

  const readOnly = job?.status === 'completed' || job?.status === 'cancelled';
  const notesDirty = !!job && !readOnly && notes.trim() !== savedNotes.trim();
  const { dialog } = useUnsavedChanges(notesDirty);

  const trail = [{ label: 'Jobs', href: '/jobs' }];
  if (!job) {
    return (
      <Screen>
        <ScreenHeader title="Job" trail={trail} />
        {error ? <ErrorState message={error} onRetry={retry} /> : <ListSkeleton rows={7} plate={false} />}
      </Screen>
    );
  }

  /**
   * Returns why it failed, or null when it was saved.
   * The update response leaves out the vehicle, client and parts, so keep the ones already loaded.
   */
  const patch = async (task: Task, changes: Omit<Changes, 'version'>, done?: string): Promise<string | null> => {
    setBusy(task);
    try {
      const next = await updateJob(job.id, { ...changes, version: job.version });
      if (changes.notes !== undefined) {
        // Our own save, as the server stored it: not a change by someone else.
        lastSaved.current = next.notes ?? '';
        setNotes((current) => (current === changes.notes ? lastSaved.current : current));
      }
      setJob((cur) => (cur ? { ...cur, ...next, vehicle: cur.vehicle, client: cur.client, parts: cur.parts } : cur));
      if (done) toast.success(done);
      return null;
    } catch (e) {
      if (!(e instanceof ApiError && e.isVersionConflict)) {
        // Refused by the server, perhaps because the job was closed meanwhile: show how it stands now.
        if (e instanceof ApiError && e.status === 422) getJob(job.id).then(setJob, () => {});
        return errorMessage(e, 'The change wasn’t saved.');
      }
      try {
        const fresh = await getJob(job.id);
        setJob(fresh);
        const clash = changes.notes !== undefined && (fresh.notes ?? '') !== savedNotes && (fresh.notes ?? '') !== changes.notes;
        return clash
          ? 'Someone else changed these notes. Choose what to keep, then save again.'
          : 'Someone else changed this job. It’s up to date now; check it and try again.';
      } catch {
        return 'Someone else changed this job, and their version didn’t load. Check your connection and try again.';
      }
    } finally {
      setBusy(null);
    }
  };

  /** For changes made on the page itself. Dialogs show the error themselves: a toast would sit behind them. */
  const patchHere = async (...args: Parameters<typeof patch>): Promise<boolean> => {
    const problem = await patch(...args);
    if (problem) toast.error(problem);
    return !problem;
  };

  const patchInDialog = async (...args: Parameters<typeof patch>): Promise<boolean> => {
    setDialogError(null);
    const problem = await patch(...args);
    setDialogError(problem);
    return !problem;
  };

  const saveDetails = async (v: JobValues) => {
    const mileage = wholeNumber(v.mileage) ?? null;
    const ok = await patchInDialog(
      'details',
      {
        type: v.type,
        performed_on: v.performed_on,
        mileage,
        mileage_unit: mileage === null ? null : (job.mileage_unit ?? job.vehicle?.odometer_unit ?? 'km'),
        reported_issue: nullable(v.reported_issue),
      },
      'Details saved.',
    );
    if (ok) setEditing(false);
  };

  const review = async () => {
    if (theirNotes !== null) {
      toast.error('Choose which notes to keep first.');
      return;
    }
    if (notesDirty && !(await patchHere('review', { notes }))) return;
    router.push(`/jobs/${job.id}/complete`);
  };

  const reviewButton = (
    <Button
      label="Review and complete"
      variant={job.status === 'draft' ? 'secondary' : 'primary'}
      onPress={review}
      loading={busy === 'review'}
      style={isMobile && styles.grow}
    />
  );
  const footer = readOnly ? undefined : job.status === 'draft' ? (
    <>
      <Button
        label="Start work"
        onPress={() => patchHere('start', { status: 'in_progress' }, 'Job in progress.')}
        loading={busy === 'start'}
        style={isMobile && styles.grow}
      />
      {isMobile ? null : reviewButton}
    </>
  ) : (
    reviewButton
  );

  const vehicle = job.vehicle ? { ...job.vehicle, client: job.client } : null;
  const vehicleSection = vehicle ? (
    <Section title="Vehicle">
      <ListGroup>
        <VehicleRow vehicle={vehicle} href={`/vehicles/${vehicle.id}`} />
      </ListGroup>
    </Section>
  ) : null;
  const details = <Details job={job} onEdit={
        readOnly
          ? undefined
          : () => {
              setDialogError(null);
              setEditing(true);
            }
      } />;
  const work = (
    <>
      <Checklist
        jobId={job.id}
        items={job.checklist_items ?? []}
        readOnly={readOnly}
        left={job.checklist_acknowledgement}
        onChange={(update) => setJob((cur) => (cur ? { ...cur, checklist_items: update(cur.checklist_items ?? []) } : cur))}
      />
      <Parts
        jobId={job.id}
        parts={job.parts ?? []}
        readOnly={readOnly}
        onChange={(update) => setJob((cur) => (cur ? { ...cur, parts: update(cur.parts ?? []) } : cur))}
      />
    </>
  );
  const record = (
    <>
      <JobNotes
        value={readOnly ? savedNotes : notes}
        dirty={notesDirty}
        saving={busy === 'notes'}
        readOnly={readOnly}
        onChange={setNotes}
        onSave={() => patchHere('notes', { notes }, 'Notes saved.')}
        theirs={theirNotes}
        onResolve={(text) => {
          setNotes(text);
          setTheirNotes(null);
        }}
        unsaved={readOnly && notes.trim() && notes !== savedNotes ? notes : undefined}
      />
      <Attachments type="work_job" id={job.id} title="Photos and files" emptyMessage="Photos of the work help when the vehicle comes back." files={files} />
    </>
  );

  return (
    <Screen
      footer={footer}
      refreshing={refreshing}
      onRefresh={() => {
        refresh();
        files.refresh();
      }}
      overlay={
        <>
          {dialog}
          <EditJobDialog job={job} visible={editing} saving={busy === 'details'} error={dialogError} onClose={() => setEditing(false)} onSave={saveDetails} />
          <CancelJobDialog
            visible={cancelling}
            busy={busy === 'cancel'}
            error={dialogError}
            onClose={() => setCancelling(false)}
            onConfirm={async (reason) => {
              if (await patchInDialog('cancel', { status: 'cancelled', cancel_reason: reason }, 'Job cancelled.')) setCancelling(false);
            }}
          />
        </>
      }
    >
      <ScreenHeader
        title={`${jobTypeLabel(job.type)}, ${formatDate(job.performed_on)}`}
        pageTitle={[job.vehicle?.plate_display, jobTypeLabel(job.type), formatDate(job.performed_on)].filter(Boolean).join(' ')}
        trail={trail}
        badge={<StatusBadge kind="job" status={job.status} />}
        actions={
          isDeveloper && job.status === 'completed' ? (
            <Button label="Amend record" icon={PencilSimpleIcon} variant="secondary" onPress={() => router.push(`/jobs/${job.id}/amend`)} />
          ) : undefined
        }
      />
      {job.status === 'cancelled' ? (
        <Notice tone="info" title="This job was cancelled">
          {job.cancel_reason ?? undefined}
        </Notice>
      ) : null}
      {isWide ? (
        <View style={styles.columns}>
          <View style={styles.main}>
            {vehicleSection}
            {work}
          </View>
          <View style={styles.side}>
            {details}
            {record}
          </View>
        </View>
      ) : (
        <>
          {vehicleSection}
          {details}
          {work}
          {record}
        </>
      )}
      {readOnly ? null : (
        <Button label="Cancel job" icon={ProhibitIcon} variant="dangerGhost" onPress={() => {
            setDialogError(null);
            setCancelling(true);
          }} style={styles.cancel} />
      )}
    </Screen>
  );
}

function Details({ job, onEdit }: { job: WorkJob; onEdit?: () => void }) {
  return (
    <Section
      title="Details"
      action={onEdit ? <Button label="Edit" accessibilityLabel="Edit job details" icon={PencilSimpleIcon} variant="ghost" inline onPress={onEdit} /> : undefined}
    >
      <DetailList
        items={[
          { label: 'Mileage', value: job.mileage != null ? formatDistance(job.mileage, job.mileage_unit) : 'Not recorded' },
          { label: 'Issue', value: job.reported_issue ?? 'None reported' },
          ...(job.completed_at ? [{ label: 'Completed', value: formatDate(job.completed_at) }] : []),
        ]}
      />
    </Section>
  );
}

const styles = StyleSheet.create({
  grow: { flex: 1 },
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  main: { flex: 1.35, minWidth: 0, gap: spacing.xl },
  side: { flex: 1, minWidth: 0, gap: spacing.xl },
  cancel: { alignSelf: 'flex-start', marginLeft: -spacing.lg },
});
