import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { getClient } from '@/src/api/clients';
import type { Client } from '@/src/api/types';
import { createVehicle } from '@/src/api/vehicles';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { ClientPicker } from '@/src/features/records/RecordPicker';
import { checkVehicle, createPayload, emptyVehicle, vehicleAlias, VehicleFields } from '@/src/features/vehicles/VehicleFields';
import { useForm } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { keepSearchText } from '@/src/utils/searchText';

export default function NewVehicleScreen() {
  const { client_id, plate, then } = useLocalSearchParams<{ client_id?: string; plate?: string; then?: string }>();
  const forJob = then === 'job';
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack('/vehicles');
  const [client, setClient] = useState<Client | null>(null);
  const [clientError, setClientError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const form = useForm({ ...emptyVehicle, plate: plate ?? '' });
  const { values, check, fail, error, dirty } = form;
  const { dialog, release } = useUnsavedChanges(dirty);

  // Arriving from a client, or back from adding one: fill in the owner. If that fails, the picker still works.
  useEffect(() => {
    const id = Number(client_id);
    if (!id) return;
    getClient(id)
      .then((c) => {
        setClient(c);
        setClientError(undefined);
      })
      .catch(() => {});
  }, [client_id]);

  const save = async () => {
    const ok = check(checkVehicle(values));
    setClientError(client ? undefined : 'Choose who owns this vehicle.');
    if (!ok || !client) return;
    setSaving(true);
    try {
      const vehicle = await createVehicle({ client_id: client.id, ...createPayload(values) });
      toast.success(`${vehicle.plate_display} added.`);
      release(() =>
        forJob
          ? router.dismissTo({ pathname: '/jobs/new', params: { vehicle_id: String(vehicle.id) } })
          : router.replace(`/vehicles/${vehicle.id}`),
      );
    } catch (e) {
      fail(e, 'The vehicle wasn’t saved.', vehicleAlias);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error || clientError ? <Notice tone="error">{error ?? clientError}</Notice> : undefined}
      footer={<FormFooter label={forJob ? 'Save and return to job' : 'Save vehicle'} onSave={save} onCancel={goBack} saving={saving} />}
    >
      <ScreenHeader title="Add vehicle" trail={[{ label: 'Vehicles', href: '/vehicles' }]} />
      <Section title="Owner">
        <Panel>
          <ClientPicker
            label="Client"
            required
            value={client}
            onChange={(c) => {
              setClient(c);
              setClientError(undefined);
            }}
            error={clientError}
            onCreate={(hint) =>
              router.push({
                pathname: '/clients/new',
                params: { search: keepSearchText(hint), then: forJob ? 'vehicle-for-job' : 'vehicle' },
              })
            }
          />
        </Panel>
      </Section>
      <VehicleFields form={form} unit="km" />
    </Screen>
  );
}
