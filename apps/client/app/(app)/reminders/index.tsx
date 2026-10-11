import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { listReminders } from '@/src/api/reminders';
import type { ReminderDelivery } from '@/src/api/types';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius, spacing, typography } from '@/src/theme/tokens';
import { clientDisplayName, formatDate, reminderFilterBucket, vehicleTitle } from '@/src/utils/format';

type Bucket = 'upcoming' | 'overdue' | 'needs_attention';

const FILTERS: { key: Bucket; label: string }[] = [
  { key: 'upcoming', label: 'Upcoming' },
  { key: 'overdue', label: 'Overdue' },
  { key: 'needs_attention', label: 'Needs attention' },
];

export default function RemindersIndex() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const router = useRouter();
  const [filter, setFilter] = useState<Bucket>('upcoming');
  const [items, setItems] = useState<ReminderDelivery[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const page = await listReminders();
      setItems(page.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load reminders');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => items.filter((r) => reminderFilterBucket(r) === filter),
    [items, filter],
  );

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
    >
      <ScreenHeader title="Reminders" subtitle="Service emails scheduled for clients." />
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
        {filtered.map((r) => (
          <ListRow
            key={r.id}
            title={r.vehicle ? vehicleTitle(r.vehicle) : `Vehicle #${r.vehicle_id}`}
            subtitle={`Due ${formatDate(r.due_on)} · send ${formatDate(r.scheduled_send_on)}${
              r.client ? ` · ${clientDisplayName(r.client)}` : ''
            }`}
            meta={<StatusBadge kind="reminder" status={r.status} />}
            onPress={() =>
              r.vehicle_id ? router.push(`/(app)/vehicles/${r.vehicle_id}/reminders`) : undefined
            }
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
