import { useSyncExternalStore } from 'react';
import { AccessibilityInfo, Platform } from 'react-native';

let reduced = false;
const listeners = new Set<() => void>();
const update = (next: boolean) => {
  if (next === reduced) return;
  reduced = next;
  listeners.forEach((l) => l());
};

if (Platform.OS !== 'web') {
  AccessibilityInfo.isReduceMotionEnabled().then(update, () => {});
  AccessibilityInfo.addEventListener('reduceMotionChanged', update);
} else if (typeof window !== 'undefined') {
  const query = window.matchMedia('(prefers-reduced-motion: reduce)');
  reduced = query.matches;
  query.addEventListener('change', () => update(query.matches));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Whether the person asked their device for less movement. (Reanimated has the same hook, and weighs 200 KB.) */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(subscribe, () => reduced, () => false);
}
