import { apiRequest } from './client';
import type { Paginated, ServiceDue, Vehicle } from './types';

export async function listVehicles(params?: {
  client_id?: number;
  include_archived?: boolean;
  page?: number;
}) {
  const search = new URLSearchParams();
  if (params?.client_id) search.set('client_id', String(params.client_id));
  if (params?.include_archived) search.set('include_archived', '1');
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data } = await apiRequest<Paginated<Vehicle>>(`/vehicles${qs ? `?${qs}` : ''}`);
  return data;
}

/** Next services, soonest first. `due_before` is YYYY-MM-DD. */
export async function listServicesDue(params?: { due_before?: string; page?: number }) {
  const search = new URLSearchParams();
  if (params?.due_before) search.set('due_before', params.due_before);
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data } = await apiRequest<Paginated<ServiceDue>>(`/service-schedules${qs ? `?${qs}` : ''}`);
  return data;
}

export async function getVehicle(id: number): Promise<Vehicle> {
  const { data } = await apiRequest<Vehicle>(`/vehicles/${id}`);
  return data;
}

export async function createVehicle(payload: {
  client_id: number;
  plate: string;
  make: string;
  model: string;
  body_type?: string;
  year?: number;
  vin?: string;
  odometer_value?: number;
  odometer_unit?: 'km' | 'mi';
  notes?: string;
}): Promise<Vehicle> {
  const { data } = await apiRequest<Vehicle>('/vehicles', { method: 'POST', body: payload });
  return data;
}

export async function updateVehicle(
  id: number,
  payload: Partial<{
    plate: string;
    make: string;
    model: string;
    body_type: string | null;
    year: number | null;
    vin: string | null;
    odometer_value: number;
    odometer_unit: 'km' | 'mi';
    notes: string | null;
    version: number;
  }>,
): Promise<Vehicle> {
  const { data } = await apiRequest<Vehicle>(`/vehicles/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return data;
}

export async function transferVehicle(
  id: number,
  payload: { client_id: number; version: number },
): Promise<Vehicle> {
  const { data } = await apiRequest<Vehicle>(`/vehicles/${id}/transfer`, {
    method: 'POST',
    body: payload,
  });
  return data;
}
