import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { addChecklistItem, updateChecklistItem } from '@/src/api/jobs';
import type { ChecklistItemStatus, JobChecklistItem, WorkJob } from '@/src/api/types';
import { CheckIcon, MinusIcon } from '@/src/components/ui/icons';
import { InlineAdd } from '@/src/components/ui/InlineAdd';
import { ListGroup, Section } from '@/src/components/ui/List';
import { SegmentProgress } from '@/src/components/ui/SegmentProgress';
import { Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';
import { errorMessage } from '@/src/utils/errors';
import { formatDate } from '@/src/utils/format';
import { tapFeedback } from '@/src/utils/haptics';
import { spacePress } from '@/src/utils/keys';

export function countTasks(items: JobChecklistItem[]) {
  const done = items.filter((i) => i.status === 'completed').length;
  const skipped = items.filter((i) => i.status === 'not_applicable').length;
  return { total: items.length, done, skipped, pending: items.length - done - skipped };
}

type Props = {
  jobId: number;
  items: JobChecklistItem[];
  readOnly: boolean;
  /** Why tasks were left open, on a finished job. */
  left?: WorkJob['checklist_acknowledgement'];
  /** Receives an updater, so quick taps on several tasks never overwrite each other. */
  onChange: (update: (items: JobChecklistItem[]) => JobChecklistItem[]) => void;
};

/** Tap anywhere on a task to tick it. N/A is the rarer choice, so it is smaller and to the side. */
export function Checklist({ jobId, items, readOnly, left, onChange }: Props) {
  const toast = useToast();
  const { total, done, skipped } = countTasks(items);
  const replace = (next: JobChecklistItem) => onChange((all) => all.map((i) => (i.id === next.id ? next : i)));

  const setStatus = async (item: JobChecklistItem, status: ChecklistItemStatus) => {
    tapFeedback();
    replace({ ...item, status });
    try {
      replace(await updateChecklistItem(jobId, item.id, { status, notes: item.notes }));
    } catch (e) {
      replace(item);
      toast.error(errorMessage(e, `“${item.label}” wasn’t saved.`));
    }
  };

  const add = async (label: string) => {
    try {
      const item = await addChecklistItem(jobId, label);
      onChange((all) => [...all, item]);
      return true;
    } catch (e) {
      toast.error(errorMessage(e, 'The task wasn’t added.'));
      return false;
    }
  };

  return (
    <Section
      title="Checklist"
      action={
        total ? (
          <Txt variant="label" tone="muted" accessibilityLiveRegion="polite">
            {done + skipped} of {total}
          </Txt>
        ) : undefined
      }
    >
      <SegmentProgress total={total} done={done} skipped={skipped} />
      {left ? (
        <Notice tone="warning" title="Completed with tasks left open">
          {`“${left.reason}”\n${[left.by, formatDate(left.at)].filter(Boolean).join(', ')}`}
        </Notice>
      ) : null}
      {items.length ? (
        <ListGroup>
          {items.map((i) => (
            <Task key={i.id} item={i} readOnly={readOnly} onSet={(s) => setStatus(i, s)} />
          ))}
        </ListGroup>
      ) : (
        <Txt variant="secondary" tone="muted">
          {readOnly ? 'No tasks were recorded.' : 'No checklist for this type of job. Add tasks below if you need them.'}
        </Txt>
      )}
      {readOnly ? null : <InlineAdd label="Add a task" buttonLabel="Add task" onAdd={add} />}
    </Section>
  );
}

function Task({ item, readOnly, onSet }: { item: JobChecklistItem; readOnly: boolean; onSet: (s: ChecklistItemStatus) => void }) {
  const { colors } = useTheme();
  const done = item.status === 'completed';
  const na = item.status === 'not_applicable';

  const box = (
    <View
      style={[
        styles.box,
        {
          borderColor: done ? colors.success : na ? colors.surfaceSelected : colors.controlBorder,
          backgroundColor: done ? colors.success : na ? colors.surfaceSelected : colors.surface,
        },
        colorTransition,
      ]}
    >
      {done ? <CheckIcon size={16} color={colors.surface} weight="bold" /> : na ? <MinusIcon size={16} color={colors.mutedText} weight="bold" /> : null}
    </View>
  );
  const label = (
    <Txt tone={done || na ? 'muted' : 'default'} style={styles.label}>
      {item.label}
    </Txt>
  );

  if (readOnly) {
    return (
      <View style={styles.row} accessible accessibilityLabel={`${item.label}: ${done ? 'done' : na ? 'not applicable' : 'not done'}`}>
        <View style={styles.main}>
          {box}
          {label}
          <Txt variant="secondary" tone={done || na ? 'muted' : 'warning'}>
            {done ? 'Done' : na ? 'N/A' : 'Not done'}
          </Txt>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <Pressable
        accessibilityRole="checkbox"
        accessibilityLabel={item.label}
        accessibilityState={{ checked: done }}
        aria-checked={done}
        onPress={() => onSet(done ? 'pending' : 'completed')}
        {...spacePress(() => onSet(done ? 'pending' : 'completed'))}
        style={(state) => [
          styles.main,
          { backgroundColor: state.pressed ? colors.surfaceMuted : (state as PressState).hovered ? colors.surfaceHover : 'transparent' },
          colorTransition,
        ]}
      >
        {box}
        {label}
      </Pressable>
      <Pressable
        accessibilityRole="switch"
        accessibilityLabel={`${item.label}: not applicable`}
        accessibilityState={{ checked: na }}
        aria-checked={na}
        onPress={() => onSet(na ? 'pending' : 'not_applicable')}
        {...spacePress(() => onSet(na ? 'pending' : 'not_applicable'))}
        style={(state) => [
          styles.na,
          {
            backgroundColor: na ? colors.surfaceSelected : (state as PressState).hovered || state.pressed ? colors.surfaceMuted : 'transparent',
          },
          colorTransition,
        ]}
      >
        <Txt variant="label" tone={na ? 'default' : 'subtle'}>
          N/A
        </Txt>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'stretch' },
  main: { flex: 1, minWidth: 0, minHeight: 54, flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingHorizontal: spacing.lg, paddingVertical: 10 },
  box: { width: 26, height: 26, borderRadius: 6, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  label: { flex: 1 },
  na: { width: 52, margin: 4, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
});
