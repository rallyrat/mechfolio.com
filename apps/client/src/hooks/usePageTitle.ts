import { useFocusEffect, usePathname } from 'expo-router';
import { useCallback, useSyncExternalStore } from 'react';

type Page = { path: string; title: string };
let page: Page | null = null;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Names the browser tab after the record on screen, so two open jobs can be told apart. */
export function usePageTitle(title: string | undefined) {
  const path = usePathname();
  useFocusEffect(
    useCallback(() => {
      if (!title) return;
      page = { path, title };
      listeners.forEach((l) => l());
    }, [path, title]),
  );
}

/** What the page at this address calls itself, if it said so. */
export function useNamedPage(path: string): string | undefined {
  const current = useSyncExternalStore(subscribe, () => page, () => null);
  return current?.path === path ? current.title : undefined;
}
