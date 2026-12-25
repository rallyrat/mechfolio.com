import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';
import { edgeToEdge } from '@/src/theme/web';

/** A titled block. The title sits outside the surface so sections read as one page, not as cards. */
export function Section({
  title,
  action,
  children,
}: {
  title?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      {title ? (
        <View style={styles.sectionHead}>
          <Txt variant="section" level={2} style={styles.sectionTitle}>
            {title}
          </Txt>
          {action ? <View style={styles.sectionAction}>{action}</View> : null}
        </View>
      ) : null}
      {children}
    </View>
  );
}

/** One bordered surface holding rows separated by hairlines. */
export function ListGroup({ children }: { children: React.ReactNode }) {
  const { colors } = useTheme();
  const rows = React.Children.toArray(children);
  return (
    <View {...edgeToEdge} style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
      {rows.map((row, i) => (
        <View
          key={(row as { key?: React.Key }).key ?? i}
          style={i > 0 && { borderTopWidth: 1, borderTopColor: colors.border }}
        >
          {row}
        </View>
      ))}
    </View>
  );
}

/** Padded surface for forms and free content. */
export function Panel({ children, gap = spacing.lg }: { children: React.ReactNode; gap?: number }) {
  const { colors } = useTheme();
  return (
    <View style={[styles.group, styles.panel, { backgroundColor: colors.surface, borderColor: colors.border, gap }]}>
      {children}
    </View>
  );
}

/** Label and value pairs. */
export function DetailList({ items }: { items: { label: string; value: React.ReactNode }[] }) {
  return (
    <ListGroup>
      {items.map((it) => (
        <View key={it.label} style={styles.detail}>
          <Txt variant="secondary" tone="muted" style={styles.detailLabel}>
            {it.label}
          </Txt>
          <View style={styles.detailValue}>
            {typeof it.value === 'string' ? (
              <Txt variant="label" selectable style={styles.detailText}>
                {it.value}
              </Txt>
            ) : (
              it.value
            )}
          </View>
        </View>
      ))}
    </ListGroup>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  sectionHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 28 },
  // Buttons are taller than the heading; let them overhang so headings line up across columns.
  sectionAction: { marginVertical: -8 },
  sectionTitle: { flexShrink: 1 },
  group: { borderRadius: radius.panel, borderWidth: 1, overflow: 'hidden' },
  panel: { padding: spacing.lg },
  detail: { flexDirection: 'row', gap: spacing.lg, paddingHorizontal: spacing.lg, paddingVertical: 11, alignItems: 'center' },
  detailLabel: { width: 104 },
  detailValue: { flex: 1, minWidth: 0 },
  detailText: { fontSize: 15 },
});
