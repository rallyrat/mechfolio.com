import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { completeJob, getJob } from '@/src/api/jobs';
import { Button } from '@/src/components/ui/Button';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { CircleDashedIcon } from '@/src/components/ui/icons';
import { DetailList, ListGroup, Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { TextLink } from '@/src/components/ui/TextLink';
import { useToast } from '@/src/components/ui/Toast';
import { ToggleRow } from '@/src/components/ui/ToggleRow';
import { Txt } from '@/src/components/ui/Txt';
import { countTasks } from '@/src/features/jobs/Checklist';
import { VehicleRow } from '@/src/features/records/rows';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useResource } from '@/src/hooks/useResource';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { focusFirstError } from '@/src/utils/focus';
import { formatDate, formatDistance, formatQuantity, jobTypeLabel, todayIso } from '@/src/utils/format';

const MIN_REASON = 3;

export default function CompleteJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const router = useRouter();
  const toast = useToast();
  const { colors } = useTheme();
  const goBack = useGoBack(`/jobs/${id}`);
  const { data: job, error: loadError, retry } = useResource(() => getJob(jobId), [jobId], 'This job didn’t load.');
  const [reason, setReason] = useState('');
  const [mileageReason, setMileageReason] = useState('');
  const [resets, setResets] = useState(true);
  const [asked, setAsked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (job) setResets(job.resets_service_schedule ?? job.type === 'service');
    // Only when the job first loads: a refresh must not undo the choice made here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job?.id]);

  const trail = [
    { label: 'Jobs', href: '/jobs' },
    { label: job ? jobTypeLabel(job.type) : 'Job', href: `/jobs/${id}` },
  ];
  if (!job) {
    return (
      <Screen width="form">
        <ScreenHeader title="Review and complete" trail={trail} />
        {loadError ? <ErrorState message={loadError} onRetry={retry} /> : <ListSkeleton rows={5} plate={false} />}
      </Screen>
    );
  }

  const items = job.checklist_items ?? [];
  const pending = items.filter((i) => i.status === 'pending');
  const counts = countTasks(items);
  const odometer = job.vehicle?.odometer_value ?? 0;
  const lowMileage = job.mileage != null && job.mileage < odometer;
  const reasonError = pending.length && reason.trim().length < MIN_REASON ? 'Say why these tasks were left.' : undefined;

  // The API schedules a reminder under the same two conditions.
  const client = job.client;
  const optedOut = client?.service_email_preference === 'disabled';
  const willRemind = !!client?.email && !optedOut;

  if (job.status === 'completed' || job.status === 'cancelled') {
    return (
      <Screen width="form">
        <ScreenHeader title="This job is closed" trail={trail} />
        <Button label="Back to the job" onPress={goBack} style={styles.start} />
      </Screen>
    );
  }

  const submit = async () => {
    setAsked(true);
    if (reasonError) {
      setError(reasonError);
      focusFirstError();
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const done = await completeJob(jobId, {
        acknowledge_unresolved: pending.length > 0,
        acknowledge_reason: pending.length ? reason.trim() : undefined,
        resets_service_schedule: resets,
        mileage_correction_reason: mileageReason.trim() || undefined,
      });
      const next = done.type === 'service' && resets ? done.vehicle?.service_schedule?.next_due_on : null;
      toast.success(
        !next
          ? 'Job completed.'
          : next.slice(0, 10) < todayIso()
            ? `Job completed. The next service was due ${formatDate(next)}.`
            : `Job completed. Next service ${formatDate(next)}.`,
      );
      router.dismissTo(`/jobs/${jobId}`);
    } catch (e) {
      setError(errorMessage(e, 'The job wasn’t completed.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      width="form"
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={<FormFooter label="Complete job" onSave={submit} onCancel={goBack} saving={saving} />}
    >
      <ScreenHeader title="Review and complete" subtitle="Once completed, the job can’t be edited." trail={trail} />

      {job.performed_on.slice(0, 10) > todayIso() ? (
        <Notice tone="warning" title={`This job is dated ${formatDate(job.performed_on)}, which is in the future`}>
          Go back and change the date before completing it.
        </Notice>
      ) : null}

      {job.vehicle ? (
        <ListGroup>
          <VehicleRow vehicle={{ ...job.vehicle, client: job.client }} />
        </ListGroup>
      ) : null}

      {pending.length ? (
        <Section title={pending.length === 1 ? '1 task isn’t done' : `${pending.length} tasks aren’t done`}>
          <Panel>
            <View style={styles.tasks}>
              {pending.map((i) => (
                <View key={i.id} style={styles.task}>
                  <CircleDashedIcon size={18} color={colors.warning} style={styles.taskIcon} />
                  <Txt style={styles.fill}>{i.label}</Txt>
                </View>
              ))}
            </View>
            <TextField
              label="Why were they left?"
              required
              value={reason}
              onChangeText={(t) => {
                setReason(t);
                setError(null);
              }}
              multiline
              placeholder="Client will come back for the brake fluid"
              error={asked ? reasonError : undefined}
              hint="Saved with the job. Or go back and finish them."
            />
          </Panel>
        </Section>
      ) : null}

      {lowMileage ? (
        <Section title="Check the mileage">
          <Panel>
            <Notice tone="warning" title={`${formatDistance(job.mileage, job.mileage_unit)} is lower than the last reading`}>
              {`The vehicle’s odometer was ${formatDistance(odometer, job.vehicle?.odometer_unit)}.`}
            </Notice>
            <TextField
              label="Reason for the lower reading"
              value={mileageReason}
              onChangeText={setMileageReason}
              placeholder="Last reading was typed wrong"
              hint="Not needed for work older than the last completed job, or from before the vehicle was added. The odometer then stays as it is."
            />
          </Panel>
        </Section>
      ) : null}

      <Section title="Summary">
        <DetailList
          items={[
            { label: 'Job', value: `${jobTypeLabel(job.type)}, ${formatDate(job.performed_on)}` },
            { label: 'Mileage', value: job.mileage != null ? formatDistance(job.mileage, job.mileage_unit) : 'Not recorded' },
            {
              label: 'Checklist',
              value: counts.total
                ? [`${counts.done} done`, counts.skipped && `${counts.skipped} N/A`, counts.pending && `${counts.pending} not done`].filter(Boolean).join(', ')
                : 'No tasks',
            },
            { label: 'Parts', value: job.parts?.length ? job.parts.map((p) => `${formatQuantity(p.quantity)} × ${p.description}`).join('\n') : 'None' },
            { label: 'Notes', value: job.notes || 'None' },
          ]}
        />
      </Section>

      {job.type === 'service' ? (
        <Section title="Next service">
          <Panel>
            <ToggleRow
              label="Schedule the next service"
              hint={
                willRemind
                  ? 'Counts from the latest service and schedules a reminder for the client. Turn off for partial work.'
                  : 'Counts from the latest service. Turn off for partial work.'
              }
              value={resets}
              onChange={setResets}
            />
            {resets && client && !willRemind ? (
              optedOut ? (
                <Notice tone="info" title="No reminder for this client">
                  They opted out of service emails. The next service date is still set.
                </Notice>
              ) : (
                <Notice
                  tone="warning"
                  title="No reminder for this client"
                  action={<TextLink label="Add email" accessibilityLabel="Add an email address for this client" href={`/clients/${client.id}/edit`} />}
                >
                  They have no email address. The next service date is still set.
                </Notice>
              )
            ) : null}
          </Panel>
        </Section>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  start: { alignSelf: 'flex-start' },
  tasks: { gap: spacing.sm },
  task: { flexDirection: 'row', gap: 10 },
  taskIcon: { marginTop: 3 },
  fill: { flex: 1 },
});
