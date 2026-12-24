import React from 'react';
import { StyleSheet, View } from 'react-native';

import { useResponsive } from '@/src/hooks/useResponsive';
import { spacing } from '@/src/theme/tokens';

/** Two short fields side by side; stacked on very narrow phones. */
export function FieldRow({ children }: { children: React.ReactNode }) {
  const { width } = useResponsive();
  const stacked = width < 360;
  return (
    <View style={stacked ? styles.stack : styles.row}>
      {React.Children.toArray(children).map((c, i) => (
        <View key={i} style={!stacked && styles.item}>
          {c}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  stack: { gap: spacing.lg },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  item: { flex: 1, minWidth: 0 },
});
