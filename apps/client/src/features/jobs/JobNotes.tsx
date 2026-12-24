import React from 'react';

import { Button } from '@/src/components/ui/Button';
import { Panel, Section } from '@/src/components/ui/List';
import { TextField } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';

/** Notes keep their own save button because they are long and typed between other tasks. */
export function JobNotes({
  value,
  dirty,
  saving,
  readOnly,
  onChange,
  onSave,
}: {
  value: string;
  dirty: boolean;
  saving: boolean;
  readOnly: boolean;
  onChange: (v: string) => void;
  onSave: () => void;
}) {
  if (readOnly) {
    return (
      <Section title="Notes">
        {value ? (
          <Panel>
            <Txt selectable>{value}</Txt>
          </Panel>
        ) : (
          <Txt variant="secondary" tone="muted">
            No notes were written.
          </Txt>
        )}
      </Section>
    );
  }
  return (
    <Section title="Notes">
      <TextField label="Workshop notes" value={value} onChangeText={onChange} multiline placeholder="What you found, what you did, what to check next time" />
      {dirty ? <Button label="Save notes" variant="secondary" onPress={onSave} loading={saving} style={{ alignSelf: 'flex-start' }} /> : null}
    </Section>
  );
}
