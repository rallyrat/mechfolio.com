import React, { useRef, useState } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { TextField } from '@/src/components/ui/TextField';
import { spacing } from '@/src/theme/tokens';

/** One field and a button for adding rows to a list. Stays focused so several can be typed in a row. */
export function InlineAdd({
  label,
  buttonLabel,
  placeholder,
  onAdd,
}: {
  label: string;
  buttonLabel: string;
  placeholder?: string;
  /** Resolves to true when the row was added. */
  onAdd: (text: string) => Promise<boolean>;
}) {
  const ref = useRef<TextInput>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const value = text.trim();
    if (!value || busy) return;
    setBusy(true);
    if (await onAdd(value)) {
      setText('');
      ref.current?.focus();
    }
    setBusy(false);
  };

  return (
    <View style={styles.row}>
      <View style={styles.field}>
        <TextField ref={ref} label={label} placeholder={placeholder} value={text} onChangeText={setText} onSubmitEditing={submit} submitBehavior="submit" returnKeyType="done" maxLength={255} />
      </View>
      <Button label="Add" accessibilityLabel={buttonLabel} variant="secondary" onPress={submit} loading={busy} disabled={!text.trim()} style={styles.button} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm },
  field: { flex: 1, minWidth: 0 },
  button: { minHeight: 48 },
});
