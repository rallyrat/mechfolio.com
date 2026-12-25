import React from 'react';

import type { JobType, OdometerUnit } from '@/src/api/types';
import { DateField } from '@/src/components/ui/DateField';
import { SegmentedControl } from '@/src/components/ui/SegmentedControl';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { NOT_WHOLE, type useForm, wholeNumber } from '@/src/hooks/useForm';
import { formatDistance, todayIso } from '@/src/utils/format';

export const JOB_TYPES: { value: JobType; label: string }[] = [
  { value: 'service', label: 'Service' },
  { value: 'repair', label: 'Repair' },
  { value: 'inspection', label: 'Inspect' },
  { value: 'other', label: 'Other' },
];

export type JobValues = { type: JobType; performed_on: string; mileage: string; reported_issue: string };

export const emptyJob = (): JobValues => ({ type: 'service', performed_on: todayIso(), mileage: '', reported_issue: '' });

export function checkJob(v: JobValues): Partial<Record<keyof JobValues, string>> {
  return {
    performed_on: v.performed_on ? undefined : 'Choose a date.',
    mileage: Number.isNaN(wholeNumber(v.mileage)) ? NOT_WHOLE : undefined,
  };
}

type Form = Pick<ReturnType<typeof useForm<JobValues>>, 'values' | 'set' | 'errors'>;

export function JobFields({
  form: { values, set, errors },
  unit,
  lastReading,
}: {
  form: Form;
  unit: OdometerUnit;
  lastReading?: number;
}) {
  return (
    <>
      <SegmentedControl label="Type of job" showLabel options={JOB_TYPES} value={values.type} onChange={set('type')} />
      <DateField label="Date" required value={values.performed_on} onChange={set('performed_on')} error={errors.performed_on} />
      {values.performed_on > todayIso() ? (
        <Notice tone="warning" title="This date is in the future">
          You can save the job, but it can’t be completed before that day.
        </Notice>
      ) : null}
      <TextField
        label="Mileage"
        value={values.mileage}
        onChangeText={set('mileage')}
        keyboardType="number-pad"
        inputMode="numeric"
        suffix={unit}
        error={errors.mileage}
        hint={lastReading ? `Last reading ${formatDistance(lastReading, unit)}` : undefined}
      />
      <TextField
        label="Reported issue"
        value={values.reported_issue}
        onChangeText={set('reported_issue')}
        multiline
        placeholder="What the client told you"
        error={errors.reported_issue}
      />
    </>
  );
}
