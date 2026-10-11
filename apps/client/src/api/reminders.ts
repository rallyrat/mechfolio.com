import { apiRequest } from './client';
import type { Paginated, ReminderDelivery, ReminderDeliveryStatus } from './types';

export async function listReminders(params?: { status?: ReminderDeliveryStatus; page?: number }) {
  const search = new URLSearchParams();
  if (params?.status) search.set('status', params.status);
  if (params?.page) search.set('page', String(params.page));
  const qs = search.toString();
  const { data } = await apiRequest<Paginated<ReminderDelivery>>(
    `/reminders${qs ? `?${qs}` : ''}`,
  );
  return data;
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
