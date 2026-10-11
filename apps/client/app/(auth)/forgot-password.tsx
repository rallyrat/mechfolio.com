import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Text } from 'react-native';

import { forgotPassword } from '@/src/api/auth';
import { ApiError } from '@/src/api/client';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { TextField } from '@/src/components/ui/TextField';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily } from '@/src/theme/tokens';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const submit = async () => {
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const msg = await forgotPassword(email);
      setMessage(msg);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreenLayout title="Reset password" subtitle="We’ll email you a reset link if the account exists.">
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      {message ? <Text style={{ color: colors.success, fontFamily: fontFamily.regular }}>{message}</Text> : null}
      {error ? <Text style={{ color: colors.error, fontFamily: fontFamily.regular }}>{error}</Text> : null}
      <Button label="Send reset link" onPress={submit} loading={loading} />
      <Button label="Back to sign in" variant="ghost" onPress={() => router.back()} />
      <Link href="/(auth)/login">
        <Text style={{ color: colors.accent }}>Sign in</Text>
      </Link>
    </AuthScreenLayout>
  );
}
