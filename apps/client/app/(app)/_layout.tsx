import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { AppShell } from '@/src/components/layout/AppShell';
import { LoadingState } from '@/src/components/ui/LoadingState';

export default function AppLayout() {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <LoadingState />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (user && !user.is_active) return <Redirect href="/(auth)/deactivated" />;

  return <AppShell />;
}
