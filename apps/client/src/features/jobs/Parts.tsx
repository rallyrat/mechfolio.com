import React, { useRef, useState } from 'react';
import { StyleSheet, type TextInput, View } from 'react-native';

import { addJobPart, removeJobPart } from '@/src/api/jobs';
import type { JobPart } from '@/src/api/types';
import { Button, IconButton } from '@/src/components/ui/Button';
import { XIcon } from '@/src/components/ui/icons';
import { ListGroup, Section } from '@/src/components/ui/List';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';
import { formatQuantity } from '@/src/utils/format';

type Props = {
  jobId: number;
  parts: JobPart[];
  readOnly: boolean;
  onChange: (update: (parts: JobPart[]) => JobPart[]) => void;
};

export function Parts({ jobId, parts, readOnly, onChange }: Props) {
  const toast = useToast();
  const { isMobile } = useResponsive();
  const nameRef = useRef<TextInput>(null);
  const [name, setName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);

  const add = async () => {
    // Accept a decimal comma: 4,5 litres of oil.
    const amount = Number(quantity.trim().replace(',', '.'));
    if (!name.trim() || busy) return;
    if (!(amount > 0)) {
      setError('Enter an amount.');
      return;
    }
    if (amount > 99_999) {
      setError('Up to 99,999.');
      return;
    }
    setBusy(true);
    try {
      const part = await addJobPart(jobId, { description: name.trim(), quantity: amount });
      onChange((all) => [...all, { ...part, work_job_id: jobId }]);
      setName('');
      setQuantity('1');
      nameRef.current?.focus();
    } catch (e) {
      toast.error(errorMessage(e, 'The part wasn’t added.'));
    } finally {
      setBusy(false);
    }
  };

  const remove = async (part: JobPart) => {
    onChange((all) => all.filter((p) => p.id !== part.id));
    try {
      await removeJobPart(jobId, part.id);
    } catch (e) {
      onChange((all) => [...all, part].sort((a, b) => a.id - b.id));
      toast.error(errorMessage(e, 'The part wasn’t removed.'));
    }
  };

  return (
    <Section title="Parts">
      {parts.length ? (
        <ListGroup>
          {parts.map((p) => (
            <View key={p.id} style={styles.part}>
              <Txt variant="bodyStrong" style={styles.qty} accessibilityLabel={`Quantity ${formatQuantity(p.quantity)}`}>
                {formatQuantity(p.quantity)}
              </Txt>
              <Txt style={styles.fill}>{p.description}</Txt>
              {readOnly ? null : <IconButton icon={XIcon} label={`Remove ${p.description}`} onPress={() => remove(p)} />}
            </View>
          ))}
        </ListGroup>
      ) : readOnly ? (
        <Txt variant="secondary" tone="muted">
          No parts were recorded.
        </Txt>
      ) : null}
      {readOnly ? null : (
        <View style={styles.form}>
          <View style={styles.fill}>
            <TextField ref={nameRef} label="Add a part" placeholder={isMobile ? 'Oil filter' : 'Oil filter, brake pads, 5W-30 oil'} value={name} onChangeText={setName} onSubmitEditing={add} submitBehavior="submit" maxLength={255} />
          </View>
          <View style={styles.qtyField}>
            <TextField
              label="Quantity"
              value={quantity}
              onChangeText={(t) => {
                setQuantity(t);
                setError(undefined);
              }}
              keyboardType="decimal-pad"
              inputMode="decimal"
              onSubmitEditing={add}
              selectTextOnFocus
              error={error}
            />
          </View>
          <Button label="Add" accessibilityLabel="Add part" variant="secondary" onPress={add} loading={busy} disabled={!name.trim()} style={styles.button} />
        </View>
      )}
    </Section>
  );
}

const styles = StyleSheet.create({
  part: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 52, paddingLeft: spacing.lg, paddingRight: spacing.sm, paddingVertical: 4 },
  qty: { minWidth: 36 },
  fill: { flex: 1, minWidth: 0 },
  form: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  qtyField: { width: 84 },
  button: { minHeight: 48, marginTop: 26 },
});
