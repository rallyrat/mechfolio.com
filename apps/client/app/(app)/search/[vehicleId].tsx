import { useLocalSearchParams } from 'expo-router';

import { VehicleOverview } from '@/src/features/vehicles/VehicleOverview';

export default function SearchVehicleDetail() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  const id = Number(vehicleId);
  if (!id) return null;
  return <VehicleOverview vehicleId={id} embedded />;
}
