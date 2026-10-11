import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { acceptInvitation, fetchInvitation } from '@/src/api/auth';
import { ApiError } from '@/src/api/client';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { TextField } from '@/src/components/ui/TextField';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function AcceptInvitationScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [invite, setInvite] = useState<{ email: string; name: string } | null>(null);
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!token) {
      setError('Invitation link is missing a token.');
      setLoading(false);
      return;
    }
    fetchInvitation(token)
      .then(setInvite)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Invalid invitation'))
      .finally(() => setLoading(false));
  }, [token]);

  const submit = async () => {
    if (!token) return;
    setSubmitting(true);
    setError(null);
    try {
      await acceptInvitation({
        token,
        password,
        password_confirmation: confirmation,
      });
      router.replace('/(auth)/login');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
      } else {
        setError('Could not accept invitation.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error && !invite) return <ErrorState message={error} />;

  return (
    <AuthScreenLayout
      title={`Welcome${invite?.name ? `, ${invite.name}` : ''}`}
      subtitle={`Create a password for ${invite?.email ?? 'your account'}.`}
    >
      <TextField label="Password" value={password} onChangeText={setPassword} secureTextEntry error={fieldErr.password} />
      <TextField label="Confirm password" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
      {error ? <Text style={{ color: colors.error, fontFamily: fontFamily.regular }}>{error}</Text> : null}
      <Button label="Activate account" onPress={submit} loading={submitting} />
    </AuthScreenLayout>
  );
}
