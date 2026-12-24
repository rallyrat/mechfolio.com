import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius } from '@/src/theme/tokens';

type Size = 'sm' | 'md' | 'lg';

const SIZES: Record<Size, { fontSize: number; height: number; padding: number; minWidth: number; spacing: number; border: number }> = {
  sm: { fontSize: 16, height: 28, padding: 8, minWidth: 88, spacing: 0.7, border: 1.5 },
  md: { fontSize: 20, height: 34, padding: 10, minWidth: 108, spacing: 0.9, border: 1.5 },
  lg: { fontSize: 32, height: 50, padding: 14, minWidth: 160, spacing: 1.6, border: 2 },
};

/**
 * A registration number, always drawn as a plate. It is the fastest thing to find on any screen,
 * so nothing else in the product may use this shape or typeface (VINs share the typeface only).
 */
export function RegPlate({ value, size = 'sm' }: { value: string; size?: Size }) {
  const { colors } = useTheme();
  const s = SIZES[size];
  return (
    <View
      accessible
      accessibilityLabel={`Registration ${value}`}
      style={[
        styles.plate,
        {
          backgroundColor: colors.plate,
          borderColor: colors.plateBorder,
          borderWidth: s.border,
          minHeight: s.height,
          minWidth: s.minWidth,
          paddingHorizontal: s.padding,
        },
      ]}
    >
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={1.4}
        style={{
          fontFamily: fontFamily.plate,
          fontSize: s.fontSize,
          lineHeight: Math.round(s.fontSize * 1.2),
          letterSpacing: s.spacing,
          color: colors.plateInk,
        }}
      >
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  plate: {
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radius.plate,
    maxWidth: '100%',
  },
});
