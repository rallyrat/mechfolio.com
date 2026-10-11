import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { getClient } from '@/src/api/clients';
import type { Client } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { clientDisplayName, vehicleTitle } from '@/src/utils/format';
import { radius, spacing } from '@/src/theme/tokens';

export default function ClientDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const clientId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setClient(await getClient(clientId));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load client');
    } finally {
      setLoading(false);
    }
  }, [clientId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !client) return <ErrorState message={error ?? 'Client not found'} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
    >
      <ScreenHeader
        title={clientDisplayName(client)}
        subtitle={[client.phone, client.email].filter(Boolean).join(' · ') || undefined}
        trailing={
          <Button label="Edit" variant="secondary" onPress={() => router.push(`/(app)/clients/${client.id}/edit`)} />
        }
      />
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {(client.vehicles ?? []).map((v) => (
          <ListRow
            key={v.id}
            title={vehicleTitle(v)}
            onPress={() => router.push(`/(app)/vehicles/${v.id}`)}
          />
        ))}
      </View>
      <Button
        label="Add vehicle"
        onPress={() => router.push({ pathname: '/(app)/vehicles/new', params: { client_id: String(client.id) } })}
        style={{ marginTop: spacing.lg }}
      />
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
