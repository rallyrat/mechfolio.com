import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { MagnifyingGlass, Plus } from 'phosphor-react-native';

import { createSearchRequestGuard } from '@/src/api/client';
import { search as searchApi } from '@/src/api/search';
import type { Client, SearchResult, Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { EmptyState } from '@/src/components/ui/EmptyState';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { useDebouncedValue } from '@/src/hooks/useDebouncedValue';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius, spacing, typography } from '@/src/theme/tokens';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { clientDisplayName, formatDate, vehicleTitle } from '@/src/utils/format';

type Props = {
  selectedVehicleId?: number;
  compact?: boolean;
};

export function SearchPanel({ selectedVehicleId, compact }: Props) {
  const { colors } = useTheme();
  const { pageInset, isDesktop } = useResponsive();
  const router = useRouter();
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, 300);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const guardRef = useRef(createSearchRequestGuard());

  const runSearch = useCallback(async (q: string) => {
    const { signal, id, isLatest } = guardRef.current.nextSignal();
    setLoading(true);
    setError(null);
    try {
      const data = await searchApi(q, signal);
      if (!isLatest(id)) return;
      setResult(data);
    } catch (e) {
      if (e instanceof Error && e.name === 'AbortError') return;
      if (!isLatest(id)) return;
      setError(e instanceof Error ? e.message : 'Search failed');
    } finally {
      if (isLatest(id)) setLoading(false);
    }
  }, []);

  useEffect(() => {
    runSearch(debounced);
  }, [debounced, runSearch]);

  const openVehicle = (id: number) => {
    if (isDesktop) {
      router.push(`/(app)/search/${id}`);
    } else {
      router.push(`/(app)/search/${id}`);
    }
  };

  const showRecent = !debounced.trim();
  const vehicles = showRecent ? result?.recent_vehicles ?? [] : result?.vehicles ?? [];
  const clients = showRecent ? [] : result?.clients ?? [];
  const noResults =
    !showRecent &&
    !loading &&
    result &&
    vehicles.length === 0 &&
    clients.length === 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
      >
        {!compact ? (
          <ScreenHeader
            title="Search"
            subtitle="Find a vehicle or client to start work."
          />
        ) : null}

        <View
          style={[
            styles.searchBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <MagnifyingGlass size={22} color={colors.mutedText} />
          <TextInput
            accessibilityLabel="Search plate, client, phone or VIN"
            placeholder="Search plate, client, phone or VIN…"
            placeholderTextColor={colors.mutedText}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="characters"
            autoCorrect={false}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

        <View style={styles.actions}>
          <Button
            label="Add client"
            variant="secondary"
            icon={<Plus size={18} color={colors.accent} />}
            onPress={() => router.push('/(app)/clients/new')}
          />
          <Button
            label="Add vehicle"
            variant="secondary"
            icon={<Plus size={18} color={colors.accent} />}
            onPress={() =>
              router.push({
                pathname: '/(app)/vehicles/new',
                params: result?.suggested_plate ? { plate: result.suggested_plate } : {},
              })
            }
          />
        </View>

        {result?.looks_like_plate && result.suggested_plate && debounced.trim() ? (
          <Text style={[styles.hint, { color: colors.info }]}>
            Plate suggestion: {result.suggested_plate}
          </Text>
        ) : null}

        {error ? <ErrorState message={error} onRetry={() => runSearch(debounced)} /> : null}
        {loading && !result ? <LoadingState message="Searching…" /> : null}

        {showRecent && vehicles.length > 0 ? (
          <Section title="Recent vehicles" colors={colors}>
            {vehicles.map((v) => (
              <VehicleRow
                key={v.id}
                vehicle={v}
                selected={selectedVehicleId === v.id}
                onPress={() => openVehicle(v.id)}
              />
            ))}
          </Section>
        ) : null}

        {clients.length > 0 ? (
          <Section title="Clients" colors={colors}>
            {clients.map((c) => (
              <ClientRow key={c.id} client={c} onPress={() => router.push(`/(app)/clients/${c.id}`)} />
            ))}
          </Section>
        ) : null}

        {vehicles.length > 0 && !showRecent ? (
          <Section title="Vehicles" colors={colors}>
            {vehicles.map((v) => (
              <VehicleRow
                key={v.id}
                vehicle={v}
                selected={selectedVehicleId === v.id}
                onPress={() => openVehicle(v.id)}
              />
            ))}
          </Section>
        ) : null}

        {noResults ? (
          <EmptyState
            title="No matches"
            message="Try a different plate, name, or phone — or create a new record."
            action={
              <View style={styles.actions}>
                <Button
                  label={`Create client “${debounced.slice(0, 24)}”`}
                  variant="primary"
                  onPress={() =>
                    router.push({
                      pathname: '/(app)/clients/new',
                      params: { hint: debounced },
                    })
                  }
                />
                {result?.looks_like_plate ? (
                  <Button
                    label={`Add vehicle ${result.suggested_plate ?? debounced}`}
                    variant="secondary"
                    onPress={() =>
                      router.push({
                        pathname: '/(app)/vehicles/new',
                        params: { plate: result.suggested_plate ?? debounced },
                      })
                    }
                  />
                ) : null}
              </View>
            }
          />
        ) : null}

        {showRecent && !loading && vehicles.length === 0 && !error ? (
          <EmptyState
            title="No recent vehicles"
            message="Search above or add a client and vehicle to get started."
          />
        ) : null}
      </ScrollView>
    </View>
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
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {children}
      </View>
    </View>
  );
}

function VehicleRow({
  vehicle,
  onPress,
  selected,
}: {
  vehicle: Vehicle;
  onPress: () => void;
  selected?: boolean;
}) {
  const { colors } = useTheme();
  const bits = [
    vehicle.client ? clientDisplayName(vehicle.client) : null,
    `${vehicle.odometer_value} ${vehicle.odometer_unit}`,
    vehicle.next_service_label
      ?? (vehicle.service_schedule?.next_due_on
        ? `Next service ${formatDate(vehicle.service_schedule.next_due_on)}`
        : 'No service due'),
  ].filter(Boolean);

  return (
    <ListRow
      title={vehicleTitle(vehicle)}
      subtitle={bits.join(' · ')}
      onPress={onPress}
      accessibilityLabel={`Vehicle ${vehicle.plate_display}`}
      meta={
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          {vehicle.active_job ? (
            <StatusBadge kind="job" status={vehicle.active_job.status} />
          ) : vehicle.open_job_count && vehicle.open_job_count > 0 ? (
            <Text style={{ color: colors.warning, fontFamily: fontFamily.medium, fontSize: typography.caption }}>
              {vehicle.open_job_count} open job{vehicle.open_job_count === 1 ? '' : 's'}
            </Text>
          ) : null}
          {selected ? (
            <Text style={{ fontFamily: fontFamily.medium, fontSize: typography.caption, color: colors.mutedText }}>
              Open
            </Text>
          ) : null}
        </View>
      }
    />
  );
}

function ClientRow({ client, onPress }: { client: Client; onPress: () => void }) {
  const subtitle = [client.phone, client.email].filter(Boolean).join(' · ');
  return (
    <ListRow
      title={clientDisplayName(client)}
      subtitle={subtitle || undefined}
      onPress={onPress}
    />
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    minHeight: 52,
    marginBottom: spacing.md,
  },
  searchInput: {
    flex: 1,
    fontFamily: fontFamily.regular,
    fontSize: typography.body,
    paddingVertical: spacing.sm,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  hint: {
    fontFamily: fontFamily.regular,
    fontSize: typography.secondary,
    marginBottom: spacing.md,
  },
  section: {
    marginTop: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: typography.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  group: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: radius.panel,
    overflow: 'hidden',
  },
});
