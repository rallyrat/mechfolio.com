import { useRouter } from 'expo-router';
import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { Vehicle } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ArrowsLeftRightIcon, PencilSimpleIcon, PlusIcon } from '@/src/components/ui/icons';
import { DetailList, ListGroup, Section } from '@/src/components/ui/List';
import { EmptyState, Notice } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { Txt } from '@/src/components/ui/Txt';
import { ClientRow, JobRow } from '@/src/features/records/rows';
import { VehicleFrame } from '@/src/features/vehicles/VehicleFrame';
import { useResponsive } from '@/src/hooks/useResponsive';
import { fontFamily, spacing } from '@/src/theme/tokens';
import { addDaysIso, formatDate, formatDistance, todayIso } from '@/src/utils/format';

function ServiceNotice({ vehicle }: { vehicle: Vehicle }) {
  const due = vehicle.service_schedule?.next_due_on?.slice(0, 10);
  if (!due) return null;
  const today = todayIso();
  if (due < today) return <Notice tone="error" title={`Service overdue since ${formatDate(due)}`} />;
  if (due <= addDaysIso(today, 30)) return <Notice tone="warning" title={`Service due ${formatDate(due)}`} />;
  return null;
}

export function VehicleOverview({ pane }: { pane?: boolean }) {
  const router = useRouter();
  const { isWide, isMobile } = useResponsive();
  const columns = isWide && !pane;

  return (
    <VehicleFrame tab="overview" pane={pane}>
      {(v) => {
        const jobs = [...(v.work_jobs ?? [])].sort((a, b) => b.performed_on.localeCompare(a.performed_on) || b.id - a.id);
        const open = jobs.filter((j) => j.status === 'in_progress' || j.status === 'draft');
        const past = jobs.filter((j) => j.status === 'completed' || j.status === 'cancelled');
        const pastTotal = v.past_job_count ?? past.length;
        const next = v.service_schedule?.next_due_on;
        const startAnother = () => router.push({ pathname: '/jobs/new', params: { vehicle_id: String(v.id) } });

        const work = (
          <>
            <ServiceNotice vehicle={v} />
            {open.length ? (
              <Section
                title="Open jobs"
                action={<Button label="Start another" icon={PlusIcon} variant="ghost" inline onPress={startAnother} />}
              >
                <ListGroup>
                  {open.map((j) => (
                    <JobRow key={j.id} job={j} vehicle={false} />
                  ))}
                </ListGroup>
              </Section>
            ) : null}
            <Section
              title="Past jobs"
              action={pastTotal > 5 ? <TextLink label={`All ${pastTotal}`} accessibilityLabel={`All ${pastTotal} past jobs`} href={`/vehicles/${v.id}/history`} /> : undefined}
            >
              {past.length ? (
                <ListGroup>
                  {past.slice(0, 5).map((j) => (
                    <JobRow key={j.id} job={j} vehicle={false} />
                  ))}
                </ListGroup>
              ) : (
                <EmptyState title="No past jobs" message="Completed work on this vehicle is kept here." />
              )}
            </Section>
          </>
        );

        const facts = (
          <>
            <Section
              title="Details"
              action={
                isMobile ? (
                  <Button label="Edit" icon={PencilSimpleIcon} variant="ghost" inline onPress={() => router.push(`/vehicles/${v.id}/edit`)} />
                ) : undefined
              }
            >
              <DetailList
                items={[
                  { label: 'Odometer', value: formatDistance(v.odometer_value, v.odometer_unit) },
                  { label: 'Next service', value: next ? formatDate(next) : 'Not scheduled' },
                  ...(v.year ? [{ label: 'Year', value: String(v.year) }] : []),
                  ...(v.body_type ? [{ label: 'Body', value: v.body_type }] : []),
                  ...(v.vin
                    ? [
                        {
                          label: 'VIN',
                          value: (
                            <Txt selectable style={styles.vin}>
                              {v.vin}
                            </Txt>
                          ),
                        },
                      ]
                    : []),
                  ...(v.notes ? [{ label: 'Notes', value: v.notes }] : []),
                ]}
              />
            </Section>
            {v.client ? (
              <Section
                title="Owner"
                action={
                  <Button
                    label="Transfer"
                    accessibilityLabel="Transfer to another owner"
                    icon={ArrowsLeftRightIcon}
                    variant="ghost"
                    inline
                    onPress={() => router.push(`/vehicles/${v.id}/transfer`)}
                  />
                }
              >
                <ListGroup>
                  <ClientRow client={v.client} href={`/clients/${v.client.id}`} />
                </ListGroup>
              </Section>
            ) : null}
          </>
        );

        return columns ? (
          <View style={styles.columns}>
            <View style={styles.main}>{work}</View>
            <View style={styles.side}>{facts}</View>
          </View>
        ) : (
          <>
            {work}
            {facts}
          </>
        );
      }}
    </VehicleFrame>
  );
}

const styles = StyleSheet.create({
  columns: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.xxl },
  main: { flex: 1.45, minWidth: 0, gap: spacing.xl },
  side: { flex: 1, minWidth: 0, gap: spacing.xl },
  vin: { fontFamily: fontFamily.plate, fontSize: 17, letterSpacing: 0.8 },
});
