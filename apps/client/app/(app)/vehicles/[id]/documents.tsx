import { useLocalSearchParams } from 'expo-router';
import React from 'react';

import { Attachments, JobFiles, useAttachments, useJobFiles } from '@/src/features/records/Attachments';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';

export default function VehicleDocumentsTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const files = useAttachments('vehicle', vehicleId);
  const jobFiles = useJobFiles(vehicleId);
  return (
    <VehicleFrame
      tab="documents"
      onRefresh={() => {
        files.refresh();
        jobFiles.refresh();
      }}
    >
      {() => (
        <>
          <Attachments
            type="vehicle"
            id={vehicleId}
            title="Documents and photos"
            emptyMessage="Keep the logbook, licence and vehicle photos with the record."
            files={files}
          />
          <JobFiles files={jobFiles} />
        </>
      )}
    </VehicleFrame>
  );
}
