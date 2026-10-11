import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { ApiError } from '@/src/api/client';
import { completeJob, getJob } from '@/src/api/jobs';
import type { WorkJob } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing, typography } from '@/src/theme/tokens';
import { formatDate, vehicleTitle } from '@/src/utils/format';

export default function CompleteJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [job, setJob] = useState<WorkJob | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [acknowledgeReason, setAcknowledgeReason] = useState('');
  const [resetsSchedule, setResetsSchedule] = useState(true);

  useEffect(() => {
    getJob(jobId)
      .then((j) => {
        setJob(j);
        setResetsSchedule(j.resets_service_schedule ?? j.type === 'service');
      })
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Failed to load'))
      .finally(() => setLoading(false));
  }, [jobId]);

  const pending = useMemo(
    () => (job?.checklist_items ?? []).filter((i) => i.status === 'pending'),
    [job],
  );
  const completed = useMemo(
    () => (job?.checklist_items ?? []).filter((i) => i.status === 'completed'),
    [job],
  );
  const notApplicable = useMemo(
    () => (job?.checklist_items ?? []).filter((i) => i.status === 'not_applicable'),
    [job],
  );

  const submit = async () => {
    if (!job) return;
    setSubmitting(true);
    setError(null);
    try {
      const completedJob = await completeJob(jobId, {
        acknowledge_unresolved: pending.length > 0,
        acknowledge_reason: pending.length > 0 ? acknowledgeReason : undefined,
        resets_service_schedule: resetsSchedule,
      });
      const nextDue = completedJob.vehicle?.service_schedule?.next_due_on;
      router.replace({
        pathname: '/(app)/search',
        params: {
          completedJobId: String(completedJob.id),
          vehicleId: String(completedJob.vehicle_id),
          nextDue: nextDue ?? '',
        },
      });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not complete job');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;
  if (!job) return <ErrorState message={error ?? 'Job not found'} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Review & complete"
        subtitle="Confirm checklist, notes, and service schedule before closing."
        trailing={<StatusBadge kind="job" status={job.status} />}
      />
      <Text style={{ color: colors.text, fontFamily: fontFamily.semibold, fontSize: typography.subheading }}>
        {job.vehicle ? vehicleTitle(job.vehicle) : `Job #${job.id}`}
      </Text>
      <Text style={{ color: colors.mutedText }}>
        {job.type} · {formatDate(job.performed_on)}
        {job.mileage != null ? ` · ${job.mileage} ${job.mileage_unit ?? 'km'}` : ''}
      </Text>

      <Text style={{ color: colors.text, fontFamily: fontFamily.semibold }}>
        Checklist summary
      </Text>
      <Text style={{ color: colors.mutedText }}>
        Completed: {completed.length} · N/A: {notApplicable.length} · Pending: {pending.length}
      </Text>
      {pending.length > 0 ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.warning }}>
            Pending items must be resolved or acknowledged with a reason.
          </Text>
          {pending.map((item) => (
            <Text key={item.id} style={{ color: colors.text }}>
              • {item.label}
            </Text>
          ))}
          <TextField
            label="Acknowledgement reason"
            value={acknowledgeReason}
            onChangeText={setAcknowledgeReason}
            multiline
            placeholder="Why are these items left unresolved?"
          />
        </View>
      ) : null}

      {(job.parts ?? []).length > 0 ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontFamily: fontFamily.semibold }}>Parts</Text>
          {job.parts?.map((p) => (
            <Text key={p.id} style={{ color: colors.mutedText }}>
              {p.description} × {p.quantity}
            </Text>
          ))}
        </View>
      ) : null}

      {job.notes ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={{ color: colors.text, fontFamily: fontFamily.semibold }}>Notes</Text>
          <Text style={{ color: colors.mutedText }}>{job.notes}</Text>
        </View>
      ) : null}

      {job.type === 'service' ? (
        <View style={{ gap: spacing.sm }}>
          <Text style={{ color: colors.text, fontFamily: fontFamily.semibold }}>
            Does this work reset the service schedule?
          </Text>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label="Yes, reset"
              variant={resetsSchedule ? 'primary' : 'secondary'}
              onPress={() => setResetsSchedule(true)}
            />
            <Button
              label="No"
              variant={!resetsSchedule ? 'primary' : 'secondary'}
              onPress={() => setResetsSchedule(false)}
            />
          </View>
        </View>
      ) : null}

      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button
        label="Confirm completion"
        onPress={submit}
        loading={submitting}
        disabled={pending.length > 0 && acknowledgeReason.trim().length < 3}
      />
      <Button label="Back to job" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
