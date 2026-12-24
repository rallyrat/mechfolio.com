import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { BootScreen } from '@/src/components/brand/BootScreen';

export default function Index() {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) return <BootScreen />;
  if (!isAuthenticated) return <Redirect href="/(auth)/login" />;
  if (user && !user.is_active) return <Redirect href="/(auth)/deactivated" />;
  return <Redirect href="/(app)/search" />;
}
