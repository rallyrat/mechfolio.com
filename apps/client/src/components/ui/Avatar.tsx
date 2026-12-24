import React from 'react';
import { View } from 'react-native';

import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius } from '@/src/theme/tokens';

function initials(name: string): string {
  const parts = name.trim().split(/\s+/);
  return `${parts[0]?.[0] ?? ''}${parts.length > 1 ? parts[parts.length - 1][0] : ''}`.toUpperCase();
}

export function Avatar({ name, size = 32 }: { name: string; size?: number }) {
  const { colors } = useTheme();
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: size,
        height: size,
        borderRadius: radius.control,
        backgroundColor: colors.surfaceSelected,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant={size > 40 ? 'body' : 'caption'} maxFontSizeMultiplier={1.2} style={{ fontFamily: fontFamily.semibold }}>
        {initials(name)}
      </Txt>
    </View>
  );
}
