import React, { useCallback, useEffect, useState } from 'react';

import { getGarageSettings, updateGarageSettings } from '@/src/api/admin';
import { ApiError } from '@/src/api/client';
import type { GarageSettings, OdometerUnit } from '@/src/api/types';
import { FieldRow } from '@/src/components/ui/FieldRow';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { ToggleRow } from '@/src/components/ui/ToggleRow';
import { EmailsOffNotice } from '@/src/features/records/EmailsOffNotice';
import { isEmail, nullable, useForm, wholeNumber } from '@/src/hooks/useForm';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { errorMessage } from '@/src/utils/errors';

const EMPTY = {
  garage_name: '',
  address: '',
  phone: '',
  email: '',
  interval: '',
  lead: '',
  copy: false,
  copy_email: '',
  unit: 'km' as OdometerUnit,
  vin_override: false,
};

const valuesOf = (s: GarageSettings): typeof EMPTY => ({
  garage_name: s.garage_name,
  address: s.address ?? '',
  phone: s.phone ?? '',
  email: s.email ?? '',
  interval: String(s.default_service_interval_months),
  lead: String(s.reminder_lead_days),
  copy: s.reminder_copy_enabled,
  copy_email: s.reminder_copy_email ?? '',
  unit: s.odometer_unit,
  vin_override: s.vin_override_enabled,
});

const within = (n: number | undefined, min: number, max: number) => n !== undefined && n >= min && n <= max;

export default function GarageSettingsScreen() {
  const toast = useToast();
  const [settings, setSettings] = useState<GarageSettings | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const { values, set, reset, errors, error, setError, check, fail, dirty } = useForm(EMPTY);
  const { dialog } = useUnsavedChanges(dirty);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const s = await getGarageSettings();
      setSettings(s);
      reset(valuesOf(s));
    } catch (e) {
      setLoadError(errorMessage(e, 'Settings didn’t load.'));
    }
  }, [reset]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!settings) return;
    const interval = wholeNumber(values.interval);
    const lead = wholeNumber(values.lead);
    const ok = check({
      garage_name: values.garage_name.trim() ? undefined : 'Enter the garage name.',
      email: !values.email.trim() || isEmail(values.email) ? undefined : 'Enter a complete email.',
      interval: within(interval, 1, 60) ? undefined : 'Between 1 and 60 months.',
      lead: within(lead, 0, 180) ? undefined : 'Between 0 and 180 days.',
      copy_email: !values.copy || isEmail(values.copy_email) ? undefined : 'Enter where copies should go.',
    });
    if (!ok) return;
    setSaving(true);
    try {
      const updated = await updateGarageSettings({
        garage_name: values.garage_name.trim(),
        address: nullable(values.address),
        phone: nullable(values.phone),
        email: nullable(values.email),
        reminder_copy_enabled: values.copy,
        reminder_copy_email: nullable(values.copy_email),
        default_service_interval_months: interval,
        reminder_lead_days: lead,
        odometer_unit: values.unit,
        vin_override_enabled: values.vin_override,
        version: settings.version,
      });
      setSettings(updated);
      reset(valuesOf(updated));
      toast.success('Settings saved.');
    } catch (e) {
      if (e instanceof ApiError && e.isVersionConflict) {
        await load();
        setError('Someone else changed the settings. Their version is shown now; make your changes again.');
      } else {
        fail(e, 'Settings weren’t saved.', {
          default_service_interval_months: 'interval',
          reminder_lead_days: 'lead',
          reminder_copy_email: 'copy_email',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error ? <Notice tone="error">{error}</Notice> : undefined}
      footer={
        settings && dirty ? (
          <FormFooter
            label="Save settings"
            onSave={save}
            onCancel={() => reset(valuesOf(settings))}
            saving={saving}
          />
        ) : undefined
      }
    >
      <ScreenHeader title="Garage settings" trail={[{ label: 'More', href: '/more' }]} />
      {settings ? (
        <>
          <Section title="Garage">
            <Panel>
              <TextField label="Garage name" required value={values.garage_name} onChangeText={set('garage_name')} error={errors.garage_name} />
              <TextField label="Phone" hint="Clients see this in reminder emails." value={values.phone} onChangeText={set('phone')} keyboardType="phone-pad" inputMode="tel" error={errors.phone} />
              <TextField label="Email" value={values.email} onChangeText={set('email')} keyboardType="email-address" inputMode="email" autoCapitalize="none" autoCorrect={false} error={errors.email} />
              <TextField label="Address" value={values.address} onChangeText={set('address')} multiline error={errors.address} />
            </Panel>
          </Section>
          <Section title="Service reminders">
            {settings.reminders_send_enabled ? null : <EmailsOffNotice />}
            <Panel>
              <FieldRow>
                <TextField label="Service every" value={values.interval} onChangeText={set('interval')} keyboardType="number-pad" inputMode="numeric" suffix="months" error={errors.interval} />
                <TextField label="Email before" value={values.lead} onChangeText={set('lead')} keyboardType="number-pad" inputMode="numeric" suffix="days" error={errors.lead} />
              </FieldRow>
              <ToggleRow label="Send a copy to the garage" hint="For every reminder a client gets." value={values.copy} onChange={set('copy')} />
              {values.copy ? (
                <TextField label="Send copies to" required value={values.copy_email} onChangeText={set('copy_email')} keyboardType="email-address" inputMode="email" autoCapitalize="none" autoCorrect={false} error={errors.copy_email} />
              ) : null}
            </Panel>
          </Section>
          <Section title="Vehicles">
            <Panel>
              <ToggleRow
                label="Accept VINs that fail the check digit"
                hint="Many European vehicles don’t use the check digit. Turn this on if correct VINs are refused."
                value={values.vin_override}
                onChange={set('vin_override')}
              />
            </Panel>
          </Section>
        </>
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={load} />
      ) : (
        <ListSkeleton rows={6} plate={false} />
      )}
    </Screen>
  );
}
