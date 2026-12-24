import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { createJob } from '@/src/api/jobs';
import type { Vehicle } from '@/src/api/types';
import { getVehicle } from '@/src/api/vehicles';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { Notice } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { checkJob, emptyJob, JobFields } from '@/src/features/jobs/JobFields';
import { VehiclePicker } from '@/src/features/records/RecordPicker';
import { openJobOf } from '@/src/features/vehicles/VehicleFrame';
import { optional, useForm, wholeNumber } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';

export default function NewJobScreen() {
  const { vehicle_id } = useLocalSearchParams<{ vehicle_id?: string }>();
  const router = useRouter();
  const goBack = useGoBack('/jobs');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [vehicleError, setVehicleError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const form = useForm(emptyJob());
  const { values, check, fail, error, dirty } = form;
  const { dialog, release } = useUnsavedChanges(dirty);

  useEffect(() => {
    const id = Number(vehicle_id);
    if (!id) return;
    getVehicle(id)
      .then((v) => {
        setVehicle(v);
        setVehicleError(undefined);
      })
      .catch(() => {});
  }, [vehicle_id]);

  const save = async () => {
    const ok = check(checkJob(values));
    setVehicleError(vehicle ? undefined : 'Choose the vehicle for this job.');
    if (!ok || !vehicle) return;
    setSaving(true);
    try {
      const mileage = wholeNumber(values.mileage);
      const job = await createJob({
        vehicle_id: vehicle.id,
        type: values.type,
        performed_on: values.performed_on,
        mileage,
        mileage_unit: mileage === undefined ? undefined : vehicle.odometer_unit,
        reported_issue: optional(values.reported_issue),
      });
      release(() => router.replace(`/jobs/${job.id}`));
    } catch (e) {
      fail(e, 'The job wasn’t started.');
    } finally {
      setSaving(false);
    }
  };

  // Search results carry `active_job`; a loaded vehicle carries its jobs.
  const running = vehicle?.active_job ?? (vehicle?.work_jobs ? openJobOf(vehicle) : null);

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error || vehicleError ? <Notice tone="error">{error ?? vehicleError}</Notice> : undefined}
      footer={<FormFooter label="Start job" onSave={save} onCancel={goBack} saving={saving} />}
    >
      <ScreenHeader title="New job" trail={[{ label: 'Jobs', href: '/jobs' }]} />
      <Section title="Vehicle">
        <Panel>
          <VehiclePicker
            label="Find by plate"
            required
            value={vehicle}
            onChange={(v) => {
              setVehicle(v);
              setVehicleError(undefined);
            }}
            error={vehicleError}
            // On top of this form, which stays as it is. Saving comes back here with `vehicle_id`.
            onCreate={(plate) => router.push({ pathname: '/vehicles/new', params: { plate: plate.toUpperCase(), then: 'job' } })}
          />
          {running ? (
            <Notice
              tone="warning"
              title={running.status === 'in_progress' ? 'A job is already in progress on this vehicle' : 'This vehicle has a draft job'}
              action={<TextLink label="Open it" href={`/jobs/${running.id}`} />}
            />
          ) : null}
        </Panel>
      </Section>
      <Section title="Job">
        <Panel>
          <JobFields form={form} unit={vehicle?.odometer_unit ?? 'km'} lastReading={vehicle?.odometer_value} />
        </Panel>
      </Section>
    </Screen>
  );
}
