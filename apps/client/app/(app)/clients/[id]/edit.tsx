import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { archiveClient, getClient, updateClient } from '@/src/api/clients';
import { ApiError } from '@/src/api/client';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { SaveIndicator, type SaveState } from '@/src/components/ui/SaveIndicator';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { clientDisplayName, fieldErrors } from '@/src/utils/format';

export default function EditClientScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [version, setVersion] = useState(0);
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [dirty, setDirty] = useState(false);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});
  const [confirmArchive, setConfirmArchive] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const c = await getClient(clientId);
      setFirstName(c.first_name);
      setSurname(c.surname);
      setEmail(c.email ?? '');
      setPhone(c.phone ?? '');
      setAddress(c.address ?? '');
      setNotes(c.notes ?? '');
      setVersion(c.version);
      setDirty(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  const markDirty =
    (setter: React.Dispatch<React.SetStateAction<string>>) => (v: string) => {
      setter(v);
      setDirty(true);
      setSaveState('idle');
    };

  const save = async () => {
    setSaveState('saving');
    setFieldErr({});
    try {
      const updated = await updateClient(clientId, {
        first_name: firstName,
        surname,
        email: email || null,
        phone: phone || null,
        address: address || null,
        notes: notes || null,
        version,
      });
      setVersion(updated.version);
      setDirty(false);
      setSaveState('saved');
    } catch (e) {
      setSaveState('error');
      if (e instanceof ApiError) {
        setFieldErr(fieldErrors(e.errors));
        if (e.isVersionConflict) load();
      }
    }
  };

  if (loading) return <LoadingState />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title={`Edit ${clientDisplayName({ first_name: firstName, surname })}`} />
      {dirty ? (
        <Text style={{ color: colors.warning }}>You have unsaved changes.</Text>
      ) : null}
      <Text style={{ color: colors.mutedText }}>
        Keep at least one contact method. Without an email, service reminder emails cannot be sent.
      </Text>
      <TextField label="First name" value={firstName} onChangeText={markDirty(setFirstName)} error={fieldErr.first_name} />
      <TextField label="Surname" value={surname} onChangeText={markDirty(setSurname)} error={fieldErr.surname} />
      <TextField label="Phone" value={phone} onChangeText={markDirty(setPhone)} error={fieldErr.phone} keyboardType="phone-pad" />
      <TextField
        label="Email"
        value={email}
        onChangeText={markDirty(setEmail)}
        autoCapitalize="none"
        keyboardType="email-address"
        error={fieldErr.email}
        hint={!email.trim() ? 'Email reminders cannot be sent without a client email.' : undefined}
      />
      <TextField label="Address" value={address} onChangeText={markDirty(setAddress)} multiline />
      <TextField label="Notes" value={notes} onChangeText={markDirty(setNotes)} multiline />
      <SaveIndicator state={saveState} />
      <Button label="Save changes" onPress={save} />
      <Button label="Archive client" variant="danger" onPress={() => setConfirmArchive(true)} />
      <ConfirmDialog
        visible={confirmArchive}
        title="Archive client?"
        message="Archived clients are hidden from search but history is kept."
        destructive
        confirmLabel="Archive"
        onCancel={() => setConfirmArchive(false)}
        onConfirm={async () => {
          await archiveClient(clientId, version);
          setConfirmArchive(false);
          router.back();
        }}
      />
    </ScrollView>
  );
}
