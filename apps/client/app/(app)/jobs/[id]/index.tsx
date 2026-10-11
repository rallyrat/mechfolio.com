import * as DocumentPicker from 'expo-document-picker';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { uploadAttachment } from '@/src/api/attachments';
import { ApiError } from '@/src/api/client';
import {
  addChecklistItem,
  addJobPart,
  getJob,
  removeJobPart,
  updateChecklistItem,
  updateJob,
} from '@/src/api/jobs';
import type { ChecklistItemStatus, WorkJob } from '@/src/api/types';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { SaveIndicator, type SaveState } from '@/src/components/ui/SaveIndicator';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing, typography, fontFamily } from '@/src/theme/tokens';
import { vehicleTitle } from '@/src/utils/format';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const jobId = Number(id);
  const router = useRouter();
  const { isDeveloper } = useAuth();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [job, setJob] = useState<WorkJob | null>(null);
  const [notes, setNotes] = useState('');
  const [partDescription, setPartDescription] = useState('');
  const [partQuantity, setPartQuantity] = useState('1');
  const [customTask, setCustomTask] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const j = await getJob(jobId);
      setJob(j);
      setNotes(j.notes ?? '');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load job');
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    load();
  }, [load]);

  const saveNotes = async () => {
    if (!job || job.status === 'completed') return;
    setSaveState('saving');
    try {
      const updated = await updateJob(job.id, { notes, version: job.version });
      setJob(updated);
      setSaveState('saved');
    } catch (e) {
      setSaveState('error');
      if (e instanceof ApiError && e.isVersionConflict) {
        load();
      }
    }
  };

  const setChecklist = async (itemId: number, status: ChecklistItemStatus) => {
    if (!job) return;
    const item = await updateChecklistItem(job.id, itemId, { status });
    setJob({
      ...job,
      checklist_items: job.checklist_items?.map((i) => (i.id === itemId ? item : i)),
    });
  };

  const markInProgress = async () => {
    if (!job) return;
    const updated = await updateJob(job.id, { status: 'in_progress', version: job.version });
    setJob(updated);
  };

  const pickPhoto = async () => {
    if (!job) return;
    const res = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
    if (res.canceled || !res.assets[0]) return;
    const asset = res.assets[0];
    await uploadAttachment({
      attachable_type: 'work_job',
      attachable_id: job.id,
      category: 'work_photo',
      file: { uri: asset.uri, name: asset.fileName ?? 'photo.jpg', mimeType: asset.mimeType ?? 'image/jpeg' },
    });
  };

  if (loading) return <LoadingState />;
  if (error || !job) return <ErrorState message={error ?? 'Job not found'} onRetry={load} />;

  const readOnly = job.status === 'completed' || job.status === 'cancelled';

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title={job.vehicle ? vehicleTitle(job.vehicle) : `Job #${job.id}`}
        subtitle={`${job.type} · ${job.performed_on}`}
        trailing={<StatusBadge kind="job" status={job.status} />}
      />

      {job.status === 'draft' ? (
        <Button label="Mark in progress" onPress={markInProgress} style={{ marginBottom: spacing.md }} />
      ) : null}

      <Section title="Checklist" colors={colors}>
        {(job.checklist_items ?? []).map((item) => (
          <View key={item.id} style={[styles.checkRow, { borderBottomColor: colors.border }]}>
            <Text style={{ flex: 1, color: colors.text, fontFamily: fontFamily.medium }}>{item.label}</Text>
            {!readOnly ? (
              <View style={styles.checkActions}>
                {(['pending', 'completed', 'not_applicable'] as ChecklistItemStatus[]).map((s) => (
                  <Button
                    key={s}
                    label={s === 'not_applicable' ? 'N/A' : s === 'completed' ? 'Done' : 'Pending'}
                    variant={item.status === s ? 'primary' : 'ghost'}
                    onPress={() => setChecklist(item.id, s)}
                  />
                ))}
              </View>
            ) : (
              <Text style={{ color: colors.mutedText }}>{item.status}</Text>
            )}
          </View>
        ))}
      </Section>

      <Section title="Notes" colors={colors}>
        <TextField
          label="Workshop notes"
          value={notes}
          onChangeText={setNotes}
          multiline
          editable={!readOnly}
        />
        {!readOnly ? (
          <>
            <SaveIndicator state={saveState} />
            <Button label="Save notes" variant="secondary" onPress={saveNotes} />
          </>
        ) : null}
      </Section>

      <Section title="Parts" colors={colors}>
        {(job.parts ?? []).length === 0 ? (
          <Text style={{ color: colors.mutedText }}>No parts recorded on this job.</Text>
        ) : (
          job.parts?.map((p) => (
            <View key={p.id} style={{ gap: spacing.xs }}>
              <ListRow title={p.description} subtitle={`Qty ${p.quantity}`} />
              {!readOnly ? (
                <Button
                  label="Remove part"
                  variant="ghost"
                  onPress={async () => {
                    await removeJobPart(job.id, p.id);
                    load();
                  }}
                />
              ) : null}
            </View>
          ))
        )}
        {!readOnly ? (
          <>
            <TextField
              label="Part description"
              value={partDescription}
              onChangeText={setPartDescription}
            />
            <TextField
              label="Quantity"
              value={partQuantity}
              onChangeText={setPartQuantity}
              keyboardType="decimal-pad"
            />
            <Button
              label="Add part"
              variant="secondary"
              onPress={async () => {
                if (!partDescription.trim()) return;
                await addJobPart(job.id, {
                  description: partDescription.trim(),
                  quantity: Number(partQuantity) || 1,
                });
                setPartDescription('');
                setPartQuantity('1');
                load();
              }}
            />
          </>
        ) : null}
      </Section>

      {!readOnly ? (
        <Section title="Custom task" colors={colors}>
          <TextField label="Task label" value={customTask} onChangeText={setCustomTask} />
          <Button
            label="Add checklist task"
            variant="secondary"
            onPress={async () => {
              if (!customTask.trim()) return;
              await addChecklistItem(job.id, customTask.trim());
              setCustomTask('');
              load();
            }}
          />
        </Section>
      ) : null}

      <Section title="Photos" colors={colors}>
        {!readOnly ? <Button label="Add work photo" variant="secondary" onPress={pickPhoto} /> : null}
        <Button
          label="Attach document"
          variant="ghost"
          onPress={async () => {
            if (!job) return;
            const doc = await DocumentPicker.getDocumentAsync();
            if (doc.canceled || !doc.assets?.[0]) return;
            const asset = doc.assets[0];
            await uploadAttachment({
              attachable_type: 'work_job',
              attachable_id: job.id,
              category: 'other',
              file: { uri: asset.uri, name: asset.name, mimeType: asset.mimeType ?? undefined },
            });
          }}
        />
      </Section>

      {!readOnly ? (
        <Button
          label="Review & complete"
          onPress={() => router.push(`/(app)/jobs/${job.id}/complete`)}
          style={{ marginTop: spacing.lg }}
        />
      ) : (
        <View style={{ marginTop: spacing.lg, gap: spacing.sm }}>
          <Text style={{ color: colors.mutedText }}>
            This job is closed and cannot be edited casually.
          </Text>
          {isDeveloper && job.status === 'completed' ? (
            <Button
              label="Amend record"
              variant="secondary"
              onPress={() => router.push(`/(app)/jobs/${job.id}/amend`)}
            />
          ) : null}
        </View>
      )}
    </ScrollView>
  );
}

function Section({
  title,
  children,
  colors,
}: {
  title: string;
  children: React.ReactNode;
  colors: { text: string; border: string; surface: string };
}) {
  return (
    <View style={{ marginBottom: spacing.lg, gap: spacing.sm }}>
      <Text style={{ fontFamily: fontFamily.semibold, color: colors.text, fontSize: typography.secondary }}>
        {title.toUpperCase()}
      </Text>
      <View style={{ borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border, borderRadius: radius.panel, backgroundColor: colors.surface, overflow: 'hidden', padding: spacing.md, gap: spacing.sm }}>
        {children}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  checkRow: {
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing.sm,
  },
  checkActions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
  },
});
