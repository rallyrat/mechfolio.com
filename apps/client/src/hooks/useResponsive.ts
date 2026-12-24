import { useSyncExternalStore } from 'react';
import { Dimensions, Platform } from 'react-native';

import { layout } from '@/src/theme/tokens';

/**
 * Window size that is safe with static web export: the server snapshot is a phone, and the real
 * size is applied right after hydration instead of producing mismatched styles.
 */
function subscribe(onChange: () => void) {
  const sub = Dimensions.addEventListener('change', onChange);
  return () => sub.remove();
}
const getWidth = () => Dimensions.get('window').width;
const getHeight = () => Dimensions.get('window').height;

const finePointerQuery =
  Platform.OS === 'web' && typeof window !== 'undefined' && window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : null;
function subscribePointer(onChange: () => void) {
  finePointerQuery?.addEventListener('change', onChange);
  return () => finePointerQuery?.removeEventListener('change', onChange);
}

export function useResponsive() {
  const width = useSyncExternalStore(subscribe, getWidth, () => 390);
  const height = useSyncExternalStore(subscribe, getHeight, () => 844);
  const finePointer = useSyncExternalStore(
    subscribePointer,
    () => finePointerQuery?.matches ?? false,
    () => false,
  );

  const isMobile = width < layout.tabletBreakpoint;
  const isDesktop = width >= layout.desktopBreakpoint;
  const isWide = width >= layout.wideBreakpoint;
  const pageInset = isMobile
    ? layout.pageInsetMobile
    : isDesktop
      ? layout.pageInsetDesktop
      : layout.pageInsetTablet;

  return {
    width,
    height,
    isMobile,
    isTablet: !isMobile && !isDesktop,
    isDesktop,
    isWide,
    pageInset,
    finePointer,
    /** 48 for fingers, 40 for a mouse. */
    controlHeight: finePointer ? layout.pointerTarget : layout.minTouchTarget,
  };
}
