export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  background: string;
  surface: string;
  surfaceMuted: string;
  text: string;
  mutedText: string;
  border: string;
  accent: string;
  onAccent: string;
  focus: string;
  success: string;
  warning: string;
  error: string;
  info: string;
};

export const lightColors: ThemeColors = {
  background: '#F4F6F5',
  surface: '#FFFFFF',
  surfaceMuted: '#E8EEEA',
  text: '#14201A',
  mutedText: '#5B6B63',
  border: '#C9D4CE',
  accent: '#166534',
  onAccent: '#FFFFFF',
  focus: '#15803D',
  success: '#166534',
  warning: '#B45309',
  error: '#B91C1C',
  info: '#1D4ED8',
};

export const darkColors: ThemeColors = {
  background: '#111315',
  surface: '#1C1F22',
  surfaceMuted: '#252A2E',
  text: '#F4F6F5',
  mutedText: '#A1A1AA',
  border: '#3F4A44',
  accent: '#86EFAC',
  onAccent: '#052E16',
  focus: '#86EFAC',
  success: '#86EFAC',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#93C5FD',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
  huge: 64,
} as const;

export const radius = {
  control: 8,
  panel: 12,
  full: 9999,
} as const;

export const typography = {
  caption: 12,
  secondary: 14,
  body: 16,
  subheading: 20,
  screenTitle: 28,
} as const;

export const fontFamily = {
  regular: 'Urbanist_400Regular',
  medium: 'Urbanist_500Medium',
  semibold: 'Urbanist_600SemiBold',
  bold: 'Urbanist_700Bold',
} as const;

export const motion = {
  feedbackMs: 160,
  transitionMs: 240,
} as const;

export const layout = {
  desktopBreakpoint: 768,
  pageInsetMobile: 16,
  pageInsetDesktop: 24,
  minTouchTarget: 48,
} as const;

export function colorsForScheme(scheme: ColorScheme): ThemeColors {
  return scheme === 'dark' ? darkColors : lightColors;
}
