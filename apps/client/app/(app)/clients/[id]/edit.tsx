import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { ApiError } from '@/src/api/client';
import { archiveClient, getClient, updateClient } from '@/src/api/clients';
import type { Client } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { checkClient, ClientFields, clientValues, emptyClient } from '@/src/features/records/ClientFields';
import { conflictMessage, nullable, useForm } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { errorMessage } from '@/src/utils/errors';
import { clientDisplayName } from '@/src/utils/format';

export default function EditClientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientId = Number(id);
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack(`/clients/${id}`);
  const [client, setClient] = useState<Client | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const form = useForm(emptyClient);
  const { values, reset, merge, check, fail, error, setError, dirty } = form;
  const { dialog, release } = useUnsavedChanges(dirty);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const c = await getClient(clientId);
      setClient(c);
      reset(clientValues(c));
    } catch (e) {
      setLoadError(errorMessage(e, 'This client didn’t load.'));
    }
  }, [clientId, reset]);

  useEffect(() => {
    load();
  }, [load]);

  const conflict = async () => {
    try {
      const c = await getClient(clientId);
      setClient(c);
      setError(conflictMessage('client', merge(clientValues(c))));
    } catch (e) {
      fail(e, 'Someone else changed this client, and their version didn’t load.');
    }
  };

  const save = async () => {
    if (!client || !check(checkClient(values))) return;
    setSaving(true);
    try {
      await updateClient(clientId, {
        first_name: values.first_name.trim(),
        surname: values.surname.trim(),
        email: nullable(values.email),
        phone: nullable(values.phone),
        address: nullable(values.address),
        notes: nullable(values.notes),
        service_email_preference: values.service_emails ? 'enabled' : 'disabled',
        version: client.version,
      });
      toast.success('Client updated.');
      release(goBack);
    } catch (e) {
      if (e instanceof ApiError && e.isVersionConflict) await conflict();
      else fail(e, 'The changes weren’t saved.');
    } finally {
      setSaving(false);
    }
  };

  const archive = async () => {
    if (!client) return;
    setArchiving(true);
    try {
      await archiveClient(clientId, client.version);
      toast.success(`${clientDisplayName(client)} archived.`);
      release(() => router.replace('/clients'));
    } catch (e) {
      if (e instanceof ApiError && e.isVersionConflict) await conflict();
      else setError(errorMessage(e, 'The client wasn’t archived.'));
    } finally {
      setArchiving(false);
      setConfirming(false);
    }
  };

  const name = client ? clientDisplayName(client) : 'Client';
  return (
    <Screen
      width="form"
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={client ? <FormFooter label="Save changes" onSave={save} onCancel={goBack} saving={saving} disabled={!dirty} /> : undefined}
      overlay={
        <>
          {dialog}
          <ConfirmDialog
            visible={confirming}
            title={`Archive ${name}?`}
            message="They leave search and lists, get no more reminders, and can’t be given new jobs or vehicles. Their history is kept, and a manager can restore them."
            confirmLabel="Archive"
            destructive
            loading={archiving}
            onCancel={() => setConfirming(false)}
            onConfirm={archive}
          />
        </>
      }
    >
      <ScreenHeader
        title={`Edit ${name}`}
        crumb="Edit"
        trail={[
          { label: 'Clients', href: '/clients' },
          { label: name, href: `/clients/${id}` },
        ]}
      />
      {client ? (
        <>
          <ClientFields form={form} />
          {client.archived_at ? null : (
            <Section title="Archive">
              <Panel>
                <Txt variant="secondary" tone="muted">
                  For clients who no longer use the garage. Their history is kept, and a manager can restore them.
                </Txt>
                <Button label="Archive client" variant="dangerGhost" onPress={() => setConfirming(true)} style={{ alignSelf: 'flex-start', marginLeft: -16 }} />
              </Panel>
            </Section>
          )}
        </>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={load} />
      ) : (
        <ListSkeleton rows={6} plate={false} />
      )}
    </Screen>
  );
}
