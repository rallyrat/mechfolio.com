import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Panel, Section } from '@/src/components/ui/List';
import { Notice } from '@/src/components/ui/States';
import { TextField } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { spacing } from '@/src/theme/tokens';

/** Notes keep their own save button because they are long and typed between other tasks. */
export function JobNotes({
  value,
  dirty,
  saving,
  readOnly,
  onChange,
  onSave,
  theirs,
  onResolve,
  unsaved,
}: {
  value: string;
  dirty: boolean;
  saving: boolean;
  readOnly: boolean;
  onChange: (v: string) => void;
  onSave: () => void;
  /** Notes someone else saved while these were being typed. Nothing is saved until one is chosen. */
  theirs: string | null;
  onResolve: (notes: string) => void;
  /** Typed here, but the job was closed by someone else before it was saved. */
  unsaved?: string;
}) {
  if (readOnly) {
    return (
      <Section title="Notes">
        {unsaved ? (
          <Notice tone="warning" title="Your notes weren’t saved: this job was closed while you were typing">
            <Txt variant="secondary" selectable>
              {unsaved}
            </Txt>
          </Notice>
        ) : null}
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
      {theirs !== null ? (
        <Notice tone="warning" title={theirs ? 'Someone else saved different notes' : 'Someone else cleared the notes'}>
          {theirs ? (
            <Txt variant="secondary" selectable>
              {theirs}
            </Txt>
          ) : null}
          <View style={styles.choices}>
            {theirs ? <Button label="Keep both" variant="secondary" onPress={() => onResolve(`${theirs}\n\n${value}`)} /> : null}
            <Button label="Use theirs" variant="secondary" onPress={() => onResolve(theirs)} />
            <Button label="Keep only mine" variant="secondary" onPress={() => onResolve(value)} />
          </View>
        </Notice>
      ) : dirty ? (
        <Button label="Save notes" variant="secondary" onPress={onSave} loading={saving} style={styles.save} />
      ) : null}
    </Section>
  );
}

const styles = StyleSheet.create({
  save: { alignSelf: 'flex-start' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginTop: spacing.sm },
});
