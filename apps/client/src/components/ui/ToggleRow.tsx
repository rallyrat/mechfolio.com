import React from 'react';
import { Platform, Pressable, StyleSheet, Switch, View } from 'react-native';

import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { webStyle } from '@/src/theme/web';
import { spacePress } from '@/src/utils/keys';

type Props = { label: string; hint?: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

const slide = webStyle({ transitionProperty: 'transform, background-color', transitionDuration: '150ms' });

/** The whole row toggles, not just the switch. */
export function ToggleRow({ label, hint, value, onChange, disabled }: Props) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={label}
      accessibilityHint={hint}
      accessibilityState={{ checked: value, disabled }}
      aria-checked={value}
      disabled={disabled}
      onPress={() => onChange(!value)}
      {...spacePress(() => !disabled && onChange(!value))}
      style={styles.row}
    >
      <View style={styles.text}>
        <Txt variant="label">{label}</Txt>
        {hint ? (
          <Txt variant="secondary" tone="muted">
            {hint}
          </Txt>
        ) : null}
      </View>
      <View aria-hidden importantForAccessibility="no-hide-descendants" pointerEvents="none">
        {Platform.OS === 'web' ? (
          <View style={[styles.track, { backgroundColor: value ? colors.accent : colors.controlBorder, opacity: disabled ? 0.45 : 1 }, slide]}>
            <View style={[styles.thumb, { transform: [{ translateX: value ? 18 : 0 }] }, slide]} />
          </View>
        ) : (
          <Switch
            value={value}
            disabled={disabled}
            trackColor={{ false: colors.controlBorder, true: colors.accent }}
            thumbColor="#FFFFFF"
            ios_backgroundColor={colors.controlBorder}
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, minHeight: 48 },
  track: { width: 42, height: 24, borderRadius: 12, padding: 3 },
  thumb: { width: 18, height: 18, borderRadius: 9, backgroundColor: '#FFFFFF' },
  text: { flex: 1, gap: 2 },
});
