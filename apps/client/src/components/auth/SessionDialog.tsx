import React, { useState } from 'react';

import { ApiError } from '@/src/api/client';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { Dialog } from '@/src/components/ui/ConfirmDialog';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { useForm } from '@/src/hooks/useForm';
import { useResponsive } from '@/src/hooks/useResponsive';

/** Signs the same person in again on top of the screen they were using, so nothing typed there is lost. */
export function SessionDialog() {
  const { user, login, dismissExpired } = useAuth();
  const { isMobile } = useResponsive();
  const [busy, setBusy] = useState(false);
  const { values, set, errors, error, setError, check, fail } = useForm({ password: '' });

  const submit = async () => {
    if (!user || busy) return;
    const ok = check({ password: values.password ? undefined : 'Enter your password.' });
    setError(null);
    if (!ok) return;
    setBusy(true);
    try {
      // Closes this dialog: signing in clears `expired`.
      await login(user.email, values.password, true);
    } catch (e) {
      if (e instanceof ApiError && e.status === 422) setError('That password isn’t right. Check it and try again.');
      else fail(e, 'Couldn’t sign in.');
      setBusy(false);
    }
  };

  const signIn = <Button key="in" label="Sign in" onPress={submit} loading={busy} block={isMobile} />;
  const later = <Button key="later" label="Not now" variant="secondary" onPress={dismissExpired} block={isMobile} />;
  return (
    <Dialog visible title="Sign in to carry on" onClose={dismissExpired} footer={isMobile ? [signIn, later] : [later, signIn]}>
      <Txt tone="muted">{`You’ve been signed out. What you typed is still here. Signing in as ${user?.email ?? ''}.`}</Txt>
      {error ? <Notice tone="error">{error}</Notice> : null}
      <TextField
        label="Password"
        value={values.password}
        onChangeText={set('password')}
        secureTextEntry
        autoFocus
        autoComplete="current-password"
        textContentType="password"
        returnKeyType="go"
        onSubmitEditing={submit}
        error={errors.password}
      />
    </Dialog>
  );
}
