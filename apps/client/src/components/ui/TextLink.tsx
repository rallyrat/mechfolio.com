import React from 'react';
import { Pressable } from 'react-native';

import { Txt } from '@/src/components/ui/Txt';
import type { PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';

/** A quiet link beside a heading or inside a panel. */
export function TextLink({ label, href, accessibilityLabel }: { label: string; href: string; accessibilityLabel?: string }) {
  const link = useLinkProps();
  return (
    <Pressable {...link(href)} accessibilityLabel={accessibilityLabel ?? label} hitSlop={14}>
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
