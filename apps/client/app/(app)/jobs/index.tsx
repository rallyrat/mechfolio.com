import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { listJobs } from '@/src/api/jobs';
import type { JobStatus, WorkJob } from '@/src/api/types';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius, spacing, typography } from '@/src/theme/tokens';
import { formatDate, vehicleTitle } from '@/src/utils/format';

const FILTERS: { key: JobStatus | 'all'; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'in_progress', label: 'In progress' },
  { key: 'draft', label: 'Draft' },
  { key: 'completed', label: 'Completed' },
];

export default function JobsIndex() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const router = useRouter();
  const [filter, setFilter] = useState<JobStatus | 'all'>('all');
  const [jobs, setJobs] = useState<WorkJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listJobs();
      setJobs(page.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load jobs');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered =
    filter === 'all' ? jobs : jobs.filter((j) => j.status === filter);

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
    >
      <ScreenHeader title="Jobs" subtitle="Active and recent workshop jobs." />
      <View style={styles.filters}>
        {FILTERS.map((f) => {
          const active = filter === f.key;
          return (
            <Pressable
              key={f.key}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => setFilter(f.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? colors.accent : colors.surfaceMuted,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={{
                  color: active ? colors.onAccent : colors.text,
                  fontFamily: fontFamily.medium,
                  fontSize: typography.secondary,
                }}
              >
                {f.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}

      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {filtered.map((job) => (
          <ListRow
            key={job.id}
            title={job.vehicle ? vehicleTitle(job.vehicle) : `Job #${job.id}`}
            subtitle={`${job.type} · ${formatDate(job.performed_on)}`}
            meta={<StatusBadge kind="job" status={job.status} />}
            onPress={() => router.push(`/(app)/jobs/${job.id}`)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    minHeight: 44,
    justifyContent: 'center',
  },
  group: {
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
