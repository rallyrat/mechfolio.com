import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { Field } from '@/src/components/ui/TextField';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, radius, spacing } from '@/src/theme/tokens';
import { colorTransition, edgeToEdge, type PressState } from '@/src/theme/web';
import { arrowKeys } from '@/src/utils/keys';

type Option<T extends string> = { value: T; label: string };

type Props<T extends string> = {
  /** Names the group for screen readers, and is shown above it when `showLabel` is set. */
  label: string;
  showLabel?: boolean;
  hint?: string;
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
};

/** Pick one of a few. Used for short choices inside forms. */
export function SegmentedControl<T extends string>({ label, showLabel, hint, options, value, onChange, disabled }: Props<T>) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const keys = arrowKeys(options, value, onChange, disabled);
  const control = (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.label}
            accessibilityState={{ checked: active, disabled }}
            aria-checked={active}
            disabled={disabled}
            onPress={() => onChange(o.value)}
            {...keys(i)}
            style={(state) => [
              styles.item,
              { minHeight: controlHeight - 4 },
              active
                ? [{ backgroundColor: colors.surface, borderColor: colors.controlBorder }]
                : (state as PressState).hovered && { backgroundColor: colors.surfaceSelected },
              colorTransition,
            ]}
          >
            <Txt
              variant="label"
              tone={active ? 'default' : 'muted'}
              style={[styles.text, active && { fontFamily: fontFamily.semibold }]}
              numberOfLines={1}
            >
              {o.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
  return showLabel ? (
    <Field label={label} hint={hint}>
      {control}
    </Field>
  ) : (
    control
  );
}

type FilterProps<T extends string> = {
  label: string;
  options: (Option<T> & { count?: number })[];
  value: T;
  onChange: (value: T) => void;
};

/** Switches which records a list shows. Scrolls sideways on narrow phones instead of wrapping. */
export function FilterTabs<T extends string>({ label, options, value, onChange }: FilterProps<T>) {
  const { colors } = useTheme();
  const { controlHeight } = useResponsive();
  const keys = arrowKeys(options, value, onChange);
  return (
    <ScrollView
      {...edgeToEdge}
      horizontal
      showsHorizontalScrollIndicator={false}
      accessibilityRole="tablist"
      accessibilityLabel={label}
      style={[styles.tabsScroll, { borderBottomColor: colors.border }]}
      contentContainerStyle={styles.tabs}
    >
      {options.map((o, i) => {
        const active = o.value === value;
        return (
          <Pressable
            key={o.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            aria-selected={active}
            onPress={() => onChange(o.value)}
            {...keys(i)}
            style={(state) => [
              styles.tab,
              {
                minHeight: Math.max(controlHeight, 44),
                borderBottomColor: active
                  ? colors.accent
                  : (state as PressState).hovered
                    ? colors.controlBorder
                    : 'transparent',
              },
              colorTransition,
            ]}
          >
            <Txt variant="label" tone={active ? 'default' : 'muted'} style={active && { fontFamily: fontFamily.semibold }}>
              {o.label}
            </Txt>
            {o.count ? (
              <View style={[styles.count, { backgroundColor: colors.surfaceMuted }]}>
                <Txt variant="caption" tone="muted">
                  {o.count}
                </Txt>
              </View>
            ) : null}
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  track: { flexDirection: 'row', padding: 2, gap: 2, borderRadius: radius.control },
  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
    borderRadius: radius.control - 2,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  text: { textAlign: 'center' },
  tabsScroll: { flexGrow: 0, borderBottomWidth: 1 },
  tabs: { gap: spacing.sm },
  tab: { minWidth: 44, paddingHorizontal: spacing.sm, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 6, borderBottomWidth: 2 },
  count: { minWidth: 20, paddingHorizontal: 5, paddingVertical: 1, borderRadius: radius.badge, alignItems: 'center' },
});
