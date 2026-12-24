import React from 'react';
import { Pressable, StyleSheet } from 'react-native';

import { Txt } from '@/src/components/ui/Txt';
import type { PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';

/** A quiet link beside a heading or inside a panel. */
export function TextLink({ label, href, accessibilityLabel }: { label: string; href: string; accessibilityLabel?: string }) {
  const link = useLinkProps();
  return (
    <Pressable {...link(href)} accessibilityLabel={accessibilityLabel ?? label} style={styles.link}>
      {(state) => (
        <Txt
          variant="label"
          tone="accent"
          style={{ textDecorationLine: (state as PressState).hovered ? 'underline' : 'none' }}
        >
          {label}
        </Txt>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // 44 high to touch, without taking more room in the layout. (hitSlop does nothing on the web.)
  link: { paddingVertical: 12, marginVertical: -12, paddingHorizontal: 6, marginHorizontal: -6 },
});
