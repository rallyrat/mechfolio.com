import { apiRequest } from './client';
import type { JobFile, Paginated, ServiceDue, Vehicle } from './types';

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

/** Next services, soonest first. `overdue`: only those whose date has passed. */
export async function listServicesDue(params?: { overdue?: boolean; page?: number }) {
  const search = new URLSearchParams();
  if (params?.overdue) search.set('overdue', '1');
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data, meta } = await apiRequest<Paginated<ServiceDue>>(`/service-schedules${qs ? `?${qs}` : ''}`);
  const sending_enabled = meta?.sending_enabled !== false;
  return { ...data, data: data.data.map((s) => ({ ...s, latest_reminder: s.latest_reminder && { ...s.latest_reminder, sending_enabled } })) };
}

export async function getVehicle(id: number): Promise<Vehicle> {
  const { data } = await apiRequest<Vehicle>(`/vehicles/${id}`);
  return data;
}

/** Files on the vehicle’s jobs, the latest first. */
export async function listJobFiles(vehicleId: number, page: number) {
  const { data } = await apiRequest<Paginated<JobFile>>(`/vehicles/${vehicleId}/job-files?page=${page}`);
  return data;
}

/** `warning` is something to check about the VIN. The vehicle was saved. */
type SavedVehicle = { vehicle: Vehicle; warning: string | null };
const warningIn = (meta?: Record<string, unknown>) => (typeof meta?.vin_warning === 'string' ? meta.vin_warning : null);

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
  accept_duplicate?: boolean;
}, requestKey: string): Promise<SavedVehicle> {
  const { data, meta } = await apiRequest<Vehicle>('/vehicles', { method: 'POST', body: payload, requestKey });
  return { vehicle: data, warning: warningIn(meta) };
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
): Promise<SavedVehicle> {
  const { data, meta } = await apiRequest<Vehicle>(`/vehicles/${id}`, {
    method: 'PATCH',
    body: payload,
  });
  return { vehicle: data, warning: warningIn(meta) };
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
