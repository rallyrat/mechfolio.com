import { useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listReminders } from '@/src/api/reminders';
import type { ReminderDelivery } from '@/src/api/types';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { formatDate } from '@/src/utils/format';
import { radius, spacing } from '@/src/theme/tokens';

export default function VehicleRemindersTab() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [items, setItems] = useState<ReminderDelivery[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listReminders()
      .then((p) => setItems(p.data))
      .finally(() => setLoading(false));
  }, []);

  const forVehicle = useMemo(
    () => items.filter((r) => r.vehicle_id === vehicleId),
    [items, vehicleId],
  );

  if (loading) return <LoadingState />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset }}
    >
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {forVehicle.map((r) => (
          <ListRow
            key={r.id}
            title={`Due ${formatDate(r.due_on)}`}
            subtitle={`Send ${formatDate(r.scheduled_send_on)}`}
            meta={<StatusBadge kind="reminder" status={r.status} />}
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
