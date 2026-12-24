import type { ReminderDelivery } from '@/src/api/types';
import { formatDate, todayIso } from '@/src/utils/format';

/** Turns stored reasons into plain words. Raw mail-server errors stay out of the interface. */
function reason(r: ReminderDelivery): string | null {
  switch (r.failure_reason) {
    case 'Schedule revision changed.':
      return 'Replaced by a newer service date';
    case 'Client opted out of service emails.':
      return 'The client opted out of service emails';
    case 'Client or vehicle archived.':
      return 'The client or vehicle is archived';
    case 'Automatic sending disabled.':
      return 'Automatic sending is switched off';
    default:
      return null;
  }
}

/** When the email goes or went out, or why it didn’t. */
export function reminderTiming(r: ReminderDelivery): string {
  switch (r.status) {
    case 'accepted':
      return `Email sent ${formatDate(r.sent_at ?? r.scheduled_send_on)}`;
    case 'failed':
    case 'needs_attention':
      return reason(r) ?? 'The email was not sent';
    case 'cancelled':
      return reason(r) ?? 'Email cancelled';
    default:
      return r.scheduled_send_on.slice(0, 10) < todayIso()
        ? `Email waiting since ${formatDate(r.scheduled_send_on)}`
        : `Email goes out ${formatDate(r.scheduled_send_on)}`;
  }
}
