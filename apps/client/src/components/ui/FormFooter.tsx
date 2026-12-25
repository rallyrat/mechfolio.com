import React from 'react';

import { Button } from '@/src/components/ui/Button';
import { useResponsive } from '@/src/hooks/useResponsive';

/** Save and cancel. Save stretches under the thumb on phones. `other` is a second way to save. */
export function FormFooter({
  label,
  onSave,
  onCancel,
  saving,
  disabled,
  other,
}: {
  label: string;
  onSave: () => void;
  onCancel?: () => void;
  saving: boolean;
  disabled?: boolean;
  other?: { label: string; onPress: () => void; saving: boolean };
}) {
  const { isMobile } = useResponsive();
  const grow = isMobile && { flex: 1 };
  const second = other ? <Button label={other.label} variant="secondary" onPress={other.onPress} loading={other.saving} disabled={saving} /> : null;
  return (
    <>
      {onCancel && isMobile && !other ? <Button label="Cancel" variant="secondary" onPress={onCancel} /> : null}
      {isMobile ? second : null}
      <Button label={label} onPress={onSave} loading={saving} disabled={disabled || other?.saving} style={grow} />
      {isMobile ? null : second}
      {onCancel && !isMobile ? <Button label="Cancel" variant="ghost" onPress={onCancel} /> : null}
    </>
  );
}
