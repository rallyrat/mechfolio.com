import React from 'react';
import { StyleSheet, View } from 'react-native';

import { LogoMark } from '@/src/components/brand/Logo';
import { useTheme } from '@/src/theme/ThemeProvider';

/** Matches the native splash, so start-up reads as one continuous screen. */
export function BootScreen() {
  const { colors } = useTheme();
  return (
    <View role="main" style={styles.fill}>
      <View
        testID="skeleton"
        accessibilityLabel="Starting Mechfolio"
        accessibilityRole="progressbar"
        style={[styles.root, { backgroundColor: colors.background }]}
      >
        <LogoMark size={72} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  root: { flex: 1, alignItems: 'center', justifyContent: 'center' },
});
