import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  type StyleProp,
  StyleSheet,
  View,
  type ViewStyle,
} from 'react-native';

import type { Icon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { iconSize, layout, radius, spacing, type ThemeColors } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'dangerGhost';

type Props = Omit<PressableProps, 'style' | 'children'> & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: Icon;
  /** Stretch to the width of the container. */
  block?: boolean;
  /** Quiet button beside a heading: its label lines up with the edge of the content. */
  inline?: boolean;
  style?: StyleProp<ViewStyle>;
};

function palette(variant: Variant, c: ThemeColors) {
  switch (variant) {
    case 'primary':
      return { bg: c.accent, hover: c.accentHover, press: c.accentPressed, fg: c.onAccent, border: 'transparent' };
    case 'danger':
      return { bg: c.danger, hover: c.dangerHover, press: c.dangerHover, fg: c.onDanger, border: 'transparent' };
    case 'secondary':
      return { bg: c.surface, hover: c.surfaceHover, press: c.surfaceMuted, fg: c.text, border: c.controlBorder };
    case 'dangerGhost':
      return { bg: 'transparent', hover: c.errorBg, press: c.errorBg, fg: c.error, border: 'transparent' };
    default:
      return { bg: 'transparent', hover: c.surfaceMuted, press: c.surfaceSelected, fg: c.text, border: 'transparent' };
  }
}

/** One primary button per screen. Everything else is secondary or ghost. */
export function Button({
  label,
  variant = 'primary',
  loading = false,
  disabled,
  icon: IconCmp,
  block,
  inline,
  style,
  testID,
  accessibilityLabel,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const off = !!disabled || loading;
  const p = palette(variant, colors);
  const quiet = variant === 'ghost' || variant === 'dangerGhost';
  // A disabled filled button turns neutral instead of becoming a washed-out brand colour.
  const fg = disabled ? colors.subtleText : p.fg;

  return (
    <Pressable
      testID={testID ?? `btn-${label.replace(/\s+/g, '-').toLowerCase()}`}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityState={{ disabled: off, busy: loading }}
      disabled={off}
      style={(state) => {
        const { pressed, hovered } = state as PressState;
        return [
          styles.base,
          {
            minHeight: controlHeight,
            backgroundColor: disabled && !quiet ? colors.surfaceMuted : pressed ? p.press : hovered ? p.hover : p.bg,
            borderColor: disabled ? 'transparent' : p.border,
          },
          block && styles.block,
          inline && styles.inline,
          colorTransition,
          style,
        ];
      }}
      {...rest}
    >
      <View style={[styles.content, loading && styles.hidden]}>
        {IconCmp ? <IconCmp size={iconSize.md} color={fg} /> : null}
        <Txt variant="bodyStrong" maxFontSizeMultiplier={1.5} style={[styles.label, { color: fg }]}>
          {label}
        </Txt>
      </View>
      {loading ? <ActivityIndicator style={StyleSheet.absoluteFill} color={p.fg} /> : null}
    </Pressable>
  );
}

type IconButtonProps = Omit<PressableProps, 'style' | 'children'> & {
  icon: Icon;
  /** Required: an icon alone has no name. */
  label: string;
  tone?: 'default' | 'danger';
  style?: StyleProp<ViewStyle>;
};

export function IconButton({ icon: IconCmp, label, tone = 'default', disabled, style, ...rest }: IconButtonProps) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      style={(state) => {
        const { pressed, hovered } = state as PressState;
        const active = tone === 'danger' ? colors.errorBg : pressed ? colors.surfaceSelected : colors.surfaceMuted;
        return [
          styles.iconButton,
          { width: controlHeight, height: controlHeight, backgroundColor: pressed || hovered ? active : 'transparent' },
          colorTransition,
          style,
        ];
      }}
      {...rest}
    >
      <IconCmp
        size={iconSize.md}
        color={disabled ? colors.subtleText : tone === 'danger' ? colors.error : colors.mutedText}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minWidth: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderRadius: radius.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inline: { paddingHorizontal: spacing.sm, marginRight: -spacing.sm },
  block: { alignSelf: 'stretch' },
  content: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  hidden: { opacity: 0 },
  label: { fontSize: 15, lineHeight: 20, textAlign: 'center', flexShrink: 1 },
  iconButton: { alignItems: 'center', justifyContent: 'center', borderRadius: radius.control },
});
