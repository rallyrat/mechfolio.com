import type { Client, JobStatus, JobType, OdometerUnit, ReminderDelivery, ReminderDeliveryStatus, Vehicle } from '@/src/api/types';

export function clientDisplayName(client: Pick<Client, 'first_name' | 'surname'>): string {
  return `${client.first_name} ${client.surname}`.trim();
}

export function vehicleTitle(v: Pick<Vehicle, 'plate_display' | 'make' | 'model'>): string {
  return `${v.plate_display} · ${v.make} ${v.model}`;
}

export function vehicleName(v: Pick<Vehicle, 'make' | 'model'>): string {
  return `${v.make} ${v.model}`.trim();
}

/** Today in the device's time zone, as YYYY-MM-DD. */
export function todayIso(): string {
  return addDaysIso(null, 0);
}

export function addDaysIso(iso: string | null, days: number): string {
  const d = iso ? new Date(`${iso}T12:00:00`) : new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/** 146 890 km. Spaces group digits without the comma/point ambiguity across Europe. */
export function formatDistance(value: number | null | undefined, unit: OdometerUnit | null | undefined): string {
  if (value == null) return '—';
  return `${String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0')}\u00a0${unit ?? 'km'}`;
}

/** The API returns decimals as "4.50". */
export function formatQuantity(q: number | string): string {
  const n = Number(q);
  return Number.isFinite(n) ? String(n) : String(q);
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function jobTypeLabel(type: JobType): string {
  return type.charAt(0).toUpperCase() + type.slice(1);
}

/** "12 days overdue", "In 9 days". Null when it is too far off to matter this month. */
export function dueSoon(iso: string): { label: string; tone: 'error' | 'warning' } | null {
  const day = (s: string) => new Date(`${s.slice(0, 10)}T12:00:00`).getTime();
  const days = Math.round((day(iso) - day(todayIso())) / 86_400_000);
  const count = (n: number) => `${n} day${n === 1 ? '' : 's'}`;
  if (days < 0) return { label: `${count(-days)} overdue`, tone: 'error' };
  if (days === 0) return { label: 'Due today', tone: 'warning' };
  return days <= 30 ? { label: `In ${count(days)}`, tone: 'warning' } : null;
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
      return 'Not sent';
    case 'claimed':
      return 'Sending';
    case 'accepted':
      return 'Sent';
    case 'cancelled':
      return 'Cancelled';
    default:
      return status;
  }
}

export type ReminderBucket = 'upcoming' | 'overdue' | 'needs_attention' | 'closed';

type ReminderState = Pick<ReminderDelivery, 'status' | 'due_on' | 'next_attempt_at'>;

/** The service date passed and no email went out. */
export function isReminderOverdue(r: ReminderState): boolean {
  return r.status !== 'accepted' && r.status !== 'cancelled' && r.due_on.slice(0, 10) < todayIso();
}

/** Which list a reminder belongs in. Dates arrive as full ISO timestamps, so compare the day only. */
export function reminderFilterBucket(r: ReminderState): ReminderBucket {
  if (r.status === 'accepted' || r.status === 'cancelled') return 'closed';
  if (isReminderOverdue(r)) return 'overdue';
  // A failed email that will be tried again needs nobody yet.
  return r.status === 'needs_attention' || (r.status === 'failed' && !r.next_attempt_at) ? 'needs_attention' : 'upcoming';
}

export function fieldErrors(errors?: Record<string, string[]>): Record<string, string> {
  if (!errors) return {};
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(errors)) {
    if (v?.[0]) out[k] = v[0];
  }
  return out;
}
