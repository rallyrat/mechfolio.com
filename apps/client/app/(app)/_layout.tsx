import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { SessionDialog } from '@/src/components/auth/SessionDialog';
import { ToSignIn } from '@/src/components/auth/ToSignIn';
import { UnreachableScreen } from '@/src/components/auth/UnreachableScreen';
import { BootScreen } from '@/src/components/brand/BootScreen';
import { AppShell } from '@/src/components/layout/AppShell';

export { CrashScreen as ErrorBoundary } from '@/src/components/CrashScreen';

export default function AppLayout() {
  const { loading, unreachable, isAuthenticated, user, expired } = useAuth();

  if (loading) return <BootScreen />;
  if (unreachable) return <UnreachableScreen />;
  if (!isAuthenticated) return <ToSignIn />;
  if (user && !user.is_active) return <Redirect href="/(auth)/deactivated" />;

  return (
    <>
      <AppShell />
      {expired ? <SessionDialog /> : null}
    </>
  );
}
