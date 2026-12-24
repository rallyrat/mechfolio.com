import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { CaretRightIcon, type Icon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { iconSize, spacing } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';

type Props = {
  title: string;
  subtitle?: string;
  subtitleLines?: number;
  /** Plate, avatar or icon before the text. */
  leading?: React.ReactNode;
  icon?: Icon;
  /** Badge or short value after the text. */
  meta?: React.ReactNode;
  /** Badge under the text, for narrow layouts. */
  below?: React.ReactNode;
  href?: string;
  onPress?: () => void;
  selected?: boolean;
  destructive?: boolean;
  accessibilityLabel?: string;
  testID?: string;
};

export function ListRow({
  title,
  subtitle,
  subtitleLines = 2,
  leading,
  icon: IconCmp,
  meta,
  below,
  href,
  onPress,
  selected,
  destructive,
  accessibilityLabel,
  testID,
}: Props) {
  const { colors } = useTheme();
  const link = useLinkProps();
  const interactive = !!href || !!onPress;

  const content = (
    <>
      {IconCmp ? <IconCmp size={iconSize.lg} color={destructive ? colors.error : colors.mutedText} /> : null}
      {leading ? <View style={styles.centre}>{leading}</View> : null}
      <View style={styles.text}>
        <Txt variant="label" tone={destructive ? 'error' : 'default'} style={styles.title} numberOfLines={2}>
          {title}
        </Txt>
        {subtitle ? (
          <Txt variant="secondary" tone="muted" numberOfLines={subtitleLines}>
            {subtitle}
          </Txt>
        ) : null}
        {below ? <View style={styles.below}>{below}</View> : null}
      </View>
      {meta ? <View style={styles.centre}>{meta}</View> : null}
      {interactive && !destructive ? <CaretRightIcon size={iconSize.sm} color={colors.subtleText} /> : null}
    </>
  );

  if (!interactive) return <View style={styles.row}>{content}</View>;

  return (
    <Pressable
      testID={testID}
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ selected }}
      style={(state) => {
        const { pressed, hovered } = state as PressState;
        return [
          styles.row,
          {
            backgroundColor: pressed
              ? colors.surfaceMuted
              : selected
                ? colors.accentSubtle
                : hovered
                  ? colors.surfaceHover
                  : 'transparent',
          },
          colorTransition,
        ];
      }}
      {...(href ? link(href) : { accessibilityRole: 'button' as const, onPress })}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 60,
    paddingHorizontal: spacing.lg,
    paddingVertical: 11,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  centre: { justifyContent: 'center' },
  text: { flex: 1, minWidth: 0, gap: 1 },
  title: { fontSize: 16, lineHeight: 22 },
  below: { marginTop: 5, flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
});
