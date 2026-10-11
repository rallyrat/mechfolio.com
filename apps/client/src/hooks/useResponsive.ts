import { useWindowDimensions } from 'react-native';

import { layout } from '@/src/theme/tokens';

export function useResponsive() {
  const { width, height } = useWindowDimensions();
  const isDesktop = width >= layout.desktopBreakpoint;
  const pageInset = isDesktop ? layout.pageInsetDesktop : layout.pageInsetMobile;
  return { width, height, isDesktop, pageInset };
}
