import React from 'react';

import { Button } from '@/src/components/ui/Button';
import { useResponsive } from '@/src/hooks/useResponsive';

/** Save and cancel. Save sits first on phones, where it stretches under the thumb. */
export function FormFooter({
  label,
  onSave,
  onCancel,
  saving,
  disabled,
}: {
  label: string;
  onSave: () => void;
  onCancel?: () => void;
  saving: boolean;
  disabled?: boolean;
}) {
  const { isMobile } = useResponsive();
  const grow = isMobile && { flex: 1 };
  return (
    <>
      {onCancel && isMobile ? <Button label="Cancel" variant="secondary" onPress={onCancel} /> : null}
      <Button label={label} onPress={onSave} loading={saving} disabled={disabled} style={grow} />
      {onCancel && !isMobile ? <Button label="Cancel" variant="ghost" onPress={onCancel} /> : null}
    </>
  );
}
