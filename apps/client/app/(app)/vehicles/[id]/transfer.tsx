import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { ApiError } from '@/src/api/client';
import type { Client } from '@/src/api/types';
import { transferVehicle } from '@/src/api/vehicles';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { ListGroup, Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { ClientPicker } from '@/src/features/records/RecordPicker';
import { ClientRow } from '@/src/features/records/rows';
import { useVehicle } from '@/src/features/vehicles/VehicleContext';
import { useGoBack } from '@/src/hooks/useGoBack';
import { errorMessage } from '@/src/utils/errors';
import { clientDisplayName } from '@/src/utils/format';
import { keepSearchText } from '@/src/utils/searchText';

export default function TransferVehicleScreen() {
  const { id, data: vehicle, error: loadError, retry, reload } = useVehicle();
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack(`/vehicles/${id}`);
  const [client, setClient] = useState<Client | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (!vehicle || !client) return;
    setSaving(true);
    setError(null);
    try {
      await transferVehicle(vehicle.id, { client_id: client.id, version: vehicle.version });
      await reload();
      toast.success(`${vehicle.plate_display} now belongs to ${clientDisplayName(client)}.`);
      goBack();
    } catch (e) {
      if (e instanceof ApiError && e.isVersionConflict) {
        await reload();
        setError('This vehicle was just changed by someone else. Check the current owner, then transfer again.');
      } else setError(errorMessage(e, 'The vehicle wasn’t transferred.'));
    } finally {
      setSaving(false);
    }
  };

  const plate = vehicle?.plate_display ?? 'Vehicle';
  return (
    <Screen
      width="form"
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={vehicle ? <FormFooter label="Transfer vehicle" onSave={submit} onCancel={goBack} saving={saving} disabled={!client} /> : undefined}
    >
      <ScreenHeader
        title={`Transfer ${plate}`}
        crumb="Transfer"
        subtitle="Past jobs stay with the owner at the time. Future reminders go to the new one."
        trail={[
          { label: 'Vehicles', href: '/vehicles' },
          { label: plate, href: `/vehicles/${id}` },
        ]}
      />
      {vehicle ? (
        <>
          {vehicle.client ? (
            <Section title="Current owner">
              <ListGroup>
                <ClientRow client={vehicle.client} />
              </ListGroup>
            </Section>
          ) : null}
          <Section title="New owner">
            <Panel>
              <ClientPicker
                label="Client"
                value={client}
                onChange={setClient}
                exclude={vehicle.client_id}
                onCreate={(hint) => router.push({ pathname: '/clients/new', params: { search: keepSearchText(hint) } })}
              />
            </Panel>
          </Section>
        </>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={retry} />
      ) : (
        <ListSkeleton rows={3} plate={false} />
      )}
    </Screen>
  );
}
