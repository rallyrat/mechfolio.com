import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Linking } from 'react-native';

import { ApiError } from '@/src/api/client';
import { getClient, restoreClient } from '@/src/api/clients';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { EnvelopeSimpleIcon, PencilSimpleIcon, PhoneIcon, PlusIcon } from '@/src/components/ui/icons';
import { DetailList, ListGroup, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useToast } from '@/src/components/ui/Toast';
import { VehicleRow } from '@/src/features/records/rows';
import { useResource } from '@/src/hooks/useResource';
import { errorMessage } from '@/src/utils/errors';
import { clientDisplayName } from '@/src/utils/format';

const TRAIL = [{ label: 'Clients', href: '/clients' }];

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { isDeveloper } = useAuth();
  const toast = useToast();
  const [restoring, setRestoring] = useState(false);
  const { data: client, error, retry, reload, refresh, refreshing } = useResource(
    () => getClient(Number(id)),
    [id],
    'This client didn’t load.',
  );

  if (!client) {
    return (
      <Screen>
        <ScreenHeader title="Client" trail={TRAIL} />
        {error ? <ErrorState message={error} onRetry={retry} /> : <ListSkeleton rows={4} plate={false} />}
      </Screen>
    );
  }

  const addVehicle = () => router.push({ pathname: '/vehicles/new', params: { client_id: String(client.id) } });
  const restore = async () => {
    setRestoring(true);
    try {
      await restoreClient(client.id, client.version);
      toast.success(`${clientDisplayName(client)} is back in your clients.`);
    } catch (e) {
      const changed = e instanceof ApiError && e.isVersionConflict;
      toast.error(changed ? 'Someone else just changed this client. Check it, then restore.' : errorMessage(e, 'The client wasn’t restored.'));
    }
    await reload();
    setRestoring(false);
  };
  const archived = !!client.archived_at;
  const vehicles = client.vehicles ?? [];
  const reminders = archived
    ? 'Off while archived'
    : !client.email
    ? 'Off. No email address'
    : client.service_email_preference === 'disabled'
      ? 'Off'
      : 'On';

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <ScreenHeader
        title={clientDisplayName(client)}
        trail={TRAIL}
        badge={archived ? <StatusBadge kind="custom" tone="muted" label="Archived" /> : undefined}
        actions={
          <>
            {client.phone ? (
              <Button label="Call" icon={PhoneIcon} variant="secondary" onPress={() => Linking.openURL(`tel:${client.phone?.replace(/[^\d+]/g, '')}`)} />
            ) : null}
            {client.email ? (
              <Button label="Email" icon={EnvelopeSimpleIcon} variant="secondary" onPress={() => Linking.openURL(`mailto:${client.email}`)} />
            ) : null}
            <Button label="Edit" icon={PencilSimpleIcon} variant="secondary" onPress={() => router.push(`/clients/${client.id}/edit`)} />
          </>
        }
      />
      {archived ? (
        <Notice
          tone="info"
          title="This client is archived"
          action={isDeveloper ? <Button label="Restore client" variant="secondary" onPress={restore} loading={restoring} /> : undefined}
        >
          {`No reminders are sent, and they can’t be given new jobs or vehicles.${isDeveloper ? '' : ' A manager can restore them.'}`}
        </Notice>
      ) : null}
      <Section
        title="Vehicles"
        action={vehicles.length && !archived ? <Button label="Add vehicle" icon={PlusIcon} variant="ghost" inline onPress={addVehicle} /> : undefined}
      >
        {vehicles.length ? (
          <ListGroup>
            {vehicles.map((v) => (
              <VehicleRow key={v.id} vehicle={v} owner={false} href={`/vehicles/${v.id}`} />
            ))}
          </ListGroup>
        ) : archived ? (
          <EmptyState title="No vehicles" />
        ) : (
          <EmptyState title="No vehicles yet" message="Add the first vehicle to start its service history." action={<Button label="Add vehicle" icon={PlusIcon} onPress={addVehicle} />} />
        )}
      </Section>
      <Section title="Details">
        <DetailList
          items={[
            { label: 'Phone', value: client.phone ?? 'Not given' },
            { label: 'Email', value: client.email ?? 'Not given' },
            ...(client.address ? [{ label: 'Address', value: client.address }] : []),
            { label: 'Reminders', value: reminders },
            ...(client.notes ? [{ label: 'Notes', value: client.notes }] : []),
          ]}
        />
      </Section>
    </Screen>
  );
}
