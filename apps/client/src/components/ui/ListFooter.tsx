import React from 'react';
import { StyleSheet, View } from 'react-native';

import { Button } from '@/src/components/ui/Button';
import { Txt } from '@/src/components/ui/Txt';
import { spacing } from '@/src/theme/tokens';

/** How much of a long list is showing, and the way to see the rest. */
export function ListFooter({
  shown,
  total,
  noun,
  hasMore,
  loading,
  onMore,
}: {
  shown: number;
  total: number;
  /** Singular and plural, e.g. ['job', 'jobs']. */
  noun: [string, string];
  hasMore: boolean;
  loading: boolean;
  onMore: () => void;
}) {
  if (!shown) return null;
  return (
    <View style={styles.row}>
      <Txt variant="secondary" tone="muted">
        {hasMore ? `Showing ${shown} of ${total}` : `${total} ${noun[total === 1 ? 0 : 1]}`}
      </Txt>
      {hasMore ? <Button label="Show more" variant="secondary" onPress={onMore} loading={loading} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.md, minHeight: 40 },
});
