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
import { useRequestKey } from '@/src/hooks/useRequestKey';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { focusFirstError } from '@/src/utils/focus';
import { clientDisplayName } from '@/src/utils/format';
import { keepSearchText, looksLikePlate } from '@/src/utils/searchText';

export default function NewJobScreen() {
  const { vehicle_id } = useLocalSearchParams<{ vehicle_id?: string }>();
  const router = useRouter();
  const goBack = useGoBack('/jobs');
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [vehicleError, setVehicleError] = useState<string | undefined>();
  const [saving, setSaving] = useState<'draft' | 'in_progress' | null>(null);
  const requestKey = useRequestKey();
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

  const save = async (status: 'draft' | 'in_progress') => {
    const ok = check(checkJob(values));
    setVehicleError(vehicle ? undefined : 'Choose the vehicle for this job.');
    if (!vehicle) focusFirstError();
    if (!ok || !vehicle) return;
    setSaving(status);
    try {
      const mileage = wholeNumber(values.mileage);
      const payload = {
        vehicle_id: vehicle.id,
        type: values.type,
        performed_on: values.performed_on,
        mileage,
        mileage_unit: mileage === undefined ? undefined : vehicle.odometer_unit,
        reported_issue: optional(values.reported_issue),
        status,
      };
      const job = await createJob(payload, requestKey(payload));
      release(() => router.replace(`/jobs/${job.id}`));
    } catch (e) {
      fail(e, status === 'draft' ? 'The draft wasn’t saved.' : 'The job wasn’t started.');
    } finally {
      setSaving(null);
    }
  };

  // Search results carry `active_job`; a loaded vehicle carries its jobs.
  const running = vehicle?.active_job ?? (vehicle?.work_jobs ? openJobOf(vehicle) : null);

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error || vehicleError ? <Notice tone="error">{error ?? vehicleError}</Notice> : undefined}
      footer={
        <FormFooter
          label="Start job"
          onSave={() => save('in_progress')}
          onCancel={goBack}
          saving={saving === 'in_progress'}
          other={{ label: 'Save as draft', onPress: () => save('draft'), saving: saving === 'draft' }}
        />
      }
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
            onCreate={(text) =>
              router.push({ pathname: '/vehicles/new', params: { then: 'job', ...(looksLikePlate(text) && { plate: keepSearchText(text) }) } })
            }
          />
          {vehicle?.client?.archived_at ? (
            <Notice
              tone="warning"
              title={`${clientDisplayName(vehicle.client)} is archived`}
              action={<TextLink label="Open client" href={`/clients/${vehicle.client.id}`} />}
            >
              This vehicle can’t have a new job until a manager restores them, or it’s transferred to someone else.
            </Notice>
          ) : null}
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
