import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  PressableProps,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, layout, radius, spacing, typography } from '@/src/theme/tokens';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

type Props = PressableProps & {
  label: string;
  variant?: Variant;
  loading?: boolean;
  icon?: React.ReactNode;
};

export function Button({
  label,
  variant = 'primary',
  loading,
  disabled,
  icon,
  style,
  testID,
  ...rest
}: Props) {
  const { colors } = useTheme();
  const isDisabled = disabled || loading;
  const resolvedTestId = testID ?? `btn-${label.replace(/\s+/g, '-').toLowerCase()}`;

  const variantStyle: ViewStyle =
    variant === 'primary'
      ? { backgroundColor: colors.accent }
      : variant === 'secondary'
        ? { backgroundColor: colors.surfaceMuted, borderWidth: 1, borderColor: colors.border }
        : variant === 'danger'
          ? { backgroundColor: colors.error }
          : { backgroundColor: 'transparent' };

  const textColor =
    variant === 'primary' || variant === 'danger'
      ? variant === 'primary'
        ? colors.onAccent
        : '#FFFFFF'
      : colors.accent;

  return (
    <Pressable
      testID={resolvedTestId}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.base,
        variantStyle,
        pressed && !isDisabled && { opacity: 0.88 },
        isDisabled && styles.disabled,
        style as ViewStyle,
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          {icon}
          <Text style={[styles.label, { color: textColor, marginLeft: icon ? spacing.sm : 0 }]}>
            {label}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.control,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    fontFamily: fontFamily.semibold,
    fontSize: typography.body,
  },
  disabled: {
    opacity: 0.5,
  },
});
