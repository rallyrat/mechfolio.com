import React from 'react';

import { Notice } from '@/src/components/ui/States';

/** Shown wherever reminders are listed or set up while the server does not send them. */
export function EmailsOffNotice() {
  return (
    <Notice tone="warning" title="Reminder emails are switched off">
      Clients get no emails for now. Call them when a service is due.
    </Notice>
  );
}
