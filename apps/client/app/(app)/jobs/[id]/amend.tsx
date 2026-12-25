import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { amendJob, getJob } from '@/src/api/jobs';
import { useAuth } from '@/src/auth/AuthContext';
import { DateField } from '@/src/components/ui/DateField';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { NOT_WHOLE, useForm, wholeNumber } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useResource } from '@/src/hooks/useResource';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { formatDate, jobTypeLabel, todayIso, vehicleTitle } from '@/src/utils/format';

const EMPTY = { reason: '', performed_on: '', mileage: '', notes: '' };

export default function AmendJobScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const toast = useToast();
  const goBack = useGoBack(`/jobs/${id}`);
  const { isDeveloper } = useAuth();
  const { data: job, error: loadError, retry } = useResource(() => getJob(jobId), [jobId], 'This job didn’t load.');
  const [saving, setSaving] = useState(false);
  const { values, set, reset, errors, error, check, fail, dirty } = useForm(EMPTY);
  const { dialog, release } = useUnsavedChanges(dirty);

  const loaded = job?.id;
  useEffect(() => {
    if (!job) return;
    reset({
      reason: '',
      performed_on: job.performed_on.slice(0, 10),
      mileage: job.mileage != null ? String(job.mileage) : '',
      notes: job.notes ?? '',
    });
    // Once per job, so a refresh never wipes what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loaded]);

  const save = async () => {
    if (!job) return;
    const mileage = wholeNumber(values.mileage);
    const ok = check({
      reason: values.reason.trim().length < 3 ? 'Say what is being corrected and why.' : undefined,
      mileage: Number.isNaN(mileage) ? NOT_WHOLE : undefined,
      performed_on: values.performed_on > todayIso() ? 'Enter the date the work was done. This one is in the future.' : undefined,
    });
    if (!ok) return;
    setSaving(true);
    try {
      // Only what changed, so a corrected note never touches the odometer or the next service.
      await amendJob(job.id, {
        reason: values.reason.trim(),
        ...(values.notes !== (job.notes ?? '') ? { notes: values.notes } : null),
        ...(mileage !== undefined && mileage !== job.mileage ? { mileage } : null),
        ...(values.performed_on !== job.performed_on.slice(0, 10) ? { performed_on: values.performed_on } : null),
      });
      toast.success('Record amended.');
      release(goBack);
    } catch (e) {
      fail(e, 'The record wasn’t amended.');
    } finally {
      setSaving(false);
    }
  };

  const trail = [
    { label: 'Jobs', href: '/jobs' },
    { label: job ? jobTypeLabel(job.type) : 'Job', href: `/jobs/${id}` },
  ];
  if (!isDeveloper || !job) {
    return (
      <Screen width="form">
        <ScreenHeader title="Amend record" trail={trail} />
        {!isDeveloper ? (
          <ErrorState title="You can’t amend this record" message="Only a garage manager can correct completed jobs." />
        ) : loadError ? (
          <ErrorState message={loadError} onRetry={retry} />
        ) : (
          <ListSkeleton rows={4} plate={false} />
        )}
      </Screen>
    );
  }

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={<FormFooter label="Save amendment" onSave={save} onCancel={goBack} saving={saving} disabled={!dirty} />}
    >
      <ScreenHeader
        title="Amend record"
        subtitle={job.vehicle ? `${vehicleTitle(job.vehicle)}, ${formatDate(job.performed_on)}` : undefined}
        trail={trail}
      />
      <Section title="Reason">
        <Panel>
          <TextField
            label="What are you correcting?"
            required
            value={values.reason}
            onChangeText={set('reason')}
            multiline
            placeholder="Mileage was typed with an extra zero"
            hint="Your name and this reason are kept in the audit log."
            error={errors.reason}
          />
        </Panel>
      </Section>
      <Section title="Correct values">
        <Panel>
          <DateField label="Date" value={values.performed_on} onChange={set('performed_on')} error={errors.performed_on} />
          <TextField
            label="Mileage"
            value={values.mileage}
            onChangeText={set('mileage')}
            keyboardType="number-pad"
            inputMode="numeric"
            suffix={job.mileage_unit ?? 'km'}
            error={errors.mileage}
            hint="The vehicle’s odometer follows if this is its latest reading."
          />
          <TextField label="Notes" value={values.notes} onChangeText={set('notes')} multiline error={errors.notes} />
        </Panel>
      </Section>
    </Screen>
  );
}
