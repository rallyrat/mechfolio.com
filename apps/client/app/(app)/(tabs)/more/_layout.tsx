import { Stack } from 'expo-router';

import { useAuth } from '@/src/auth/AuthContext';

/** Staff who open an administration address land on More. The API enforces the same rule. */
export default function MoreLayout() {
  const { isDeveloper } = useAuth();
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="account" />
      <Stack.Protected guard={isDeveloper}>
        <Stack.Screen name="users" />
        <Stack.Screen name="invitations" />
        <Stack.Screen name="checklist-templates" />
        <Stack.Screen name="garage-settings" />
      </Stack.Protected>
    </Stack>
  );
}
