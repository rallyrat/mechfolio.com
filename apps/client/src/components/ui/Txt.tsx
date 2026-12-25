import React from 'react';
import { StyleSheet, Text, type TextProps } from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { type as typeRamp, type ThemeColors } from '@/src/theme/tokens';

export type TxtVariant = keyof typeof typeRamp;
export type TxtTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'accent'
  | 'success'
  | 'warning'
  | 'error'
  | 'info';

const TONES: Record<TxtTone, keyof ThemeColors> = {
  default: 'text',
  muted: 'mutedText',
  subtle: 'subtleText',
  accent: 'accentText',
  success: 'success',
  warning: 'warning',
  error: 'error',
  info: 'info',
};

type Props = TextProps & {
  variant?: TxtVariant;
  tone?: TxtTone;
  /** Renders as a heading for assistive technology. */
  level?: 1 | 2 | 3;
  ref?: React.Ref<Text>;
};

/** All text goes through here, so family, size and line height can never drift apart. */
export function Txt({ variant = 'body', tone = 'default', level, style, ...rest }: Props) {
  const { colors } = useTheme();
  return (
    <Text
      {...(level ? { accessibilityRole: 'header' as const, 'aria-level': level } : null)}
      style={StyleSheet.flatten([typeRamp[variant], { color: colors[TONES[tone]] }, style])}
      {...rest}
    />
  );
}
