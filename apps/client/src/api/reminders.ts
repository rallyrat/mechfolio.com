import { apiRequest } from './client';
import type { Paginated, ReminderBucket, ReminderDelivery, ReminderDeliveryStatus } from './types';

export type ReminderCounts = Record<ReminderBucket, number>;

/** `overdue` is not a list of reminders but of vehicles: see `listServicesDue`. */
export async function listReminders(params: { bucket?: Exclude<ReminderBucket, 'overdue'>; vehicle_id?: number; page?: number }) {
  const search = new URLSearchParams();
  if (params.bucket) search.set('bucket', params.bucket);
  if (params.vehicle_id) search.set('vehicle_id', String(params.vehicle_id));
  if (params.page) search.set('page', String(params.page));
  const { data, meta } = await apiRequest<Paginated<ReminderDelivery>>(`/reminders?${search.toString()}`);
  const sending_enabled = meta?.sending_enabled !== false;
  return { ...data, sending_enabled, counts: meta?.counts as ReminderCounts, data: data.data.map((r) => ({ ...r, sending_enabled })) };
}

export async function sendReminder(id: number) {
  await apiRequest(`/reminders/${id}/send`, { method: 'POST' });
}

export async function dismissReminder(id: number) {
  await apiRequest(`/reminders/${id}/dismiss`, { method: 'POST' });
}

export async function previewReminder(id: number) {
  const { data } = await apiRequest<{
    recipient_email: string | null;
    due_on: string;
    scheduled_send_on: string;
    status: ReminderDeliveryStatus;
    vehicle_id: number;
    client_id: number;
  }>(`/reminders/${id}/preview`);
  return data;
}
