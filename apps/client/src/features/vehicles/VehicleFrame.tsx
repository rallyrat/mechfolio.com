import { useRouter } from 'expo-router';
import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, View } from 'react-native';

import type { Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { PencilSimpleIcon, PhoneIcon, PlusIcon, WrenchIcon } from '@/src/components/ui/icons';
import { RegPlate } from '@/src/components/ui/RegPlate';
import { Breadcrumbs, Screen } from '@/src/components/ui/Screen';
import { ListSkeleton, SkeletonBlock } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { Txt } from '@/src/components/ui/Txt';
import { useVehicle } from '@/src/features/vehicles/VehicleContext';
import { usePageTitle } from '@/src/hooks/usePageTitle';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing } from '@/src/theme/tokens';
import { colorTransition, edgeToEdge, type PressState } from '@/src/theme/web';
import { clientDisplayName, formatDistance, vehicleName } from '@/src/utils/format';
import { useLinkProps } from '@/src/utils/links';

export type VehicleTab = 'overview' | 'history' | 'documents' | 'reminders';

const TABS: { key: VehicleTab; label: string; path: string }[] = [
  { key: 'overview', label: 'Overview', path: '' },
  { key: 'history', label: 'History', path: '/history' },
  { key: 'documents', label: 'Documents', path: '/documents' },
  { key: 'reminders', label: 'Reminders', path: '/reminders' },
];

/** The job a mechanic would carry on with: one in progress, else the newest draft. */
export function openJobOf(v: Vehicle) {
  const jobs = [...(v.work_jobs ?? [])].sort((a, b) => b.id - a.id);
  return jobs.find((j) => j.status === 'in_progress') ?? jobs.find((j) => j.status === 'draft') ?? null;
}

function Tabs({ id, tab, pane }: { id: number; tab: VehicleTab; pane?: boolean }) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const link = useLinkProps();
  return (
    <ScrollView
      {...edgeToEdge}
      horizontal
      showsHorizontalScrollIndicator={false}
      role="navigation"
      aria-label="Vehicle sections"
      style={[styles.tabsScroll, { borderBottomColor: colors.border }]}
      contentContainerStyle={styles.tabs}
    >
      {TABS.map((t) => {
        const active = t.key === tab;
        return (
          <Pressable
            key={t.key}
            {...link(pane && t.key === 'overview' ? `/search/${id}` : `/vehicles/${id}${t.path}`, { mode: pane ? 'push' : 'replace' })}
            accessibilityState={{ selected: active }}
            aria-current={active ? 'page' : undefined}
            style={(state) => [
              styles.tab,
              {
                minHeight: Math.max(controlHeight, 44),
                borderBottomColor: active
                  ? colors.accent
                  : (state as PressState).hovered
                    ? colors.controlBorder
                    : 'transparent',
              },
              colorTransition,
            ]}
          >
            <Txt variant="label" tone={active ? 'default' : 'muted'} style={active && { fontFamily: fontFamily.semibold }}>
              {t.label}
            </Txt>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

/** Header, actions and tabs shared by every view of a vehicle. */
export function VehicleFrame({
  tab,
  pane,
  overlay,
  onRefresh,
  children,
}: {
  tab: VehicleTab;
  /** Beside search on desktop. */
  pane?: boolean;
  overlay?: React.ReactNode;
  onRefresh?: () => void;
  children: (vehicle: Vehicle) => React.ReactNode;
}) {
  const router = useRouter();
  const { isMobile } = useResponsive();
  const { id, data: vehicle, loading, error, retry, refresh, refreshing } = useVehicle();
  usePageTitle(vehicle ? [vehicle.plate_display, tab !== 'overview' && tab].filter(Boolean).join(' ') : undefined);
  const trail = [{ label: 'Vehicles', href: '/vehicles' }];
  const crumbs = pane ? null : <Breadcrumbs trail={trail} current={vehicle?.plate_display} />;

  if (!vehicle) {
    return (
      <Screen>
        {crumbs}
        {loading ? (
          <View style={styles.loading}>
            <SkeletonBlock width={170} height={50} />
            <SkeletonBlock width={220} height={24} />
            <ListSkeleton rows={4} plate={false} />
          </View>
        ) : (
          <ErrorState message={error ?? 'This vehicle doesn’t exist.'} onRetry={retry} />
        )}
      </Screen>
    );
  }

  const client = vehicle.client;
  const open = openJobOf(vehicle);
  const primary = open ? (
    <Button
      label={open.status === 'in_progress' ? 'Continue job' : 'Open draft job'}
      icon={WrenchIcon}
      onPress={() => router.push(`/jobs/${open.id}`)}
      style={isMobile && styles.grow}
    />
  ) : (
    <Button
      label="Start job"
      icon={PlusIcon}
      onPress={() => router.push({ pathname: '/jobs/new', params: { vehicle_id: String(id) } })}
      style={isMobile && styles.grow}
    />
  );
  const call = client?.phone ? (
    <Button
      label="Call"
      accessibilityLabel={`Call ${clientDisplayName(client)}`}
      icon={PhoneIcon}
      variant="secondary"
      onPress={() => Linking.openURL(`tel:${client.phone?.replace(/[^\d+]/g, '')}`)}
    />
  ) : null;

  return (
    <Screen
      overlay={overlay}
      refreshing={refreshing}
      onRefresh={() => {
        refresh();
        onRefresh?.();
      }}
      footer={
        isMobile ? (
          <>
            {call}
            {primary}
          </>
        ) : undefined
      }
    >
      <View style={styles.header}>
        {crumbs}
        <View style={styles.headRow}>
          <View style={[styles.identity, isMobile && styles.identityMobile]}>
            <RegPlate value={vehicle.plate_display} size="lg" />
            <View style={styles.names}>
              <Txt variant="title" level={1}>
                {vehicleName(vehicle)}
              </Txt>
              <View style={styles.meta}>
                {client ? <TextLink label={clientDisplayName(client)} href={`/clients/${client.id}`} /> : null}
                <Txt variant="label" tone="muted">
                  {[vehicle.year, formatDistance(vehicle.odometer_value, vehicle.odometer_unit)].filter(Boolean).join(' · ')}
                </Txt>
              </View>
            </View>
          </View>
          {isMobile ? null : (
            <View style={styles.actions}>
              {call}
              <Button label="Edit" icon={PencilSimpleIcon} variant="secondary" onPress={() => router.push(`/vehicles/${id}/edit`)} />
              {primary}
            </View>
          )}
        </View>
      </View>
      <Tabs id={id} tab={tab} pane={pane} />
      {children(vehicle)}
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: { gap: spacing.lg },
  grow: { flex: 1 },
  header: { gap: spacing.md },
  headRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: spacing.lg },
  identity: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.lg, flexShrink: 1 },
  identityMobile: { flexDirection: 'column', alignItems: 'flex-start', gap: spacing.md },
  names: { gap: 2, flexShrink: 1 },
  meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: 2 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
  tabsScroll: { flexGrow: 0, borderBottomWidth: 1 },
  tabs: { gap: spacing.xl },
  tab: { justifyContent: 'center', borderBottomWidth: 2 },
});
