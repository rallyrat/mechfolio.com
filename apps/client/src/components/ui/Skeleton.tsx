import React, { useEffect, useRef } from 'react';
import { Animated, StyleSheet, View } from 'react-native';

import { ListGroup } from '@/src/components/ui/List';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';

export function SkeletonBlock({ width, height = 14 }: { width: number | `${number}%`; height?: number }) {
  const { colors } = useTheme();
  const reduced = useReducedMotion();
  const pulse = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduced) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 0.45, duration: 700, useNativeDriver: false }),
        Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [pulse, reduced]);

  return (
    <Animated.View
      style={{ width, height, borderRadius: radius.plate, backgroundColor: colors.surfaceSelected, opacity: pulse }}
    />
  );
}

/** Same shape and height as the rows that replace it, so nothing jumps. */
export function ListSkeleton({ rows = 5, plate = true }: { rows?: number; plate?: boolean }) {
  return (
    <View testID="skeleton" accessibilityLabel="Loading" accessibilityRole="progressbar">
      <ListGroup>
        {Array.from({ length: rows }, (_, i) => (
          <View key={i} style={styles.row}>
            {plate ? <SkeletonBlock width={88} height={28} /> : null}
            <View style={styles.lines}>
              <SkeletonBlock width={i % 2 ? '58%' : '72%'} />
              <SkeletonBlock width={i % 2 ? '38%' : '30%'} height={11} />
            </View>
          </View>
        ))}
      </ListGroup>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { minHeight: 64, paddingHorizontal: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  lines: { flex: 1, gap: 8 },
});
