import React from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius, spacing, typography } from '@/src/theme/tokens';

type Props = TextInputProps & {
  label: string;
  error?: string;
  hint?: string;
};

export function TextField({ label, error, hint, style, testID, ...rest }: Props) {
  const { colors } = useTheme();
  const inputId = rest.nativeID ?? label.replace(/\s+/g, '-').toLowerCase();
  const resolvedTestId = testID ?? `field-${inputId}`;

  return (
    <View style={styles.wrap}>
      <Text nativeID={`${inputId}-label`} style={[styles.label, { color: colors.text }]}>
        {label}
      </Text>
      <TextInput
        testID={resolvedTestId}
        accessibilityLabel={label}
        aria-labelledby={`${inputId}-label`}
        placeholderTextColor={colors.mutedText}
        style={[
          styles.input,
          {
            color: colors.text,
            borderColor: error ? colors.error : colors.border,
            backgroundColor: colors.surface,
          },
          style,
        ]}
        {...rest}
      />
      {error ? (
        <Text style={[styles.error, { color: colors.error }]} accessibilityLiveRegion="polite">
          {error}
        </Text>
      ) : hint ? (
        <Text style={[styles.hint, { color: colors.mutedText }]}>{hint}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    gap: spacing.xs,
  },
  label: {
    fontFamily: fontFamily.medium,
    fontSize: typography.secondary,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: radius.control,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontFamily: fontFamily.regular,
    fontSize: typography.body,
  },
  error: {
    fontSize: typography.secondary,
    fontFamily: fontFamily.regular,
  },
  hint: {
    fontSize: typography.caption,
    fontFamily: fontFamily.regular,
  },
});
