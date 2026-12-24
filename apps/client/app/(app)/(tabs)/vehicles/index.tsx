import { useRouter } from 'expo-router';
import React from 'react';

import type { Vehicle } from '@/src/api/types';
import { listVehicles } from '@/src/api/vehicles';
import { Button } from '@/src/components/ui/Button';
import { type Column, DataTable } from '@/src/components/ui/DataTable';
import { CarIcon, PlusIcon } from '@/src/components/ui/icons';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { DirectoryScreen } from '@/src/features/records/DirectoryScreen';
import { VehicleRow } from '@/src/features/records/rows';
import { usePagedList } from '@/src/hooks/usePagedList';
import { Txt } from '@/src/components/ui/Txt';
import { clientDisplayName, formatDistance, vehicleName } from '@/src/utils/format';

const COLUMNS: Column<Vehicle>[] = [
  { key: 'plate', title: 'Plate', width: 120, render: (v) => <RegPlate value={v.plate_display} /> },
  { key: 'name', title: 'Vehicle', flex: 1.4, render: (v) => <Txt variant="label" numberOfLines={1}>{vehicleName(v)}</Txt> },
  { key: 'owner', title: 'Owner', flex: 1.3, render: (v) => (v.client ? clientDisplayName(v.client) : '—') },
  { key: 'year', title: 'Year', width: 56, wideOnly: true, render: (v) => (v.year ? String(v.year) : '—') },
  { key: 'odometer', title: 'Odometer', width: 110, align: 'right', render: (v) => formatDistance(v.odometer_value, v.odometer_unit) },
];

export default function VehiclesIndex() {
  const router = useRouter();
  const list = usePagedList((page) => listVehicles({ page }), [], 'Vehicles didn’t load.');
  const add = <Button label="Add vehicle" icon={PlusIcon} onPress={() => router.push('/vehicles/new')} />;
  return (
    <DirectoryScreen
      title="Vehicles"
      noun={['vehicle', 'vehicles']}
      searchPlaceholder="Plate, make, model or VIN"
      add={add}
      list={list}
      matches={(r) => r.vehicles}
      empty={{ icon: CarIcon, title: 'No vehicles yet', message: 'Add a client’s first vehicle to start its service history.' }}
      render={(items) => (
        <DataTable
          label="Vehicles"
          items={items}
          columns={COLUMNS}
          keyOf={(v) => v.id}
          href={(v) => `/vehicles/${v.id}`}
          renderRow={(v) => <VehicleRow vehicle={v} href={`/vehicles/${v.id}`} />}
        />
      )}
    />
  );
}
