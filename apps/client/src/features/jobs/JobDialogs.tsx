import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet } from 'react-native';

import type { WorkJob } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog, Dialog } from '@/src/components/ui/ConfirmDialog';
import { TextField } from '@/src/components/ui/TextField';
import { checkJob, JobFields, type JobValues } from '@/src/features/jobs/JobFields';
import { useForm } from '@/src/hooks/useForm';
import { useResponsive } from '@/src/hooks/useResponsive';
import { spacing } from '@/src/theme/tokens';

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
  onClose,
  onSave,
}: {
  job: WorkJob;
  visible: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (values: JobValues) => void;
}) {
  const { height, isMobile } = useResponsive();
  const form = useForm(valuesOf(job));
  const { reset, check, values } = form;

  useEffect(() => {
    if (visible) reset(valuesOf(job));
    // Only when it opens: a background refresh must not wipe what is being typed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible]);

  const save = <Button key="save" label="Save details" onPress={() => check(checkJob(values)) && onSave(values)} loading={saving} block={isMobile} />;
  const cancel = <Button key="cancel" label="Cancel" variant="secondary" onPress={onClose} block={isMobile} />;
  return (
    <Dialog visible={visible} title="Job details" onClose={onClose} footer={isMobile ? [save, cancel] : [cancel, save]}>
      <ScrollView style={{ maxHeight: height * 0.55 }} contentContainerStyle={styles.fields} keyboardShouldPersistTaps="handled">
        <JobFields form={form} unit={job.mileage_unit ?? job.vehicle?.odometer_unit ?? 'km'} lastReading={job.vehicle?.odometer_value} />
      </ScrollView>
    </Dialog>
  );
}

export function CancelJobDialog({ visible, busy, onClose, onConfirm }: { visible: boolean; busy: boolean; onClose: () => void; onConfirm: (reason: string) => void }) {
  const [reason, setReason] = useState('');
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
      onConfirm={() => onConfirm(reason.trim())}
    >
      <TextField label="Reason" value={reason} onChangeText={setReason} placeholder="Client didn’t bring the car" />
    </ConfirmDialog>
  );
}

const styles = StyleSheet.create({
  // Room for focus rings, which a scroll area would otherwise clip.
  fields: { gap: spacing.lg, padding: 2 },
});
