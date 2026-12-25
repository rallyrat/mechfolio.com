import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { ListGroup } from '@/src/components/ui/List';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';
import { colorTransition, edgeToEdge, type PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';

export type Column<T> = {
  key: string;
  title: string;
  /** Fixed width in px, or a share of the remaining space. */
  width?: number;
  flex?: number;
  align?: 'left' | 'right';
  /** Hidden between the desktop and wide breakpoints. */
  wideOnly?: boolean;
  render: (item: T) => React.ReactNode;
};

type Props<T> = {
  label: string;
  items: T[];
  columns: Column<T>[];
  keyOf: (item: T) => React.Key;
  href?: (item: T) => string | undefined;
  /** The same record as a list row, used below the desktop breakpoint. */
  renderRow: (item: T) => React.ReactElement;
};

/** Text in a table. A long name takes a second line; anything longer still shows in full under the mouse. */
export function CellText({ children, strong }: { children: string; strong?: boolean }) {
  return (
    <Txt
      ref={(el) => {
        if (Platform.OS === 'web' && el) (el as unknown as HTMLElement).title = children;
      }}
      variant={strong ? 'label' : 'secondary'}
      numberOfLines={2}
    >
      {children}
    </Txt>
  );
}

/** A real table on desktop, a touch-sized list everywhere else. Same data, same order. */
export function DataTable<T>({ label, items, columns, keyOf, href, renderRow }: Props<T>) {
  const { colors } = useTheme();
  const { isDesktop, isWide } = useResponsive();
  const link = useLinkProps();

  if (!isDesktop) {
    return (
      <ListGroup>
        {items.map((it) => (
          <React.Fragment key={keyOf(it)}>{renderRow(it)}</React.Fragment>
        ))}
      </ListGroup>
    );
  }

  // Rows that navigate are links, which cannot also be table rows for assistive technology.
  const tableRole = <R extends string>(role: R) => (href ? undefined : role);
  const cols = columns.filter((c) => isWide || !c.wideOnly);
  const cell = (c: Column<T>) => [
    styles.cell,
    c.width ? { width: c.width } : { flex: c.flex ?? 1 },
    c.align === 'right' && styles.right,
  ];

  return (
    <View role={tableRole('table')} aria-label={href ? undefined : label} {...edgeToEdge} style={[styles.table, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      <View role={tableRole('row')} style={[styles.head, { borderBottomColor: colors.border }]}>
        {cols.map((c) => (
          <View key={c.key} role={tableRole('columnheader')} style={cell(c)}>
            <Txt variant="caption" tone="muted">
              {c.title}
            </Txt>
          </View>
        ))}
      </View>
      {items.map((it, i) => {
        const to = href?.(it);
        const cells = cols.map((c) => {
          const value = c.render(it);
          return (
            <View key={c.key} role={tableRole('cell')} style={cell(c)}>
              {typeof value === 'string' ? (
                <CellText>{value}</CellText>
              ) : (
                value
              )}
            </View>
          );
        });
        const divider = i > 0 && { borderTopWidth: 1, borderTopColor: colors.border };
        if (!to) {
          return (
            <View key={keyOf(it)} role="row" style={[styles.row, divider]}>
              {cells}
            </View>
          );
        }
        return (
          <Pressable
            key={keyOf(it)}
            {...link(to)}
            style={(state) => {
              const { pressed, hovered } = state as PressState;
              return [
                styles.row,
                divider,
                { backgroundColor: pressed ? colors.surfaceMuted : hovered ? colors.surfaceHover : 'transparent' },
                colorTransition,
              ];
            }}
          >
            {cells}
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  table: { borderWidth: 1, borderRadius: radius.panel, overflow: 'hidden' },
  head: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.lg, minHeight: 38, borderBottomWidth: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg, paddingHorizontal: spacing.lg, minHeight: 52, paddingVertical: 8 },
  cell: { minWidth: 0, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
});
