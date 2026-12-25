import React, { useState } from 'react';

import { useAuth } from '@/src/auth/AuthContext';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';

/** At start-up, instead of the sign-in form: people would think they were signed out and keep trying passwords. */
export function UnreachableScreen() {
  const { retryStart } = useAuth();
  const [busy, setBusy] = useState(false);
  const retry = async () => {
    setBusy(true);
    await retryStart();
    setBusy(false);
  };
  return (
    <AuthScreenLayout title="Can’t reach the server" subtitle="Mechfolio isn’t answering right now. Check your connection, then try again.">
      <Button label="Try again" onPress={retry} loading={busy} block />
    </AuthScreenLayout>
  );
}
