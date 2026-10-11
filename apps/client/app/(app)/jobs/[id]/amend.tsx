import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { ApiError } from '@/src/api/client';
import { amendJob, getJob } from '@/src/api/jobs';
import type { WorkJob } from '@/src/api/types';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { formatDate, vehicleTitle } from '@/src/utils/format';

export default function AmendJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const router = useRouter();
  const { isDeveloper } = useAuth();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [job, setJob] = useState<WorkJob | null>(null);
  const [reason, setReason] = useState('');
  const [notes, setNotes] = useState('');
  const [mileage, setMileage] = useState('');
  const [performedOn, setPerformedOn] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const j = await getJob(jobId);
      setJob(j);
      setNotes(j.notes ?? '');
      setMileage(j.mileage != null ? String(j.mileage) : '');
      setPerformedOn(j.performed_on?.slice(0, 10) ?? '');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!job) return;
    setSaving(true);
    setError(null);
    try {
      await amendJob(job.id, {
        reason: reason.trim(),
        notes: notes || undefined,
        mileage: mileage ? Number(mileage) : undefined,
        performed_on: performedOn || undefined,
      });
      router.replace(`/(app)/jobs/${job.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't amend — retry");
    } finally {
      setSaving(false);
    }
  };

  if (!isDeveloper) {
    return <ErrorState message="Only developers can amend completed job records." />;
  }
  if (loading) return <LoadingState />;
  if (!job) return <ErrorState message={error ?? 'Job not found'} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Amend record"
        subtitle={
          job.vehicle
            ? `${vehicleTitle(job.vehicle)} · ${formatDate(job.performed_on)}`
            : `Job #${job.id}`
        }
      />
      <Text style={{ color: colors.mutedText }}>
        Amendments are audited. Provide a clear reason for the correction.
      </Text>
      <TextField
        label="Reason (required)"
        value={reason}
        onChangeText={setReason}
        multiline
        placeholder="Why is this record being corrected?"
      />
      <TextField label="Performed on (YYYY-MM-DD)" value={performedOn} onChangeText={setPerformedOn} />
      <TextField label="Mileage" value={mileage} onChangeText={setMileage} keyboardType="number-pad" />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button
        label="Save amendment"
        onPress={submit}
        loading={saving}
        disabled={reason.trim().length < 3}
      />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
