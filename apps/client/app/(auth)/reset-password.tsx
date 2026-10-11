import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text } from 'react-native';

import { resetPassword } from '@/src/api/auth';
import { ApiError } from '@/src/api/client';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { TextField } from '@/src/components/ui/TextField';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function ResetPasswordScreen() {
  const { token, email } = useLocalSearchParams<{ token?: string; email?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const submit = async () => {
    if (!token || !email) {
      setError('Reset link is incomplete. Open the link from your email again.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      await resetPassword({
        token,
        email,
        password,
        password_confirmation: confirmation,
      });
      router.replace('/(auth)/login');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
      } else {
        setError('Could not reset password.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreenLayout title="Choose a new password" subtitle="Use at least 12 characters.">
      <TextField label="New password" value={password} onChangeText={setPassword} secureTextEntry error={fieldErr.password} />
      <TextField label="Confirm password" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
      {error ? <Text style={{ color: colors.error, fontFamily: fontFamily.regular }}>{error}</Text> : null}
      <Button label="Update password" onPress={submit} loading={loading} />
    </AuthScreenLayout>
  );
}
