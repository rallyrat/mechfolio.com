import React from 'react';
import { StyleSheet, View } from 'react-native';

import { ApiError } from '@/src/api/client';
import { Button } from '@/src/components/ui/Button';
import { Notice } from '@/src/components/ui/States';
import { TextLink } from '@/src/components/ui/TextLink';
import { Txt } from '@/src/components/ui/Txt';
import { spacing } from '@/src/theme/tokens';

export type Duplicates<T> = { message: string; matches: T[] };

/** The records the server found instead of saving, or null when it refused for another reason. */
export function duplicatesIn<T>(e: unknown): Duplicates<T> | null {
  return e instanceof ApiError && e.code === 'possible_duplicate' ? { message: e.message, matches: (e.matches ?? []) as T[] } : null;
}

/** Something like this is saved already. It never blocks: families share phones. */
export function DuplicateNotice<T extends { id: number }>({
  found,
  labelOf,
  hrefOf,
  onUse,
  useLabel,
}: {
  found: Duplicates<T>;
  labelOf: (match: T) => string;
  hrefOf: (match: T) => string;
  /** Carry on with the saved record, when this form was opened to choose one. */
  onUse?: (match: T) => void;
  useLabel?: (match: T) => string;
}) {
  return (
    <Notice tone="warning" title={found.message}>
      <View style={styles.matches}>
        {found.matches.map((m) => (
          <View key={m.id} style={styles.match}>
            <TextLink label={labelOf(m)} href={hrefOf(m)} />
            {onUse && useLabel ? <Button label={useLabel(m)} variant="secondary" onPress={() => onUse(m)} /> : null}
          </View>
        ))}
        <Txt variant="secondary">Nothing is saved yet. Open it to check, or save this one as well.</Txt>
      </View>
    </Notice>
  );
}

const styles = StyleSheet.create({
  matches: { gap: spacing.sm, paddingTop: spacing.xs },
  match: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: spacing.md, rowGap: spacing.sm },
});
