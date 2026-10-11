import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme as useSystemColorScheme, StyleSheet, Text, TextInput } from 'react-native';

import {
  ColorScheme,
  ThemeColors,
  colorsForScheme,
  fontFamily,
  typography,
} from './tokens';

type ThemeContextValue = {
  scheme: ColorScheme;
  colors: ThemeColors;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function MechfolioThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useSystemColorScheme();
  const scheme: ColorScheme = system === 'dark' ? 'dark' : 'light';
  const colors = useMemo(() => colorsForScheme(scheme), [scheme]);
  const value = useMemo(() => ({ scheme, colors }), [scheme, colors]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within MechfolioThemeProvider');
  }
  return ctx;
}

export function useThemedStyles<T>(factory: (colors: ThemeColors, scheme: ColorScheme) => T): T {
  const { colors, scheme } = useTheme();
  return useMemo(() => factory(colors, scheme), [colors, scheme, factory]);
}

/** Apply Urbanist as default for Text / TextInput once fonts are loaded. */
export function applyGlobalFontDefaults() {
  const base = {
    fontFamily: fontFamily.regular,
    fontSize: typography.body,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const TextAny = Text as any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const InputAny = TextInput as any;
  if (!TextAny.defaultProps) TextAny.defaultProps = {};
  TextAny.defaultProps.style = StyleSheet.flatten([base, TextAny.defaultProps.style]);
  if (!InputAny.defaultProps) InputAny.defaultProps = {};
  InputAny.defaultProps.style = StyleSheet.flatten([base, InputAny.defaultProps.style]);
}
