import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing, typography } from '@/src/theme/tokens';

type Props = { message?: string };

export function LoadingState({ message = 'Loading…' }: Props) {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={[styles.text, { color: colors.mutedText }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    padding: spacing.xxl,
    alignItems: 'center',
    gap: spacing.md,
  },
  text: {
    fontFamily: fontFamily.regular,
    fontSize: typography.secondary,
  },
});
