import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';

import { createClient } from '@/src/api/clients';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { checkClient, ClientFields, emptyClient } from '@/src/features/records/ClientFields';
import { optional, useForm } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { clientDisplayName } from '@/src/utils/format';
import { searchTextFor } from '@/src/utils/searchText';

/** What someone typed into search lands in the right field: a number, an email, or a name. */
function fromSearch(text: string | undefined) {
  const h = text?.trim() ?? '';
  if (!h) return emptyClient;
  if (h.includes('@')) return { ...emptyClient, email: h };
  if (/^[+\d][\d\s()-]{4,}$/.test(h)) return { ...emptyClient, phone: h };
  const [first, ...rest] = h.split(/\s+/);
  return rest.length ? { ...emptyClient, first_name: first, surname: rest.join(' ') } : { ...emptyClient, surname: first };
}

export default function NewClientScreen() {
  const { search, then } = useLocalSearchParams<{ search?: string; then?: string }>();
  const forVehicle = then === 'vehicle' || then === 'vehicle-for-job';
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack('/clients');
  const [saving, setSaving] = useState(false);
  const form = useForm(fromSearch(searchTextFor(search)));
  const { values, check, fail, error, dirty } = form;
  const { dialog, release } = useUnsavedChanges(dirty);

  const save = async () => {
    if (!check(checkClient(values))) return;
    setSaving(true);
    try {
      const client = await createClient({
        first_name: values.first_name.trim(),
        surname: values.surname.trim(),
        email: optional(values.email),
        phone: optional(values.phone),
        address: optional(values.address),
        notes: optional(values.notes),
        service_email_preference: values.service_emails ? 'enabled' : 'disabled',
      });
      toast.success(`${clientDisplayName(client)} added.`);
      release(() =>
        forVehicle
          ? router.dismissTo({
              pathname: '/vehicles/new',
              params: { client_id: String(client.id), ...(then === 'vehicle-for-job' ? { then: 'job' } : {}) },
            })
          : router.replace(`/clients/${client.id}`),
      );
    } catch (e) {
      fail(e, 'The client wasn’t saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={<FormFooter label={forVehicle ? 'Save and return to vehicle' : 'Save client'} onSave={save} onCancel={goBack} saving={saving} />}
    >
      <ScreenHeader title="Add client" trail={[{ label: 'Clients', href: '/clients' }]} />
      <ClientFields form={form} />
    </Screen>
  );
}
