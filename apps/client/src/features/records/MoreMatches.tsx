import React from 'react';

import { Txt } from '@/src/components/ui/Txt';

/** Under search results that were cut off, so nobody takes a missing record for a new one. */
export function MoreMatches({ shown }: { shown: number }) {
  return (
    <Txt variant="secondary" tone="muted">
      Showing the first {shown}. Type more to narrow it down.
    </Txt>
  );
}
