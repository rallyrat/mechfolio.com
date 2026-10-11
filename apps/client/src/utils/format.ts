import type { Client, JobStatus, ReminderDelivery, ReminderDeliveryStatus, Vehicle } from '@/src/api/types';

export function clientDisplayName(client: Pick<Client, 'first_name' | 'surname'>): string {
  return `${client.first_name} ${client.surname}`.trim();
}

export function vehicleTitle(v: Pick<Vehicle, 'plate_display' | 'make' | 'model'>): string {
  return `${v.plate_display} · ${v.make} ${v.model}`;
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso.includes('T') ? iso : `${iso}T12:00:00`);
  if (Number.isNaN(d.getTime())) return iso;
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function jobStatusLabel(status: JobStatus): string {
  switch (status) {
    case 'draft':
      return 'Draft';
    case 'in_progress':
      return 'In progress';
    case 'completed':
      return 'Completed';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function reminderStatusLabel(status: ReminderDeliveryStatus): string {
  switch (status) {
    case 'pending':
      return 'Upcoming';
    case 'needs_attention':
      return 'Needs attention';
    case 'failed':
      return 'Overdue';
    case 'claimed':
      return 'Claimed';
    case 'accepted':
      return 'Sent';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export function reminderFilterBucket(r: ReminderDelivery): 'upcoming' | 'overdue' | 'needs_attention' {
  if (r.status === 'needs_attention') return 'needs_attention';
  const due = new Date(`${r.due_on}T12:00:00`);
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  if (due < today && r.status !== 'accepted' && r.status !== 'cancelled') {
    return 'overdue';
  }
  return 'upcoming';
}

export function fieldErrors(errors?: Record<string, string[]>): Record<string, string> {
  if (!errors) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(errors)) {
    if (v?.[0]) out[k] = v[0];
  }
  return out;
}
