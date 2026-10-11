import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { createJob } from '@/src/api/jobs';
import { ApiError } from '@/src/api/client';
import type { JobType } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

const TYPES: JobType[] = ['service', 'repair', 'inspection', 'other'];

export default function NewJobScreen() {
  const { vehicle_id } = useLocalSearchParams<{ vehicle_id?: string }>();
  const router = useRouter();
  const { pageInset } = useResponsive();
  const { colors } = useTheme();
  const [type, setType] = useState<JobType>('service');
  const [performedOn, setPerformedOn] = useState(new Date().toISOString().slice(0, 10));
  const [mileage, setMileage] = useState('');
  const [reportedIssue, setReportedIssue] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const submit = async () => {
    const vid = Number(vehicle_id);
    if (!vid) {
      setError('Choose a vehicle before starting a job.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const job = await createJob({
        vehicle_id: vid,
        type,
        performed_on: performedOn,
        mileage: mileage ? Number(mileage) : undefined,
        reported_issue: reportedIssue || undefined,
        notes: notes || undefined,
      });
      router.replace(`/(app)/jobs/${job.id}`);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
      } else {
        setError('Could not start job.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Start job" subtitle="Creates a draft job on this vehicle." />
      <TextField label="Performed on (YYYY-MM-DD)" value={performedOn} onChangeText={setPerformedOn} />
      <TextField label="Mileage" value={mileage} onChangeText={setMileage} keyboardType="number-pad" />
      <Text style={{ color: colors.mutedText }}>Type: {type}</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TYPES.map((t) => (
          <Button
            key={t}
            label={t}
            variant={type === t ? 'primary' : 'secondary'}
            onPress={() => setType(t)}
            style={{ marginRight: 8 }}
          />
        ))}
      </ScrollView>
      <TextField label="Reported issue" value={reportedIssue} onChangeText={setReportedIssue} multiline />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      {Object.entries(fieldErr).map(([k, v]) => (
        <Text key={k} style={{ color: colors.error }}>
          {v}
        </Text>
      ))}
      <Button label="Start job" onPress={submit} loading={loading} />
    </ScrollView>
  );
}
