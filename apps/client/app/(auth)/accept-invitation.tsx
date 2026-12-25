import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { acceptInvitation, fetchInvitation } from '@/src/api/auth';
import { ApiError } from '@/src/api/client';
import { useAuth } from '@/src/auth/AuthContext';
import { AuthForm, AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { checkNewPassword, NewPasswordFields } from '@/src/components/auth/NewPasswordFields';
import { BootScreen } from '@/src/components/brand/BootScreen';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { useForm } from '@/src/hooks/useForm';
import { errorMessage } from '@/src/utils/errors';

type State =
  | { kind: 'loading' }
  | { kind: 'ready'; invite: { email: string; name: string } }
  | { kind: 'invalid' }
  | { kind: 'offline'; message: string };

export default function AcceptInvitationScreen() {
  const { token } = useLocalSearchParams<{ token?: string }>();
  const router = useRouter();
  const toast = useToast();
  const { isAuthenticated, logout } = useAuth();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [submitting, setSubmitting] = useState(false);
  const { values, set, errors, error, setError, check, fail } = useForm({ password: '', confirmation: '' });

  const load = useCallback(async () => {
    if (!token) {
      setState({ kind: 'invalid' });
      return;
    }
    setState({ kind: 'loading' });
    try {
      setState({ kind: 'ready', invite: await fetchInvitation(token) });
    } catch (e) {
      if (e instanceof ApiError && e.status < 500 && e.status !== 429) setState({ kind: 'invalid' });
      else setState({ kind: 'offline', message: errorMessage(e, 'Couldn’t open your invitation.') });
    }
  }, [token]);

  useEffect(() => {
    load();
  }, [load]);

  const submit = async () => {
    if (!token || submitting) return;
    const ok = check(checkNewPassword(values.password, values.confirmation));
    setError(null);
    if (!ok) return;
    setSubmitting(true);
    try {
      await acceptInvitation({ token, password: values.password, password_confirmation: values.confirmation });
      // Someone else, like the manager who sent it, may be signed in on this browser.
      if (isAuthenticated) await logout();
      toast.success('Account ready. Sign in to start.');
      router.replace('/(auth)/login');
    } catch (e) {
      fail(e, 'Couldn’t set up your account.');
    } finally {
      setSubmitting(false);
    }
  };

  if (state.kind === 'loading') return <BootScreen />;

  if (state.kind === 'offline') {
    return (
      <AuthScreenLayout title="Invitation" subtitle={state.message}>
        <Button label="Try again" onPress={load} block />
      </AuthScreenLayout>
    );
  }

  if (state.kind === 'invalid') {
    return (
      <AuthScreenLayout
        title="This invitation can’t be used"
        subtitle="It may have expired, been replaced by a newer one, or already been accepted."
      >
        <Notice tone="info">Ask your garage manager to send a new invitation.</Notice>
        <Button label="Go to sign in" variant="secondary" onPress={() => router.replace('/(auth)/login')} block />
      </AuthScreenLayout>
    );
  }

  return (
    <AuthScreenLayout
      title={`Welcome, ${state.invite.name}`}
      subtitle={`Choose a password for ${state.invite.email}.`}
    >
      <AuthForm>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <NewPasswordFields
          password={values.password}
          confirmation={values.confirmation}
          onPassword={set('password')}
          onConfirmation={set('confirmation')}
          errors={errors}
          onSubmit={submit}
        />
        <Button label="Activate account" onPress={submit} loading={submitting} block />
      </AuthForm>
    </AuthScreenLayout>
  );
}
