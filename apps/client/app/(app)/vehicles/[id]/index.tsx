import { useLocalSearchParams } from 'expo-router';

import { VehicleOverview } from '@/src/features/vehicles/VehicleOverview';

export default function VehicleOverviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <VehicleOverview vehicleId={Number(id)} />;
}
