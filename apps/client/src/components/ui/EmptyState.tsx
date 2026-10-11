import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing, typography } from '@/src/theme/tokens';

type Props = {
  title: string;
  message?: string;
  action?: React.ReactNode;
};

export function EmptyState({ title, message, action }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} accessibilityRole="text">
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
      {message ? (
        <Text style={[styles.message, { color: colors.mutedText }]}>{message}</Text>
      ) : null}
      {action ? <View style={styles.action}>{action}</View> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingVertical: spacing.xxl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.sm,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: typography.subheading,
    textAlign: 'center',
  },
  message: {
    fontFamily: fontFamily.regular,
    fontSize: typography.secondary,
    textAlign: 'center',
    lineHeight: typography.secondary * 1.5,
  },
  action: {
    marginTop: spacing.md,
  },
});
