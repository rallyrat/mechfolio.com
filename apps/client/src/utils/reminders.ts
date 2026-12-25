import type { ReminderDelivery } from '@/src/api/types';
import { formatDate, todayIso } from '@/src/utils/format';

const REASONS: Record<string, string> = {
  'Schedule revision changed.': 'Replaced by a newer service date',
  'Vehicle changed owner.': 'The vehicle changed owner',
  'Client opted out of service emails.': 'The client opted out of service emails',
  'Client or vehicle archived.': 'The client or vehicle is archived',
  'Client has no email.': 'The client has no email address',
  'Already reminded.': 'The client was already reminded',
  'Replaced by another reminder.': 'Replaced by another reminder',
  'Service date passed.': 'No email went out before the service date',
  'Dismissed.': 'Dismissed',
};

/** Turns stored reasons into plain words. Raw mail-server errors stay out of the interface. */
function reason(r: ReminderDelivery): string | null {
  const stored = r.failure_reason;
  if (!stored) return null;
  if (REASONS[stored]) return REASONS[stored];
  if (/recipient|mailbox|user unknown|no such user|does not comply|\b5\.1\.\d/i.test(stored)) return 'The client’s email address was refused';
  if (/connection|timed? ?out|could not be established|network/i.test(stored)) return 'The mail server couldn’t be reached';
  return 'The mail server didn’t accept the email';
}

/** Not sent, and waiting for a person to send it again, call the client or dismiss it. */
export const needsAction = (r: ReminderDelivery) => r.status === 'needs_attention' || r.status === 'failed';

/** When the email goes or went out, or why it didn’t. */
export function reminderTiming(r: ReminderDelivery): string {
  switch (r.status) {
    case 'accepted':
      return `Email sent ${formatDate(r.sent_at ?? r.scheduled_send_on)}`;
    case 'claimed':
      return 'Sending now';
    case 'failed':
    case 'needs_attention': {
      const why = reason(r) ?? 'The email was not sent';
      return r.next_attempt_at && r.sending_enabled ? `${why}. Trying again ${formatDate(r.next_attempt_at)}` : why;
    }
    case 'cancelled':
      return reason(r) ?? 'Email cancelled';
    default: {
      const due = r.scheduled_send_on.slice(0, 10) <= todayIso();
      if (!r.sending_enabled) return due ? 'Waiting until emails are switched on' : `Planned for ${formatDate(r.scheduled_send_on)} (emails are off)`;
      return due ? 'Email goes out within the hour' : `Email goes out ${formatDate(r.scheduled_send_on)}`;
    }
  }
}
