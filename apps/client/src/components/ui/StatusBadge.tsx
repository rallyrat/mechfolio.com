import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import type { JobStatus, ReminderDeliveryStatus } from '@/src/api/types';
import { useTheme } from '@/src/theme/ThemeProvider';
import { jobStatusLabel, reminderStatusLabel } from '@/src/utils/format';
import { fontFamily, radius, spacing, typography } from '@/src/theme/tokens';

type Props =
  | { kind: 'job'; status: JobStatus }
  | { kind: 'reminder'; status: ReminderDeliveryStatus }
  | { kind: 'custom'; label: string; tone: 'success' | 'warning' | 'error' | 'info' | 'muted' };

export function StatusBadge(props: Props) {
  const { colors } = useTheme();

  let label: string;
  let tone: 'success' | 'warning' | 'error' | 'info' | 'muted';

  if (props.kind === 'job') {
    label = jobStatusLabel(props.status);
    tone =
      props.status === 'completed'
        ? 'success'
        : props.status === 'in_progress'
          ? 'info'
          : props.status === 'cancelled'
            ? 'error'
            : 'muted';
  } else if (props.kind === 'reminder') {
    label = reminderStatusLabel(props.status);
    tone =
      props.status === 'needs_attention' || props.status === 'failed'
        ? 'warning'
        : props.status === 'accepted'
          ? 'success'
          : 'info';
  } else {
    label = props.label;
    tone = props.tone;
  }

  const bg =
    tone === 'success'
      ? colors.surfaceMuted
      : tone === 'warning'
        ? `${colors.warning}22`
        : tone === 'error'
          ? `${colors.error}22`
          : tone === 'info'
            ? `${colors.info}22`
            : colors.surfaceMuted;

  const fg =
    tone === 'success'
      ? colors.success
      : tone === 'warning'
        ? colors.warning
        : tone === 'error'
          ? colors.error
          : tone === 'info'
            ? colors.info
            : colors.mutedText;

  return (
    <View style={[styles.badge, { backgroundColor: bg, borderColor: colors.border }]}>
      <Text style={[styles.text, { color: fg }]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  text: {
    fontFamily: fontFamily.medium,
    fontSize: typography.caption,
  },
});
