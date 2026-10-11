import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { ApiError } from '@/src/api/client';
import { useAuth } from '@/src/auth/AuthContext';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { TextField } from '@/src/components/ui/TextField';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, typography } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function LoginScreen() {
  const { login } = useAuth();
  const router = useRouter();
  const { colors } = useTheme();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const remember = true;
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const onSubmit = async () => {
    setLoading(true);
    setError(null);
    setFieldErr({});
    try {
      const user = await login(email, password, remember);
      if (!user.is_active) {
        router.replace('/(auth)/deactivated');
        return;
      }
      router.replace('/(app)/search');
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
        if (e.status === 403) router.replace('/(auth)/deactivated');
      } else {
        setError('Could not sign in. Check your connection and try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreenLayout title="Mechfolio" subtitle="Sign in to your garage workspace.">
      <TextField
        label="Email"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        error={fieldErr.email}
      />
      <TextField
        label="Password"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
        autoComplete="password"
        error={fieldErr.password}
      />
      {error ? (
        <Text style={{ color: colors.error, fontFamily: fontFamily.regular }}>{error}</Text>
      ) : null}
      <Button label="Sign in" onPress={onSubmit} loading={loading} />
      <Link href="/(auth)/forgot-password" style={styles.link}>
        <Text style={{ color: colors.accent, fontFamily: fontFamily.medium }}>Forgot password?</Text>
      </Link>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  link: {
    alignSelf: 'center',
    paddingVertical: 8,
  },
});
