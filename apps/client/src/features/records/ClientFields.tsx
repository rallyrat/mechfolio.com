import React from 'react';

import type { Client } from '@/src/api/types';
import { FieldRow } from '@/src/components/ui/FieldRow';
import { Panel, Section } from '@/src/components/ui/List';
import { TextField } from '@/src/components/ui/TextField';
import { ToggleRow } from '@/src/components/ui/ToggleRow';
import { isEmail, type useForm } from '@/src/hooks/useForm';

export const emptyClient = {
  first_name: '',
  surname: '',
  phone: '',
  email: '',
  address: '',
  notes: '',
  service_emails: true,
};
export type ClientValues = typeof emptyClient;

export function clientValues(c: Client): ClientValues {
  return {
    first_name: c.first_name,
    surname: c.surname,
    phone: c.phone ?? '',
    email: c.email ?? '',
    address: c.address ?? '',
    notes: c.notes ?? '',
    service_emails: c.service_email_preference !== 'disabled',
  };
}

export function checkClient(v: ClientValues): Partial<Record<keyof ClientValues, string>> {
  const email = v.email.trim();
  return {
    first_name: v.first_name.trim() ? undefined : 'Enter a first name.',
    surname: v.surname.trim() ? undefined : 'Enter a surname.',
    phone: v.phone.trim() || email ? undefined : 'Enter a phone number or an email.',
    email: !email || isEmail(email) ? undefined : 'Enter a complete email, like name@example.com.',
  };
}

type Form = Pick<ReturnType<typeof useForm<ClientValues>>, 'values' | 'set' | 'errors'>;

export function ClientFields({ form: { values, set, errors } }: { form: Form }) {
  const hasEmail = values.email.trim().length > 0;
  return (
    <>
      <Section title="Name">
        <Panel>
          <FieldRow>
            <TextField label="First name" required value={values.first_name} onChangeText={set('first_name')} autoCapitalize="words" autoComplete="off" error={errors.first_name} />
            <TextField label="Surname" required value={values.surname} onChangeText={set('surname')} autoCapitalize="words" autoComplete="off" error={errors.surname} />
          </FieldRow>
        </Panel>
      </Section>
      <Section title="Contact">
        <Panel>
          <TextField label="Phone" value={values.phone} onChangeText={set('phone')} keyboardType="phone-pad" inputMode="tel" autoComplete="off" error={errors.phone} hint="A phone number or an email is required." />
          <TextField
            label="Email"
            value={values.email}
            onChangeText={set('email')}
            keyboardType="email-address"
            inputMode="email"
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            error={errors.email}
            hint="Needed for service reminders."
          />
          <ToggleRow
            label="Send service reminders"
            hint={errors.service_emails ?? (hasEmail ? 'An email before each service is due.' : 'Add an email to use reminders.')}
            value={hasEmail && values.service_emails}
            onChange={set('service_emails')}
            disabled={!hasEmail}
          />
        </Panel>
      </Section>
      <Section title="Other">
        <Panel>
          <TextField label="Address" value={values.address} onChangeText={set('address')} multiline autoComplete="off" error={errors.address} />
          <TextField label="Notes" value={values.notes} onChangeText={set('notes')} multiline hint="Only staff see this." error={errors.notes} />
        </Panel>
      </Section>
    </>
  );
}
