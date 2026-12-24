import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { Attachments, useAttachments } from '@/src/features/records/Attachments';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';

export default function VehicleDocumentsTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const files = useAttachments('vehicle', vehicleId);
  return (
    <VehicleFrame tab="documents" onRefresh={files.refresh}>
      {() => (
        <Attachments
          type="vehicle"
          id={vehicleId}
          title="Documents and photos"
          emptyMessage="Keep the logbook, licence and vehicle photos with the record."
          files={files}
        />
      )}
    </VehicleFrame>
  );
}
