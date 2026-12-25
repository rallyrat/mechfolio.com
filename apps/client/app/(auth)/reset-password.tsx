import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';

import { resetPassword } from '@/src/api/auth';
import { useAuth } from '@/src/auth/AuthContext';
import { AuthForm, AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { checkNewPassword, NewPasswordFields } from '@/src/components/auth/NewPasswordFields';
import { BootScreen } from '@/src/components/brand/BootScreen';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { useForm } from '@/src/hooks/useForm';
import { useHydrated } from '@/src/hooks/useHydrated';

export default function ResetPasswordScreen() {
  const { token, email } = useLocalSearchParams<{ token?: string; email?: string }>();
  const router = useRouter();
  const toast = useToast();
  const { isAuthenticated, logout } = useAuth();
  const hydrated = useHydrated();
  const [loading, setLoading] = useState(false);
  const { values, set, errors, error, setError, check, fail } = useForm({ password: '', confirmation: '' });

  // The link's parameters are unknown while the static page is being generated.
  if (!hydrated) return <BootScreen />;
  if (!token || !email) {
    return (
      <AuthScreenLayout title="This link is incomplete" subtitle="Open the link from your email again, or ask for a new one.">
        <Button label="Send a new link" onPress={() => router.replace('/(auth)/forgot-password')} block />
        <Button label="Back to sign in" variant="ghost" onPress={() => router.replace('/(auth)/login')} block />
      </AuthScreenLayout>
    );
  }

  const submit = async () => {
    if (loading) return;
    const ok = check(checkNewPassword(values.password, values.confirmation));
    setError(null);
    if (!ok) return;
    setLoading(true);
    try {
      await resetPassword({
        token,
        email,
        password: values.password,
        password_confirmation: values.confirmation,
      });
      if (isAuthenticated) await logout();
      toast.success('Password changed. Sign in with the new one.');
      router.replace('/(auth)/login');
    } catch (e) {
      fail(e, 'Couldn’t change the password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthScreenLayout title="Choose a new password" subtitle={`For ${email}`}>
      <AuthForm>
        {error ? (
          <Notice tone="error" title={error}>
            If the link is old, send yourself a new one.
          </Notice>
        ) : null}
        <NewPasswordFields
          password={values.password}
          confirmation={values.confirmation}
          onPassword={set('password')}
          onConfirmation={set('confirmation')}
          errors={errors}
          onSubmit={submit}
        />
        <Button label="Update password" onPress={submit} loading={loading} block />
        {error ? (
          <Button label="Send a new link" variant="ghost" onPress={() => router.replace('/(auth)/forgot-password')} block />
        ) : null}
      </AuthForm>
    </AuthScreenLayout>
  );
}
