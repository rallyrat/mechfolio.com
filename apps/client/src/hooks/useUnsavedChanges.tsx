import { useFocusEffect, useIsFocused, useNavigation, usePathname } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';

type Go = () => void;
type Guard = {
  ask: (go: Go) => void;
  /** Set while the form is on screen in a browser. */
  onPopState?: (e: PopStateEvent) => void;
};

/** Forms holding unsaved text, the most recent last. */
const guards: Guard[] = [];

// Browsers run these in the order they were added, so this has to be in place before the router adds its own.
// The root layout loads this file through AuthContext, which is early enough.
if (Platform.OS === 'web' && typeof window !== 'undefined') {
  window.addEventListener('popstate', (e) => guards.findLast((g) => g.onPopState)?.onPopState?.(e));
}

/** Is anything typed anywhere that has not been saved? */
export const hasUnsavedWork = () => guards.length > 0;

/** For actions outside a form that would close it, such as signing out: asks first when something is unsaved. */
export function leaveSafely(go: Go) {
  const guard = guards[guards.length - 1];
  if (guard) guard.ask(go);
  else go();
}

/**
 * Asks before losing typed work: back button, swipe back, in-app navigation that removes the
 * screen, the browser's Back and Forward, signing out, and closing the browser tab.
 *
 * Render `dialog`, wrap navigation after a successful save in `release`, and use `leave` for
 * anything else that would throw the text away.
 */
export function useUnsavedChanges(dirty: boolean) {
  const navigation = useNavigation();
  const [released, setReleased] = useState(false);
  const [leaving, setLeaving] = useState<Go | null>(null);
  const next = useRef<Go | null>(null);
  const guard = dirty && !released;

  const ask = useCallback((go: Go) => setLeaving(() => go), []);
  const [self] = useState<Guard>(() => ({ ask }));

  usePreventRemove(guard, ({ data }) => ask(() => navigation.dispatch(data.action)));

  useEffect(() => {
    if (!guard) return;
    guards.push(self);
    return () => {
      guards.splice(guards.indexOf(self), 1);
    };
  }, [guard, self]);

  useEffect(() => {
    if (Platform.OS !== 'web' || !guard) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [guard]);

  useBrowserHistoryGuard(guard, self);

  // The router queues navigation, so the guard stays down until this screen is shown again,
  // or until there is something new to lose.
  useFocusEffect(useCallback(() => setReleased(false), []));
  useEffect(() => {
    if (!dirty) setReleased(false);
  }, [dirty]);

  // Navigate only once the guard has really been lifted.
  useEffect(() => {
    if (!released || !next.current) return;
    const go = next.current;
    next.current = null;
    const t = setTimeout(go, 0);
    return () => clearTimeout(t);
  }, [released]);

  const release = useCallback((go: Go) => {
    next.current = go;
    setReleased(true);
  }, []);

  const leave = useCallback((go: Go) => (guard ? ask(go) : go()), [ask, guard]);

  const dialog = (
    <ConfirmDialog
      visible={leaving !== null}
      title="Discard your changes?"
      message="What you typed on this screen hasn’t been saved."
      confirmLabel="Discard"
      cancelLabel="Keep editing"
      destructive
      onCancel={() => setLeaving(null)}
      onConfirm={() => {
        const go = leaving;
        setLeaving(null);
        if (go) release(go);
      }}
    />
  );

  return { dialog, release, leave };
}

/** Where the browser is in its history. Older browsers have no index, only the router's id for the entry. */
const historyPosition = () => ({
  index: window.navigation?.currentEntry?.index ?? -1,
  id: (window.history.state as { id?: string } | null)?.id,
});

/**
 * The browser reports Back and Forward only after it has moved, and the router would follow at once.
 * So this keeps the event from the router, returns to this page, and then asks.
 */
function useBrowserHistoryGuard(active: boolean, guard: Guard) {
  const focused = useIsFocused();
  const pathname = usePathname();
  const on = Platform.OS === 'web' && active && focused;

  useEffect(() => {
    if (!on) return;
    // Coming back from another screen, the address changes a moment after the screen does.
    let home = window.location.pathname === pathname ? historyPosition() : null;

    guard.onPopState = (e) => {
      const here = historyPosition();
      if (!home) {
        if (window.location.pathname === pathname) home = here;
        return;
      }
      e.stopImmediatePropagation();
      const indexed = here.index >= 0;
      if (indexed ? here.index === home.index : here.id === home.id) return; // Our own return to this page.
      const steps = indexed ? here.index - home.index : -1;
      window.history.go(-steps);
      guard.ask(() => window.history.go(steps));
    };

    return () => {
      guard.onPopState = undefined;
    };
  }, [guard, on, pathname]);
}
