import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { createClient } from '@/src/api/clients';
import { ApiError } from '@/src/api/client';
import { Button } from '@/src/components/ui/Button';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function NewClientScreen() {
  const { hint } = useLocalSearchParams<{ hint?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [firstName, setFirstName] = useState('');
  const [surname, setSurname] = useState(hint?.split(' ').slice(-1)[0] ?? '');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const save = async () => {
    setLoading(true);
    setError(null);
    try {
      const client = await createClient({
        first_name: firstName.trim(),
        surname: surname.trim(),
        email: email.trim() || undefined,
        phone: phone.trim() || undefined,
        address: address.trim() || undefined,
        notes: notes.trim() || undefined,
      });
      router.replace(`/(app)/clients/${client.id}`);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
      } else {
        setError("Couldn't save — retry");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Add client" />
      <Text style={{ color: colors.mutedText }}>
        First name, surname, and at least one contact method (phone or email) are required.
        Without an email, service reminder emails cannot be sent.
      </Text>
      <TextField label="First name" value={firstName} onChangeText={setFirstName} error={fieldErr.first_name} />
      <TextField label="Surname" value={surname} onChangeText={setSurname} error={fieldErr.surname} />
      <TextField label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" error={fieldErr.phone} />
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        error={fieldErr.email}
        hint={!email.trim() ? 'Email reminders cannot be sent without a client email.' : undefined}
      />
      <TextField label="Address" value={address} onChangeText={setAddress} multiline />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button label="Save client" onPress={save} loading={loading} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
