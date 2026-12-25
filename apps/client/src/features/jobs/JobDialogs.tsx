import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import type { WorkJob } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog, Dialog } from '@/src/components/ui/ConfirmDialog';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { checkJob, JobFields, type JobValues } from '@/src/features/jobs/JobFields';
import { conflictMessage, useForm } from '@/src/hooks/useForm';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { spacing } from '@/src/theme/tokens';
import { focusFirstError } from '@/src/utils/focus';

const valuesOf = (job: WorkJob): JobValues => ({
  type: job.type,
  performed_on: job.performed_on.slice(0, 10),
  mileage: job.mileage != null ? String(job.mileage) : '',
  reported_issue: job.reported_issue ?? '',
});

export function EditJobDialog({
  job,
  visible,
  saving,
  error,
  onClose,
  onSave,
}: {
  job: WorkJob;
  visible: boolean;
  saving: boolean;
  /** Why the last save failed. Shown here because a toast would sit behind the dialog. */
  error: string | null;
  onClose: () => void;
  onSave: (values: JobValues) => void;
}) {
  const { isMobile } = useResponsive();
  const form = useForm(valuesOf(job));
  const { reset, merge, check, setError, values, dirty } = form;
  const { dialog, leave } = useUnsavedChanges(visible && dirty);
  const close = () => leave(onClose);

  useEffect(() => {
    if (visible) reset(valuesOf(job));
    // Only when it opens: a background refresh must not wipe what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  // Someone else changed the details while this was open: show theirs beside what was typed.
  const saved = JSON.stringify(valuesOf(job));
  const seen = useRef(saved);
  useEffect(() => {
    if (saving) return;
    if (visible && saved !== seen.current) setError(conflictMessage('job', merge(JSON.parse(saved) as JobValues)));
    seen.current = saved;
  }, [merge, saved, saving, setError, visible]);

  const notice = form.error ?? error;
  const save = <Button key="save" label="Save details" onPress={() => check(checkJob(values)) && onSave(values)} loading={saving} block={isMobile} />;
  const cancel = <Button key="cancel" label="Cancel" variant="secondary" onPress={close} block={isMobile} />;
  return (
    <Dialog visible={visible} title="Job details" onClose={close} footer={isMobile ? [save, cancel] : [cancel, save]}>
      <View style={styles.fields}>
        <JobFields form={form} unit={job.mileage_unit ?? job.vehicle?.odometer_unit ?? 'km'} lastReading={job.vehicle?.odometer_value} />
      </View>
      {notice ? <Notice tone="error">{notice}</Notice> : null}
      {dialog}
    </Dialog>
  );
}

export function CancelJobDialog({
  visible,
  busy,
  error,
  onClose,
  onConfirm,
}: {
  visible: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (reason: string) => void;
}) {
  const [reason, setReason] = useState('');
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (visible) setAsked(false);
  }, [visible]);
  const confirm = () => {
    setAsked(true);
    if (reason.trim()) onConfirm(reason.trim());
    else focusFirstError();
  };
  return (
    <ConfirmDialog
      visible={visible}
      title="Cancel this job?"
      message="It stays in the vehicle’s history as cancelled and can’t be reopened."
      confirmLabel="Cancel job"
      cancelLabel="Keep job"
      destructive
      loading={busy}
      onCancel={onClose}
      onConfirm={confirm}
    >
      <TextField
        label="Reason"
        required
        value={reason}
        onChangeText={setReason}
        placeholder="Client didn’t bring the car"
        error={asked && !reason.trim() ? 'Say why, for whoever reads the history later.' : undefined}
      />
      {error ? <Notice tone="error">{error}</Notice> : null}
    </ConfirmDialog>
  );
}

const styles = StyleSheet.create({
  fields: { gap: spacing.lg },
});
