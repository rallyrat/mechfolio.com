import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Appearance, Platform, StyleSheet, useColorScheme as useSystemColorScheme, View } from 'react-native';

import { useHydrated } from '@/src/hooks/useHydrated';

import { ColorScheme, ThemeColors, colorsForScheme } from './tokens';

export type ThemePreference = 'system' | ColorScheme;

/** Also read by the inline script in app/+html.tsx, so the first paint already matches. */
export const THEME_STORAGE_KEY = 'mechfolio.theme';

type ThemeContextValue = {
  scheme: ColorScheme;
  colors: ThemeColors;
  preference: ThemePreference;
  setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function MechfolioThemeProvider({ children }: { children: React.ReactNode }) {
  const system = useSystemColorScheme();
  const hydrated = useHydrated();
  const [preference, setPreferenceState] = useState<ThemePreference>('system');
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(THEME_STORAGE_KEY)
      .then((stored) => {
        if (stored !== 'light' && stored !== 'dark') return;
        setPreferenceState(stored);
        if (Platform.OS !== 'web') Appearance.setColorScheme(stored);
      })
      .catch(() => {})
      .finally(() => setRestored(true));
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    if (Platform.OS !== 'web') {
      // Keeps the keyboard, pickers and system dialogs in the same theme as the app.
      Appearance.setColorScheme(next === 'system' ? 'unspecified' : next);
    }
    const write =
      next === 'system'
        ? AsyncStorage.removeItem(THEME_STORAGE_KEY)
        : AsyncStorage.setItem(THEME_STORAGE_KEY, next);
    write.catch(() => {});
  }, []);

  const resolvedSystem: ColorScheme = hydrated && system === 'dark' ? 'dark' : 'light';
  const scheme = preference === 'system' ? resolvedSystem : preference;
  const colors = colorsForScheme(scheme);

  useEffect(() => {
    if (Platform.OS !== 'web' || !restored) return;
    document.documentElement.dataset.theme = scheme;
  }, [scheme, restored]);

  const value = useMemo(
    () => ({ scheme, colors, preference, setPreference }),
    [scheme, colors, preference, setPreference],
  );

  // Static HTML is rendered for a light phone. Hold it back until the real theme and size are known.
  const ready = hydrated && restored;

  return (
    <ThemeContext.Provider value={value}>
      <View style={[styles.root, { backgroundColor: ready ? colors.background : undefined, opacity: ready ? 1 : 0 }]}>
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within MechfolioThemeProvider');
  }
  return ctx;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
