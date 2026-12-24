import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { forgotPassword } from '@/src/api/auth';
import { AuthForm, AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { isEmail, useForm } from '@/src/hooks/useForm';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { values, set, errors, error, check, fail, setError } = useForm({ email: '' });
  const back = () => (router.canGoBack() ? router.back() : router.replace('/(auth)/login'));

  const submit = async () => {
    if (loading) return;
    const ok = check({ email: isEmail(values.email) ? undefined : 'Enter the email you sign in with.' });
    setError(null);
    if (!ok) return;
    setLoading(true);
    try {
      await forgotPassword(values.email);
      setSentTo(values.email.trim());
    } catch (e) {
      fail(e, 'Couldn’t send the link.');
    } finally {
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <AuthScreenLayout title="Check your email" subtitle={`If ${sentTo} has an account, a reset link is on its way.`}>
        <Notice tone="info">It can take a few minutes. Look in the spam folder too.</Notice>
        <Button label="Back to sign in" onPress={back} block />
        <Button label="Use a different email" variant="ghost" onPress={() => setSentTo(null)} block />
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout title="Reset your password" subtitle="We’ll email you a link to choose a new one.">
      <AuthForm>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <TextField
          label="Email"
          value={values.email}
          onChangeText={set('email')}
          keyboardType="email-address"
          inputMode="email"
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="username"
          textContentType="username"
          returnKeyType="send"
          onSubmitEditing={submit}
          error={errors.email}
        />
        <Button label="Send reset link" onPress={submit} loading={loading} block />
        <Button label="Back to sign in" variant="ghost" onPress={back} block />
      </AuthForm>
    </AuthScreenLayout>
  );
}
