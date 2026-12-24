import { useSyncExternalStore } from 'react';

const noop = () => () => {};

/** False while rendering static HTML and during hydration, true from the first client render after. */
export function useHydrated(): boolean {
  return useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
}
