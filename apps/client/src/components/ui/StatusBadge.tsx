import React from 'react';
import { StyleSheet, View } from 'react-native';

import type { JobStatus, NextServiceStatus, ReminderDelivery, ReminderDeliveryStatus } from '@/src/api/types';
import {
  CheckCircleIcon,
  CircleDashedIcon,
  ClockIcon,
  type Icon,
  ProhibitIcon,
  WarningCircleIcon,
  WarningIcon,
  WrenchIcon,
} from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius } from '@/src/theme/tokens';
import { isReminderOverdue, jobStatusLabel, reminderStatusLabel } from '@/src/utils/format';

export type StatusTone = 'success' | 'warning' | 'error' | 'info' | 'muted';

type Props =
  | { kind: 'job'; status: JobStatus }
  | { kind: 'reminder'; reminder: Pick<ReminderDelivery, 'status' | 'due_on' | 'next_attempt_at'> }
  | { kind: 'service'; status: NextServiceStatus }
  | { kind: 'custom'; label: string; tone: StatusTone; icon?: Icon };

const JOB: Record<JobStatus, { tone: StatusTone; icon: Icon }> = {
  draft: { tone: 'muted', icon: CircleDashedIcon },
  in_progress: { tone: 'info', icon: WrenchIcon },
  completed: { tone: 'success', icon: CheckCircleIcon },
  cancelled: { tone: 'muted', icon: ProhibitIcon },
};
const REMINDER: Record<ReminderDeliveryStatus, { tone: StatusTone; icon: Icon }> = {
  pending: { tone: 'info', icon: ClockIcon },
  claimed: { tone: 'info', icon: ClockIcon },
  accepted: { tone: 'success', icon: CheckCircleIcon },
  failed: { tone: 'error', icon: WarningCircleIcon },
  needs_attention: { tone: 'warning', icon: WarningIcon },
  cancelled: { tone: 'muted', icon: ProhibitIcon },
};
const OVERDUE: { tone: StatusTone; icon: Icon; label: string } = { tone: 'error', icon: WarningCircleIcon, label: 'Overdue' };
const RETRYING: { tone: StatusTone; icon: Icon; label: string } = { tone: 'warning', icon: ClockIcon, label: 'Trying again' };
const SERVICE: Record<NextServiceStatus, { tone: StatusTone; icon: Icon; label: string }> = {
  overdue: { tone: 'error', icon: WarningCircleIcon, label: 'Service overdue' },
  due_soon: { tone: 'warning', icon: ClockIcon, label: 'Service due soon' },
  upcoming: { tone: 'muted', icon: ClockIcon, label: 'Service scheduled' },
  none: { tone: 'muted', icon: ClockIcon, label: 'No service due' },
};

/** Status is always icon + words + colour, never colour alone. */
export function StatusBadge(props: Props) {
  const { colors } = useTheme();
  const spec =
    props.kind === 'job'
      ? { ...JOB[props.status], label: jobStatusLabel(props.status) }
      : props.kind === 'reminder'
        ? isReminderOverdue(props.reminder)
          ? OVERDUE
          : props.reminder.next_attempt_at
            ? RETRYING
            : { ...REMINDER[props.reminder.status], label: reminderStatusLabel(props.reminder.status) }
        : props.kind === 'service'
          ? SERVICE[props.status]
          : props;
  const { tone, label, icon: IconCmp } = spec;
  const fg = tone === 'muted' ? colors.mutedText : colors[tone];
  const bg = tone === 'muted' ? colors.surfaceMuted : colors[`${tone}Bg`];

  return (
    // The outer row lets the parent align the badge, while the badge keeps its own width.
    <View style={styles.wrap}>
      <View style={[styles.badge, { backgroundColor: bg }]}>
        {IconCmp ? <IconCmp size={14} color={fg} weight="bold" /> : null}
        <Txt variant="caption" style={{ color: fg }} numberOfLines={1}>
          {label}
        </Txt>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row' },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 7,
    paddingVertical: 4,
    borderRadius: radius.badge,
  },
});
