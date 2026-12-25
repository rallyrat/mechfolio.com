import { useRouter } from 'expo-router';
import { useCallback } from 'react';

import { useAuth } from '@/src/auth/AuthContext';
import { leaveSafely } from '@/src/hooks/useUnsavedChanges';

/** Signs out and shows the sign-in page, asking first when something typed would be lost. */
export function useSignOut() {
  const { logout } = useAuth();
  const router = useRouter();
  return useCallback(
    () =>
      leaveSafely(async () => {
        await logout();
        router.replace('/(auth)/login');
      }),
    [logout, router],
  );
}
