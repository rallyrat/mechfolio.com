import { useRouter } from 'expo-router';
import React, { useState } from 'react';

import { useAuth } from '@/src/auth/AuthContext';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';

export default function DeactivatedScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  return (
    <AuthScreenLayout
      title="Your account is switched off"
      subtitle="You can’t open Mechfolio until your garage manager reactivates it. Your past work is kept."
    >
      <Button
        label="Sign in with another account"
        variant="secondary"
        loading={busy}
        block
        onPress={async () => {
          setBusy(true);
          await logout();
          router.replace('/(auth)/login');
        }}
      />
    </AuthScreenLayout>
  );
}
