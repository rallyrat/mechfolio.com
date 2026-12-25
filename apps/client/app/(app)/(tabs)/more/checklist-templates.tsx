import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { createChecklistTemplate, listChecklistTemplates, updateChecklistTemplate } from '@/src/api/admin';
import type { ChecklistTemplate } from '@/src/api/types';
import { Button, IconButton } from '@/src/components/ui/Button';
import { ListChecksIcon, PlusIcon, XIcon } from '@/src/components/ui/icons';
import { InlineAdd } from '@/src/components/ui/InlineAdd';
import { ListGroup, Panel, Section } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { EmptyState, ErrorState, Notice } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { TextField } from '@/src/components/ui/TextField';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { useForm } from '@/src/hooks/useForm';
import { useResource } from '@/src/hooks/useResource';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';

export default function ChecklistTemplatesScreen() {
  const toast = useToast();
  const { data: templates, error, retry, reload, refresh, refreshing } = useResource(listChecklistTemplates, [], 'Checklists didn’t load.');
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState<number | null>(null);

  const use = async (t: ChecklistTemplate) => {
    setBusy(t.id);
    try {
      await updateChecklistTemplate(t.id, { is_active: true });
      toast.success(`New service jobs now use ${t.name}.`);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, 'The checklist wasn’t changed.'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen width="form" refreshing={refreshing} onRefresh={refresh}>
      <ScreenHeader
        title="Checklists"
        subtitle="New service jobs get the tasks of the checklist in use. Jobs already started keep theirs."
        trail={[{ label: 'More', href: '/more' }]}
        actions={creating ? undefined : <Button label="New checklist" icon={PlusIcon} onPress={() => setCreating(true)} />}
      />
      {creating ? (
        <NewChecklist
          current={templates?.find((t) => t.is_active)?.name}
          onClose={() => setCreating(false)}
          onSaved={async () => {
            setCreating(false);
            await reload();
          }}
        />
      ) : null}
      {templates ? (
        templates.length ? (
          templates.map((t) => (
            <Section
              key={t.id}
              title={t.name}
              action={
                t.is_active ? (
                  <StatusBadge kind="custom" tone="success" label="In use" />
                ) : (
                  <Button label="Use this" accessibilityLabel={`Use ${t.name}`} variant="ghost" inline loading={busy === t.id} onPress={() => use(t)} />
                )
              }
            >
              <Panel gap={spacing.sm}>
                {(t.items ?? []).map((i, n) => (
                  <View key={i.id} style={styles.task}>
                    <Txt tone="subtle" style={styles.number}>
                      {n + 1}
                    </Txt>
                    <Txt style={styles.fill}>{i.label}</Txt>
                  </View>
                ))}
              </Panel>
            </Section>
          ))
        ) : (
          <EmptyState icon={ListChecksIcon} title="No checklists yet" message="Without one, new service jobs start with an empty checklist." />
        )
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <ListSkeleton rows={5} plate={false} />
      )}
    </Screen>
  );
}

function NewChecklist({ current, onClose, onSaved }: { current?: string; onClose: () => void; onSaved: () => Promise<void> }) {
  const toast = useToast();
  const { values, set, errors, error, setError, check, fail, dirty } = useForm({ name: '', tasks: [] as string[] });
  const [saving, setSaving] = useState(false);
  const { dialog } = useUnsavedChanges(dirty && !saving);

  const save = async () => {
    const ok = check({
      name: values.name.trim() ? undefined : 'Name the checklist.',
      tasks: values.tasks.length ? undefined : 'Add at least one task.',
    });
    setError(null);
    if (!ok) return;
    setSaving(true);
    try {
      await createChecklistTemplate({ name: values.name.trim(), items: values.tasks.map((label) => ({ label })) });
      toast.success('Checklist saved. New service jobs use it.');
      await onSaved();
    } catch (e) {
      fail(e, 'The checklist wasn’t saved.');
      setSaving(false);
    }
  };

  return (
    <Section title="New checklist">
      <Panel>
        {error ? <Notice tone="error">{error}</Notice> : null}
        <TextField label="Name" required value={values.name} onChangeText={set('name')} placeholder="Annual service, petrol" error={errors.name} />
        {values.tasks.length ? (
          <ListGroup>
            {values.tasks.map((t, n) => (
              <View key={`${n}-${t}`} style={styles.draft}>
                <Txt style={styles.fill}>{t}</Txt>
                <IconButton icon={XIcon} label={`Remove ${t}`} onPress={() => set('tasks')(values.tasks.filter((_, i) => i !== n))} />
              </View>
            ))}
          </ListGroup>
        ) : null}
        <InlineAdd
          label="Task"
          buttonLabel="Add task"
          placeholder="Check brake fluid level"
          onAdd={async (t) => {
            set('tasks')([...values.tasks, t]);
            return true;
          }}
        />
        {errors.tasks ? (
          <Txt variant="secondary" tone="error">
            {errors.tasks}
          </Txt>
        ) : null}
        {current ? (
          <Txt variant="secondary" tone="muted">
            {`Once saved, new service jobs use this checklist instead of ${current}.`}
          </Txt>
        ) : null}
        <View style={styles.actions}>
          <Button label="Save checklist" onPress={save} loading={saving} />
          <Button label="Cancel" variant="ghost" onPress={onClose} />
        </View>
      </Panel>
      {dialog}
    </Section>
  );
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  task: { flexDirection: 'row', gap: spacing.md },
  number: { width: 20, textAlign: 'right' },
  fill: { flex: 1, minWidth: 0 },
  draft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingLeft: spacing.lg, paddingRight: 4, minHeight: 48 },
});
