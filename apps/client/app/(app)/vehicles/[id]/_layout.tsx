import { Stack, useLocalSearchParams } from 'expo-router';

import { VehicleProvider } from '@/src/features/vehicles/VehicleContext';

export default function VehicleLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return (
    <VehicleProvider id={Number(id)}>
      <Stack screenOptions={{ headerShown: false }}>
        {(['index', 'history', 'documents', 'reminders'] as const).map((name) => (
          <Stack.Screen key={name} name={name} options={{ animation: 'none' }} />
        ))}
        <Stack.Screen name="edit" />
        <Stack.Screen name="transfer" />
      </Stack>
    </VehicleProvider>
  );
}
