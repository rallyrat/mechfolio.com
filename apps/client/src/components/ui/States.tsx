import React from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import {
  ArrowClockwiseIcon,
  CheckCircleIcon,
  type Icon,
  InfoIcon,
  WarningCircleIcon,
  WarningIcon,
} from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { iconSize, radius, spacing } from '@/src/theme/tokens';

/** Nothing here yet: say why, and offer the step that fills it. */
export function EmptyState({
  icon: IconCmp,
  title,
  message,
  action,
}: {
  icon?: Icon;
  title: string;
  message?: string;
  action?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: colors.border }]}>
      {IconCmp ? <IconCmp size={28} color={colors.subtleText} /> : null}
      <View style={styles.emptyText}>
        <Txt variant="bodyStrong" style={styles.center}>
          {title}
        </Txt>
        {message ? (
          <Txt variant="secondary" tone="muted" style={styles.center}>
            {message}
          </Txt>
        ) : null}
      </View>
      {action ? <View style={styles.emptyAction}>{action}</View> : null}
    </View>
  );
}

export function ErrorState({
  title = 'This didn’t load',
  message,
  onRetry,
  action,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
  action?: React.ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <View style={[styles.empty, { borderColor: colors.border }]} accessibilityRole="alert">
      <WarningCircleIcon size={28} color={colors.error} />
      <View style={styles.emptyText}>
        <Txt variant="bodyStrong" style={styles.center}>
          {title}
        </Txt>
        <Txt variant="secondary" tone="muted" style={styles.center}>
          {message}
        </Txt>
      </View>
      {onRetry ? <Button label="Try again" variant="secondary" icon={ArrowClockwiseIcon} onPress={onRetry} /> : null}
      {action}
    </View>
  );
}

export function LoadingState({ message = 'Loading…' }: { message?: string }) {
  const { colors } = useTheme();
  return (
    <View style={styles.loading} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.mutedText} />
      <Txt variant="secondary" tone="muted">
        {message}
      </Txt>
    </View>
  );
}

const NOTICE = {
  info: InfoIcon,
  success: CheckCircleIcon,
  warning: WarningIcon,
  error: WarningCircleIcon,
} as const;

/** Inline message about the content around it. For the result of an action, use a toast. */
export function Notice({
  tone,
  title,
  children,
  action,
}: {
  tone: keyof typeof NOTICE;
  title?: string;
  children?: React.ReactNode;
  action?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const IconCmp = NOTICE[tone];
  return (
    <View
      accessibilityRole={tone === 'error' ? 'alert' : undefined}
      accessibilityLiveRegion={tone === 'error' ? 'assertive' : 'none'}
      style={[styles.notice, { backgroundColor: colors[`${tone}Bg`] }]}
    >
      <IconCmp size={iconSize.md} color={colors[tone]} weight="fill" style={styles.noticeIcon} />
      <View style={styles.noticeText}>
        {title ? <Txt variant="label">{title}</Txt> : null}
        {typeof children === 'string' ? <Txt variant="secondary">{children}</Txt> : children}
      </View>
      {action}
    </View>
  );
}

const styles = StyleSheet.create({
  empty: {
    alignItems: 'center',
    gap: spacing.md,
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.xl,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: radius.panel,
  },
  emptyText: { gap: 2, maxWidth: 420 },
  emptyAction: { marginTop: spacing.xs, flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: spacing.sm },
  center: { textAlign: 'center' },
  loading: { flex: 1, padding: spacing.xxl, alignItems: 'center', justifyContent: 'center', gap: spacing.md },
  notice: { flexDirection: 'row', gap: 10, padding: spacing.md, borderRadius: radius.control, alignItems: 'flex-start' },
  noticeIcon: { marginTop: 1 },
  noticeText: { flex: 1, gap: 2 },
});
