import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';

import { getClient } from '@/src/api/clients';
import type { Client, Vehicle } from '@/src/api/types';
import { createVehicle } from '@/src/api/vehicles';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { DuplicateNotice, type Duplicates, duplicatesIn, OpenTaken, plateTakenIn, type TakenPlate } from '@/src/features/records/DuplicateNotice';
import { ClientPicker } from '@/src/features/records/RecordPicker';
import { checkVehicle, createPayload, emptyVehicle, vehicleAlias, VehicleFields } from '@/src/features/vehicles/VehicleFields';
import { useForm } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useRequestKey } from '@/src/hooks/useRequestKey';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { focusFirstError } from '@/src/utils/focus';
import { clientDisplayName, vehicleTitle } from '@/src/utils/format';
import { keepSearchText, searchTextFor } from '@/src/utils/searchText';

export default function NewVehicleScreen() {
  // `plate` is a key for text kept in memory: what people type into a search stays out of the address.
  const { client_id, plate, then } = useLocalSearchParams<{ client_id?: string; plate?: string; then?: string }>();
  const forJob = then === 'job';
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack('/vehicles');
  const [client, setClient] = useState<Client | null>(null);
  const [clientError, setClientError] = useState<string | undefined>();
  const [saving, setSaving] = useState(false);
  const form = useForm({ ...emptyVehicle, plate: searchTextFor(plate)?.trim().toUpperCase() ?? '' });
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

  // Warned about this VIN already: saving again means it really is a second vehicle.
  const [warned, setWarned] = useState<(Duplicates<Vehicle> & { vin: string }) | null>(null);
  const duplicates = warned?.vin === values.vin ? warned : null;
  const [taken, setTaken] = useState<TakenPlate | null>(null);
  const requestKey = useRequestKey();

  const finish = (vehicle: Vehicle) =>
    release(() =>
      forJob
        ? router.dismissTo({ pathname: '/jobs/new', params: { vehicle_id: String(vehicle.id) } })
        : router.replace(`/vehicles/${vehicle.id}`),
    );

  const save = async () => {
    const ok = check(checkVehicle(values));
    setClientError(client ? undefined : 'Choose who owns this vehicle.');
    if (!client) focusFirstError();
    if (!ok || !client) return;
    setSaving(true);
    setTaken(null);
    try {
      const payload = { client_id: client.id, ...createPayload(values), ...(duplicates && { accept_duplicate: true }) };
      const { vehicle, warning } = await createVehicle(payload, requestKey(payload));
      toast.success([`${vehicle.plate_display} added.`, warning].filter(Boolean).join(' '));
      finish(vehicle);
    } catch (e) {
      const found = duplicatesIn<Vehicle>(e);
      if (found) setWarned({ ...found, vin: values.vin });
      else {
        setTaken(plateTakenIn(e));
        fail(e, 'The vehicle wasn’t saved.', vehicleAlias);
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={
        error || clientError ? (
          <Notice tone="error" action={error && taken ? <OpenTaken vehicle={taken} /> : undefined}>
            {error ?? clientError}
          </Notice>
        ) : duplicates ? (
          <DuplicateNotice
            found={duplicates}
            labelOf={(v) => [vehicleTitle(v), v.client && clientDisplayName(v.client)].filter(Boolean).join(', ')}
            hrefOf={(v) => `/vehicles/${v.id}`}
            onUse={forJob ? finish : undefined}
            useLabel={(v) => `Use ${v.plate_display}`}
          />
        ) : undefined
      }
      footer={<FormFooter label={duplicates ? 'Save anyway' : forJob ? 'Save and return to job' : 'Save vehicle'} onSave={save} onCancel={goBack} saving={saving} />}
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
