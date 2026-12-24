import React, { createContext, useContext } from 'react';

import type { Vehicle } from '@/src/api/types';
import { getVehicle } from '@/src/api/vehicles';
import { useResource } from '@/src/hooks/useResource';

type VehicleResource = ReturnType<typeof useResource<Vehicle>> & { id: number };
const Context = createContext<VehicleResource | null>(null);

/** One vehicle, shared by all of its tabs so switching between them never reloads the header. */
export function VehicleProvider({ id, children }: { id: number; children: React.ReactNode }) {
  const resource = useResource(() => getVehicle(id), [id], 'This vehicle didn’t load.');
  return <Context.Provider value={{ ...resource, id }}>{children}</Context.Provider>;
}

export function useVehicle(): VehicleResource {
  const ctx = useContext(Context);
  if (!ctx) throw new Error('useVehicle must be used within VehicleProvider');
  return ctx;
}
