import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { UnreachableScreen } from '@/src/components/auth/UnreachableScreen';
import { BootScreen } from '@/src/components/brand/BootScreen';

export default function Index() {
  const { loading, unreachable, isAuthenticated, user } = useAuth();

  if (loading) return <BootScreen />;
  if (unreachable) return <UnreachableScreen />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (user && !user.is_active) return <Redirect href="/(auth)/deactivated" />;
  return <Redirect href="/(app)/search" />;
}
