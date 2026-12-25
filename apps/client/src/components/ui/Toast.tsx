import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CheckCircleIcon, WarningCircleIcon, XIcon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useReducedMotion } from '@/src/hooks/useReducedMotion';
import { useResponsive } from '@/src/hooks/useResponsive';
import { darkColors, elevation, iconSize, motion, radius, spacing } from '@/src/theme/tokens';
import { errorFeedback, successFeedback } from '@/src/utils/haptics';

type ToastData = { id: number; title: string; tone: 'success' | 'error' };
type ToastApi = { success: (title: string) => void; error: (title: string) => void };

const ToastContext = createContext<ToastApi | null>(null);

/** Confirms the result of an action. Sits above the tab bar and never blocks the next tap. */
export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastData | null>(null);
  const seq = useRef(0);

  const show = useCallback((title: string, tone: ToastData['tone']) => {
    setToast({ id: ++seq.current, title, tone });
    if (tone === 'error') errorFeedback();
    else successFeedback();
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(title);
  }, []);

  const api = useMemo<ToastApi>(
    () => ({ success: (t) => show(t, 'success'), error: (t) => show(t, 'error') }),
    [show],
  );
  // By id: a toast that is still fading out must not take its replacement with it.
  const clear = useCallback((id: number) => setToast((cur) => (cur?.id === id ? null : cur)), []);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <View style={styles.host} pointerEvents="box-none" accessibilityLiveRegion="polite" role="status">
        {toast ? <ToastView key={toast.id} toast={toast} onDone={clear} /> : null}
      </View>
    </ToastContext.Provider>
  );
}

function ToastView({ toast, onDone }: { toast: ToastData; onDone: (id: number) => void }) {
  const insets = useSafeAreaInsets();
  const { isMobile } = useResponsive();
  const reduced = useReducedMotion();
  const progress = useRef(new Animated.Value(reduced ? 1 : 0)).current;

  useEffect(() => {
    const to = (v: number) =>
      Animated.timing(progress, {
        toValue: v,
        duration: reduced ? 0 : motion.transitionMs,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: Platform.OS !== 'web',
      });
    to(1).start();
    const t = setTimeout(() => to(0).start(() => onDone(toast.id)), toast.tone === 'error' ? 6000 : 3200);
    return () => clearTimeout(t);
  }, [onDone, progress, reduced, toast.id, toast.tone]);

  const c = darkColors; // Always dark, so it separates from the page in both themes.
  const IconCmp = toast.tone === 'success' ? CheckCircleIcon : WarningCircleIcon;
  return (
    <Animated.View
      style={[
        styles.toast,
        elevation.overlay,
        {
          backgroundColor: c.surfaceMuted,
          borderColor: c.border,
          marginBottom: insets.bottom + (isMobile ? 76 : spacing.xl),
          opacity: progress,
          transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }],
        },
      ]}
    >
      <IconCmp size={iconSize.md} weight="fill" color={toast.tone === 'success' ? c.success : c.error} />
      <Txt variant="label" style={[styles.text, { color: c.text }]}>
        {toast.title}
      </Txt>
      <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" onPress={() => onDone(toast.id)} style={styles.close}>
        <XIcon size={iconSize.sm} color={c.mutedText} />
      </Pressable>
    </Animated.View>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}

const styles = StyleSheet.create({
  host: { ...StyleSheet.absoluteFill, justifyContent: 'flex-end', alignItems: 'center', paddingHorizontal: spacing.lg },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    maxWidth: 480,
    paddingLeft: 14,
    paddingRight: 6,
    paddingVertical: 6,
    minHeight: 48,
    borderRadius: radius.panel,
    borderWidth: 1,
  },
  text: { flexShrink: 1, paddingVertical: 4 },
  close: { width: 44, height: 44, marginVertical: -4, alignItems: 'center', justifyContent: 'center' },
});
