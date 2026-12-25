import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import { Pressable, StyleSheet, type TextInput } from 'react-native';

import { ApiError } from '@/src/api/client';
import { useAuth } from '@/src/auth/AuthContext';
import { AuthForm, AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { UnreachableScreen } from '@/src/components/auth/UnreachableScreen';
import { BootScreen } from '@/src/components/brand/BootScreen';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { isEmail, useForm } from '@/src/hooks/useForm';
import { useLinkProps } from '@/src/utils/links';
import { pageAfterSignIn } from '@/src/utils/routes';

export default function LoginScreen() {
  const { login, loading: starting, unreachable, isAuthenticated } = useAuth();
  const { next } = useLocalSearchParams<{ next?: string }>();
  const router = useRouter();
  const link = useLinkProps();
  const passwordRef = useRef<TextInput>(null);
  const [loading, setLoading] = useState(false);
  const { values, set, errors, error, setError, check, fail } = useForm({ email: '', password: '' });

  const submit = async () => {
    if (loading) return;
    const ok = check({
      email: !values.email.trim() ? 'Enter your email.' : !isEmail(values.email) ? 'Enter a complete email, like name@garage.com.' : undefined,
      password: values.password ? undefined : 'Enter your password.',
    });
    setError(null);
    if (!ok) return;
    setLoading(true);
    try {
      // Being signed in moves on to the page they came for, below.
      await login(values.email, values.password, true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 403) {
        router.replace('/(auth)/deactivated');
        return;
      }
      // The server reports a wrong password against the email field. Show it once, above the form.
      setError(null);
      if (e instanceof ApiError && e.status === 422) setError('That email and password don’t match. Check both and try again.');
      else fail(e, 'Couldn’t sign in.');
    } finally {
      setLoading(false);
    }
  };

  if (starting) return <BootScreen />;
  if (unreachable) return <UnreachableScreen />;
  if (isAuthenticated) return <Redirect href={pageAfterSignIn(next)} />;

  return (
    <AuthScreenLayout title="Sign in" subtitle="Your garage’s vehicles, jobs and service reminders.">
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
          returnKeyType="next"
          submitBehavior="submit"
          onSubmitEditing={() => passwordRef.current?.focus()}
          error={errors.email}
        />
        <TextField
          ref={passwordRef}
          label="Password"
          value={values.password}
          onChangeText={set('password')}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          returnKeyType="go"
          onSubmitEditing={submit}
          error={errors.password}
        />
        <Button label="Sign in" onPress={submit} loading={loading} block />
        <Pressable {...link('/forgot-password')} style={styles.link}>
          <Txt variant="label" tone="accent">
            Forgot password?
          </Txt>
        </Pressable>
      </AuthForm>
    </AuthScreenLayout>
  );
}

const styles = StyleSheet.create({
  link: { alignSelf: 'center', minHeight: 44, justifyContent: 'center', paddingHorizontal: 12 },
});
