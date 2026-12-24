import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { VehicleOverview } from '@/src/features/vehicles/VehicleOverview';
import { VehicleProvider } from '@/src/features/vehicles/VehicleContext';

export default function SearchVehicleDetail() {
  const { vehicleId } = useLocalSearchParams<{ vehicleId: string }>();
  return (
    <VehicleProvider id={Number(vehicleId)}>
      <VehicleOverview pane />
    </VehicleProvider>
  );
}
