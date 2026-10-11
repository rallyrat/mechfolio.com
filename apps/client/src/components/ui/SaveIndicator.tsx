import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, typography } from '@/src/theme/tokens';

export type SaveState = 'idle' | 'saving' | 'saved' | 'error';

type Props = { state: SaveState; errorMessage?: string };

export function SaveIndicator({ state, errorMessage }: Props) {
  const { colors } = useTheme();
  if (state === 'idle') return null;

  return (
    <View style={styles.wrap} accessibilityLiveRegion="polite">
      {state === 'saving' ? <ActivityIndicator size="small" color={colors.accent} /> : null}
      <Text
        style={{
          color: state === 'error' ? colors.error : colors.mutedText,
          fontFamily: fontFamily.medium,
          fontSize: typography.caption,
        }}
      >
        {state === 'saving'
          ? 'Saving…'
          : state === 'saved'
            ? 'Saved'
            : errorMessage ?? "Couldn't save — retry"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
});
