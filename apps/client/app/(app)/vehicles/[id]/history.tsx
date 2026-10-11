import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listJobs } from '@/src/api/jobs';
import type { WorkJob } from '@/src/api/types';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDate } from '@/src/utils/format';
import { radius, spacing } from '@/src/theme/tokens';

export default function VehicleHistoryTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [jobs, setJobs] = useState<WorkJob[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listJobs({ vehicle_id: vehicleId })
      .then((p) => setJobs(p.data))
      .finally(() => setLoading(false));
  }, [vehicleId]);

  if (loading) return <LoadingState />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset }}
    >
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {jobs.map((job) => (
          <ListRow
            key={job.id}
            title={`${job.type} · ${formatDate(job.performed_on)}`}
            meta={<StatusBadge kind="job" status={job.status} />}
            onPress={() => router.push(`/(app)/jobs/${job.id}`)}
          />
        ))}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
