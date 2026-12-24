import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { colorTransition } from '@/src/theme/web';

/** One tick per task. Progress on a checklist is countable, so the bar is too. */
export function SegmentProgress({ total, done, skipped }: { total: number; done: number; skipped: number }) {
  const { colors } = useTheme();
  if (!total) return null;
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={`${done + skipped} of ${total} tasks resolved`}
      style={styles.row}
    >
      {Array.from({ length: total }, (_, i) => (
        <View
          key={i}
          style={[
            styles.tick,
            {
              backgroundColor:
                i < done ? colors.success : i < done + skipped ? colors.controlBorder : colors.surfaceSelected,
            },
            colorTransition,
          ]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: 3 },
  tick: { flex: 1, height: 6, borderRadius: 1.5 },
});
