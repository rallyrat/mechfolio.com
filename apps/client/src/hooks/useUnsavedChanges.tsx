import { useFocusEffect, useNavigation } from 'expo-router';
import { usePreventRemove } from 'expo-router/react-navigation';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';

/**
 * Asks before losing typed work: back button, swipe back, in-app navigation that removes the
 * screen, and closing the browser tab.
 *
 * Render `dialog`, and wrap navigation after a successful save in `release`.
 */
export function useUnsavedChanges(dirty: boolean) {
  const navigation = useNavigation();
  const [released, setReleased] = useState(false);
  const [leaving, setLeaving] = useState<(() => void) | null>(null);
  const next = useRef<(() => void) | null>(null);
  const guard = dirty && !released;

  usePreventRemove(guard, ({ data }) => {
    setLeaving(() => () => navigation.dispatch(data.action));
  });

  useEffect(() => {
    if (Platform.OS !== 'web' || !guard) return;
    const onUnload = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, [guard]);

  // The router queues navigation, so the guard stays down until this screen is shown again.
  useFocusEffect(useCallback(() => setReleased(false), []));

  // Navigate only once the guard has really been lifted.
  useEffect(() => {
    if (!released || !next.current) return;
    const go = next.current;
    next.current = null;
    const t = setTimeout(go, 0);
    return () => clearTimeout(t);
  }, [released]);

  const release = useCallback((go: () => void) => {
    next.current = go;
    setReleased(true);
  }, []);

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

  return { dialog, release };
}
