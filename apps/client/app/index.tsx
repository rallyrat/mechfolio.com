import { Redirect } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';
import { LoadingState } from '@/src/components/ui/LoadingState';

export default function Index() {
  const { loading, isAuthenticated, user } = useAuth();

  if (loading) {
    return <LoadingState message="Starting Mechfolio…" />;
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  if (user && !user.is_active) {
    return <Redirect href="/(auth)/deactivated" />;
  }

  return <Redirect href="/(app)/search" />;
}
