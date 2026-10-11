import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { listChecklistTemplates, updateChecklistTemplate } from '@/src/api/admin';
import type { ChecklistTemplate } from '@/src/api/types';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';

export default function ChecklistTemplatesScreen() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [templates, setTemplates] = useState<ChecklistTemplate[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setTemplates(await listChecklistTemplates());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load templates');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: pageInset }}>
      <ScreenHeader title="Checklist templates" subtitle="Used when seeding new service jobs." />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {templates.map((t) => (
          <ListRow
            key={t.id}
            title={t.name}
            subtitle={`${t.items?.length ?? 0} items`}
            meta={
              <StatusBadge
                kind="custom"
                label={t.is_active ? 'Active' : 'Inactive'}
                tone={t.is_active ? 'success' : 'muted'}
              />
            }
            onPress={async () => {
              await updateChecklistTemplate(t.id, { is_active: !t.is_active });
              load();
            }}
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
