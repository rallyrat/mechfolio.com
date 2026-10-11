import { useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { Linking, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Phone, Wrench } from 'phosphor-react-native';

import { ApiError } from '@/src/api/client';
import { listJobs } from '@/src/api/jobs';
import { getVehicle } from '@/src/api/vehicles';
import type { Vehicle, WorkJob } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing, typography, fontFamily } from '@/src/theme/tokens';
import { clientDisplayName, formatDate, vehicleTitle } from '@/src/utils/format';

type Props = {
  vehicleId: number;
  embedded?: boolean;
};

export function VehicleOverview({ vehicleId, embedded }: Props) {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const router = useRouter();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [inProgressJob, setInProgressJob] = useState<WorkJob | null>(null);
  const [draftJobs, setDraftJobs] = useState<WorkJob[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const v = await getVehicle(vehicleId);
      setVehicle(v);
      const jobs = await listJobs({ vehicle_id: vehicleId });
      const open = jobs.data.filter((j) => j.status === 'draft' || j.status === 'in_progress');
      setInProgressJob(open.find((j) => j.status === 'in_progress') ?? null);
      setDraftJobs(open.filter((j) => j.status === 'draft'));
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not load vehicle');
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <LoadingState />;
  if (error || !vehicle) {
    return <ErrorState message={error ?? 'Vehicle not found'} onRetry={load} />;
  }

  const client = vehicle.client;
  const schedule = vehicle.service_schedule;
  const startJob = () =>
    router.push({
      pathname: '/(app)/jobs/new',
      params: { vehicle_id: String(vehicleId) },
    });

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
    >
      {!embedded ? (
        <ScreenHeader
          title={vehicleTitle(vehicle)}
          subtitle={client ? clientDisplayName(client) : undefined}
          trailing={
            <Button
              label="Full record"
              variant="ghost"
              onPress={() => router.push(`/(app)/vehicles/${vehicleId}`)}
            />
          }
        />
      ) : (
        <Text style={[styles.embedTitle, { color: colors.text }]}>{vehicleTitle(vehicle)}</Text>
      )}

      {schedule?.next_due_on ? (
        <View style={[styles.banner, { backgroundColor: colors.surfaceMuted }]}>
          <Text style={{ color: colors.text, fontFamily: fontFamily.medium }}>
            Next service due {formatDate(schedule.next_due_on)}
          </Text>
        </View>
      ) : null}

      <View style={styles.row}>
        {client?.phone ? (
          <Button
            label="Call client"
            variant="secondary"
            icon={<Phone size={18} color={colors.accent} />}
            onPress={() => Linking.openURL(`tel:${client.phone}`)}
            style={styles.flexBtn}
          />
        ) : null}
        {inProgressJob ? (
          <Button
            label="Continue active job"
            variant="primary"
            icon={<Wrench size={18} color={colors.onAccent} />}
            onPress={() => router.push(`/(app)/jobs/${inProgressJob.id}`)}
            style={styles.flexBtn}
          />
        ) : (
          <Button
            label="Start job"
            variant="primary"
            icon={<Wrench size={18} color={colors.onAccent} />}
            onPress={startJob}
            style={styles.flexBtn}
          />
        )}
      </View>

      {(inProgressJob || draftJobs.length > 0) ? (
        <View style={[styles.openBox, { borderColor: colors.border, backgroundColor: colors.surface }]}>
          <Text style={{ color: colors.text, fontFamily: fontFamily.semibold, marginBottom: spacing.sm }}>
            Open work on this vehicle
          </Text>
          {inProgressJob ? (
            <ListRow
              title={`In progress · ${inProgressJob.type}`}
              subtitle={formatDate(inProgressJob.performed_on)}
              meta={<StatusBadge kind="job" status="in_progress" />}
              onPress={() => router.push(`/(app)/jobs/${inProgressJob.id}`)}
            />
          ) : null}
          {draftJobs.map((job) => (
            <ListRow
              key={job.id}
              title={`Draft · ${job.type}`}
              subtitle={formatDate(job.performed_on)}
              meta={<StatusBadge kind="job" status="draft" />}
              onPress={() => router.push(`/(app)/jobs/${job.id}`)}
            />
          ))}
          {inProgressJob ? (
            <Button
              label="Start another job"
              variant="secondary"
              onPress={startJob}
              style={{ marginTop: spacing.sm }}
            />
          ) : null}
        </View>
      ) : null}

      <View style={styles.row}>
        <Button
          label="Edit vehicle"
          variant="secondary"
          onPress={() => router.push(`/(app)/vehicles/${vehicleId}/edit`)}
          style={styles.flexBtn}
        />
        <Button
          label="Transfer owner"
          variant="ghost"
          onPress={() => router.push(`/(app)/vehicles/${vehicleId}/transfer`)}
          style={styles.flexBtn}
        />
      </View>

      <Section title="Vehicle" colors={colors}>
        <InfoLine label="Plate" value={vehicle.plate_display} colors={colors} />
        <InfoLine label="Make / model" value={`${vehicle.make} ${vehicle.model}`} colors={colors} />
        {vehicle.year ? <InfoLine label="Year" value={String(vehicle.year)} colors={colors} /> : null}
        {vehicle.vin ? <InfoLine label="VIN" value={vehicle.vin} colors={colors} /> : null}
        <InfoLine
          label="Odometer"
          value={`${vehicle.odometer_value} ${vehicle.odometer_unit}`}
          colors={colors}
        />
      </Section>

      {client ? (
        <Section title="Client" colors={colors}>
          <ListRow
            title={clientDisplayName(client)}
            subtitle={[client.phone, client.email].filter(Boolean).join(' · ') || undefined}
            onPress={() => router.push(`/(app)/clients/${client.id}`)}
          />
        </Section>
      ) : null}

      {vehicle.work_jobs && vehicle.work_jobs.length > 0 ? (
        <Section title="Recent jobs" colors={colors}>
          {vehicle.work_jobs.slice(0, 5).map((job) => (
            <ListRow
              key={job.id}
              title={`${job.type} · ${formatDate(job.performed_on)}`}
              meta={<StatusBadge kind="job" status={job.status} />}
              onPress={() => router.push(`/(app)/jobs/${job.id}`)}
            />
          ))}
        </Section>
      ) : null}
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
    <View style={styles.section}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>{title}</Text>
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {children}
      </View>
    </View>
  );
}

function InfoLine({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: { text: string; mutedText: string; border: string };
}) {
  return (
    <View style={[styles.infoLine, { borderBottomColor: colors.border }]}>
      <Text style={{ color: colors.mutedText, fontFamily: fontFamily.regular, fontSize: typography.secondary }}>
        {label}
      </Text>
      <Text style={{ color: colors.text, fontFamily: fontFamily.medium, fontSize: typography.body }}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  embedTitle: {
    fontFamily: fontFamily.bold,
    fontSize: typography.subheading,
    marginBottom: spacing.md,
  },
  banner: {
    padding: spacing.md,
    borderRadius: 8,
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginBottom: spacing.lg,
  },
  flexBtn: {
    flexGrow: 1,
    minWidth: 140,
  },
  openBox: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 12,
    padding: spacing.md,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  section: {
    marginBottom: spacing.lg,
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fontFamily.semibold,
    fontSize: typography.secondary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  group: {
    borderRadius: 12,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  infoLine: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 2,
  },
});
