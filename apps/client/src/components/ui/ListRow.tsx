import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { CaretRight } from 'phosphor-react-native';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, layout, spacing, typography } from '@/src/theme/tokens';

type Props = {
  title: string;
  subtitle?: string;
  meta?: React.ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  showChevron?: boolean;
};

export function ListRow({
  title,
  subtitle,
  meta,
  onPress,
  accessibilityLabel,
  showChevron = !!onPress,
}: Props) {
  const { colors } = useTheme();
  const content = (
    <>
      <View style={styles.textCol}>
        <Text style={[styles.title, { color: colors.text }]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={[styles.subtitle, { color: colors.mutedText }]} numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {meta}
      {showChevron ? <CaretRight size={20} color={colors.mutedText} /> : null}
    </>
  );

  if (!onPress) {
    return (
      <View
        style={[styles.row, { borderBottomColor: colors.border, backgroundColor: colors.surface }]}
      >
        {content}
      </View>
    );
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          borderBottomColor: colors.border,
          backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
        },
      ]}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  textCol: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontFamily: fontFamily.medium,
    fontSize: typography.body,
  },
  subtitle: {
    fontFamily: fontFamily.regular,
    fontSize: typography.secondary,
  },
});
