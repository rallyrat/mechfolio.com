import { apiRequest } from './client';
import type { Paginated, ReminderDelivery, ReminderDeliveryStatus } from './types';

export async function listReminders(params?: { status?: ReminderDeliveryStatus; page?: number }) {
  const search = new URLSearchParams();
  if (params?.status) search.set('status', params.status);
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data, meta } = await apiRequest<Paginated<ReminderDelivery>>(`/reminders${qs ? `?${qs}` : ''}`);
  const sending_enabled = meta?.sending_enabled !== false;
  return { ...data, sending_enabled, data: data.data.map((r) => ({ ...r, sending_enabled })) };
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
