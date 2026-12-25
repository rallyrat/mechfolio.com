/**
 * Mechfolio design tokens. The single source for every visual value in the app.
 * Contrast for each text/background and control/background pair is recorded in DESIGN.md.
 */
import { Platform } from 'react-native';

export type ColorScheme = 'light' | 'dark';

export type ThemeColors = {
  /** App canvas behind everything. */
  background: string;
  /** Lists, forms, bars. */
  surface: string;
  /** Hover on a surface row. */
  surfaceHover: string;
  /** Neutral fills: secondary buttons, segmented tracks, read-only fields. */
  surfaceMuted: string;
  /** Pressed or selected neutral fill. */
  surfaceSelected: string;
  text: string;
  mutedText: string;
  subtleText: string;
  /** Dividers and quiet outlines. */
  border: string;
  /** Outlines that identify a control (3:1 against surface). */
  controlBorder: string;
  /** The one main action on a screen. */
  accent: string;
  accentHover: string;
  accentPressed: string;
  onAccent: string;
  /** Accent as text or icon on a neutral surface. */
  accentText: string;
  accentSubtle: string;
  focus: string;
  success: string;
  successBg: string;
  warning: string;
  warningBg: string;
  error: string;
  errorBg: string;
  info: string;
  infoBg: string;
  danger: string;
  dangerHover: string;
  onDanger: string;
  /** Registration plates stay light in both themes, like the real thing. */
  plate: string;
  plateInk: string;
  plateBorder: string;
  /** Logo colours. */
  brandInk: string;
  brandTab: string;
  scrim: string;
};

export const lightColors: ThemeColors = {
  background: '#F4F5F6',
  surface: '#FFFFFF',
  surfaceHover: '#F8F9FA',
  surfaceMuted: '#EBEDEF',
  surfaceSelected: '#E0E3E7',
  text: '#15171A',
  mutedText: '#525861',
  subtleText: '#666C75',
  border: '#DEE1E5',
  controlBorder: '#858B94',
  accent: '#C93F0B',
  accentHover: '#B13506',
  accentPressed: '#932B04',
  onAccent: '#FFFFFF',
  accentText: '#B53708',
  accentSubtle: '#FDEEE7',
  focus: '#15171A',
  success: '#17703E',
  successBg: '#E5F3EA',
  warning: '#855000',
  warningBg: '#FCF0D6',
  error: '#B4182D',
  errorBg: '#FBE8EA',
  info: '#1D5C9E',
  infoBg: '#E6EFF8',
  danger: '#B4182D',
  dangerHover: '#991226',
  onDanger: '#FFFFFF',
  plate: '#FFFFFF',
  plateInk: '#15171A',
  plateBorder: '#15171A',
  brandInk: '#17191C',
  brandTab: '#E2470F',
  scrim: 'rgba(15,17,19,0.5)',
};

export const darkColors: ThemeColors = {
  background: '#0F1113',
  surface: '#17191C',
  surfaceHover: '#1C1F22',
  surfaceMuted: '#22262A',
  surfaceSelected: '#2D3237',
  text: '#F2F3F4',
  mutedText: '#AAB0B8',
  subtleText: '#9097A0',
  border: '#2A2E33',
  controlBorder: '#6E757E',
  accent: '#FF6B2C',
  accentHover: '#FF8149',
  accentPressed: '#F05A1B',
  onAccent: '#1C0A02',
  accentText: '#FF8F5E',
  accentSubtle: '#35200F',
  focus: '#F2F3F4',
  success: '#63D190',
  successBg: '#12301F',
  warning: '#F0B64A',
  warningBg: '#33270D',
  error: '#FF8794',
  errorBg: '#3C181D',
  info: '#82B9F2',
  infoBg: '#142A40',
  danger: '#C9293F',
  dangerHover: '#B4182D',
  onDanger: '#FFFFFF',
  plate: '#E9EBED',
  plateInk: '#15171A',
  plateBorder: '#E9EBED',
  brandInk: '#FFFFFF',
  brandTab: '#FF6B2C',
  scrim: 'rgba(0,0,0,0.66)',
};

/** 4px grid. */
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
  plate: 4,
  badge: 5,
  control: 8,
  panel: 10,
  sheet: 14,
  full: 9999,
} as const;

export const fontNames = {
  regular: 'HankenGrotesk_400Regular',
  medium: 'HankenGrotesk_500Medium',
  semibold: 'HankenGrotesk_600SemiBold',
  bold: 'HankenGrotesk_700Bold',
  /** Registration plates and VINs only. */
  plate: 'BarlowSemiCondensed_600SemiBold',
} as const;

/** Browsers draw text before the fonts have loaded, so they need a sensible second choice. */
const family = (name: string) =>
  Platform.OS === 'web' ? `${name}, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif` : name;

export const fontFamily = {
  regular: family(fontNames.regular),
  medium: family(fontNames.medium),
  semibold: family(fontNames.semibold),
  bold: family(fontNames.bold),
  plate: family(fontNames.plate),
};

/** Type ramp. Always set size and line height together through <Txt variant>. */
export const type = {
  display: { fontFamily: fontFamily.bold, fontSize: 32, lineHeight: 38, letterSpacing: -0.6 },
  title: { fontFamily: fontFamily.bold, fontSize: 26, lineHeight: 32, letterSpacing: -0.4 },
  heading: { fontFamily: fontFamily.semibold, fontSize: 20, lineHeight: 26, letterSpacing: -0.2 },
  section: { fontFamily: fontFamily.semibold, fontSize: 17, lineHeight: 24, letterSpacing: -0.1 },
  body: { fontFamily: fontFamily.regular, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  bodyStrong: { fontFamily: fontFamily.semibold, fontSize: 16, lineHeight: 24, letterSpacing: 0 },
  label: { fontFamily: fontFamily.medium, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  secondary: { fontFamily: fontFamily.regular, fontSize: 14, lineHeight: 20, letterSpacing: 0 },
  caption: { fontFamily: fontFamily.medium, fontSize: 12, lineHeight: 16, letterSpacing: 0.1 },
} as const;

export const iconSize = { sm: 16, md: 20, lg: 24 } as const;

export const motion = {
  feedbackMs: 150,
  transitionMs: 200,
  easing: 'cubic-bezier(0.2, 0, 0, 1)',
} as const;

export const layout = {
  /** Bottom tabs below this, side navigation from here. */
  tabletBreakpoint: 768,
  /** Two-pane layouts and tables from here. */
  desktopBreakpoint: 1024,
  /** Full labelled sidebar from here; icon rail below. */
  wideBreakpoint: 1200,
  pageInsetMobile: 16,
  pageInsetTablet: 24,
  pageInsetDesktop: 32,
  contentMax: 1120,
  formMax: 640,
  minTouchTarget: 48,
  /** Control height when a precise pointer is in use. */
  pointerTarget: 40,
  sidebarWidth: 236,
  railWidth: 72,
} as const;

export const elevation = {
  overlay: {
    shadowColor: '#000',
    shadowOpacity: 0.18,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 8 },
    elevation: 12,
  },
} as const;

export function colorsForScheme(scheme: ColorScheme): ThemeColors {
  return scheme === 'dark' ? darkColors : lightColors;
}
