import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { SessionDialog } from '@/src/components/auth/SessionDialog';
import { BootScreen } from '@/src/components/brand/BootScreen';
import { AppShell } from '@/src/components/layout/AppShell';

export { CrashScreen as ErrorBoundary } from '@/src/components/CrashScreen';

export default function AppLayout() {
  const { loading, isAuthenticated, user, expired } = useAuth();

  if (loading) return <BootScreen />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (user && !user.is_active) return <Redirect href="/(auth)/deactivated" />;

  return (
    <>
      <AppShell />
      {expired ? <SessionDialog /> : null}
    </>
  );
}
