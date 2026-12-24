import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { updateAccount } from '@/src/api/account';
import { useAuth } from '@/src/auth/AuthContext';
import { checkNewPassword, NewPasswordFields } from '@/src/components/auth/NewPasswordFields';
import { Button } from '@/src/components/ui/Button';
import { Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { SegmentedControl } from '@/src/components/ui/SegmentedControl';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { useForm } from '@/src/hooks/useForm';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { useTheme } from '@/src/theme/ThemeProvider';

const start = { alignSelf: 'flex-start' } as const;

export default function AccountScreen() {
  const { user, logout } = useAuth();
  const router = useRouter();
  const [nameDirty, setNameDirty] = useState(false);
  const [passwordDirty, setPasswordDirty] = useState(false);
  const { dialog } = useUnsavedChanges(nameDirty || passwordDirty);
  const { preference, setPreference } = useTheme();

  return (
    <Screen width="form" overlay={dialog}>
      <ScreenHeader title="Account" subtitle={user?.email} trail={[{ label: 'More', href: '/more' }]} />
      <Section title="Appearance">
        <Panel>
          <SegmentedControl
            label="Theme"
            showLabel
            hint="Saved on this device."
            value={preference}
            onChange={setPreference}
            options={[
              { value: 'system', label: 'Automatic' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
          />
        </Panel>
      </Section>
      <NameForm onDirty={setNameDirty} />
      <PasswordForm onDirty={setPasswordDirty} />
      <Button
        label="Sign out"
        variant="secondary"
        style={start}
        onPress={async () => {
          await logout();
          router.replace('/(auth)/login');
        }}
      />
    </Screen>
  );
}

/** Reports whether a section holds unsaved text, so leaving the page can ask first. */
function useReportDirty(dirty: boolean, onDirty: (d: boolean) => void) {
  React.useEffect(() => onDirty(dirty), [dirty, onDirty]);
}

function NameForm({ onDirty }: { onDirty: (d: boolean) => void }) {
  const { user, refreshUser } = useAuth();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { values, set, reset, errors, error, check, setError, fail, dirty } = useForm({ name: user?.name ?? '' });
  useReportDirty(dirty, onDirty);

  const save = async () => {
    const ok = check({ name: values.name.trim() ? undefined : 'Enter your name.' });
    setError(null);
    if (!ok || !dirty) return;
    setSaving(true);
    try {
      const name = values.name.trim();
      await updateAccount({ name });
      reset({ name });
      toast.success('Name updated.');
      await refreshUser().catch(() => {});
    } catch (e) {
      fail(e, 'Your name wasn’t saved.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Name">
      <Panel>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <TextField label="Your name" value={values.name} onChangeText={set('name')} autoComplete="name" onSubmitEditing={save} hint="Your colleagues see this." error={errors.name} />
        <Button label="Save name" variant="secondary" onPress={save} loading={saving} disabled={!dirty} style={start} />
      </Panel>
    </Section>
  );
}

const BLANK = { current: '', password: '', confirmation: '' };

function PasswordForm({ onDirty }: { onDirty: (d: boolean) => void }) {
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const { values, set, reset, errors, error, check, setError, fail, dirty } = useForm(BLANK);
  useReportDirty(dirty, onDirty);

  const save = async () => {
    const ok = check({
      current: values.current ? undefined : 'Enter your current password.',
      ...checkNewPassword(values.password, values.confirmation),
    });
    setError(null);
    if (!ok) return;
    setSaving(true);
    try {
      await updateAccount({
        password: values.password,
        password_confirmation: values.confirmation,
        current_password: values.current,
      });
      reset(BLANK);
      toast.success('Password changed.');
    } catch (e) {
      fail(e, 'Your password wasn’t changed.', { current_password: 'current' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section title="Password">
      <Panel>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <TextField label="Current password" value={values.current} onChangeText={set('current')} secureTextEntry autoComplete="current-password" textContentType="password" error={errors.current} />
        <NewPasswordFields
          password={values.password}
          confirmation={values.confirmation}
          onPassword={set('password')}
          onConfirmation={set('confirmation')}
          errors={errors}
          onSubmit={save}
        />
        <Button label="Change password" variant="secondary" onPress={save} loading={saving} disabled={!dirty} style={start} />
      </Panel>
    </Section>
  );
}
