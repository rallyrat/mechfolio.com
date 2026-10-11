import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { ApiError } from '@/src/api/client';
import { listClients } from '@/src/api/clients';
import { getVehicle, transferVehicle } from '@/src/api/vehicles';
import type { Client, Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { clientDisplayName, vehicleTitle } from '@/src/utils/format';

export default function TransferVehicleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [clients, setClients] = useState<Client[]>([]);
  const [filter, setFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [v, page] = await Promise.all([getVehicle(vehicleId), listClients()]);
      setVehicle(v);
      setClients(page.data.filter((c) => c.id !== v.client_id));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = clients.filter((c) => {
    const q = filter.trim().toLowerCase();
    if (!q) return true;
    return (
      clientDisplayName(c).toLowerCase().includes(q) ||
      (c.phone ?? '').toLowerCase().includes(q) ||
      (c.email ?? '').toLowerCase().includes(q)
    );
  });

  const submit = async () => {
    if (!vehicle || !selectedId) return;
    setSaving(true);
    setError(null);
    try {
      await transferVehicle(vehicle.id, { client_id: selectedId, version: vehicle.version });
      router.replace(`/(app)/vehicles/${vehicle.id}`);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't transfer — retry");
      if (e instanceof ApiError && e.isVersionConflict) load();
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState />;
  if (error && !vehicle) return <ErrorState message={error} onRetry={load} />;
  if (!vehicle) return null;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader
        title="Transfer ownership"
        subtitle={vehicleTitle(vehicle)}
      />
      <Text style={{ color: colors.mutedText }}>
        Past jobs keep the client at the time of work. Future reminders use the new owner.
      </Text>
      <Text style={{ color: colors.text }}>
        Current owner:{' '}
        {vehicle.client ? clientDisplayName(vehicle.client) : `Client #${vehicle.client_id}`}
      </Text>
      <TextField
        label="Find client"
        value={filter}
        onChangeText={setFilter}
        placeholder="Name, phone or email"
      />
      <View style={{ gap: spacing.xs }}>
        {filtered.length === 0 ? (
          <Text style={{ color: colors.mutedText }}>No other clients match.</Text>
        ) : (
          filtered.map((c) => (
            <ListRow
              key={c.id}
              title={clientDisplayName(c)}
              subtitle={[c.phone, c.email].filter(Boolean).join(' · ') || undefined}
              onPress={() => setSelectedId(c.id)}
              meta={
                selectedId === c.id ? (
                  <Text style={{ color: colors.accent }}>Selected</Text>
                ) : undefined
              }
            />
          ))
        )}
      </View>
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button
        label="Transfer vehicle"
        onPress={submit}
        loading={saving}
        disabled={!selectedId}
      />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
