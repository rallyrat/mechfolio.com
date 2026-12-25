import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AuthProvider } from '@/src/auth/AuthContext';
import { ToastProvider } from '@/src/components/ui/Toast';
import { MechfolioThemeProvider, useTheme } from '@/src/theme/ThemeProvider';
import { useAppFonts } from '@/src/theme/useAppFonts';
import { hideWebBoot } from '@/src/utils/boot';

export { CrashScreen as ErrorBoundary } from '@/src/components/CrashScreen';

SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  const ready = useAppFonts();
  useEffect(() => {
    if (!ready) return;
    SplashScreen.hideAsync();
    hideWebBoot();
  }, [ready]);

  if (!ready) return null;

  return (
    <SafeAreaProvider>
      <MechfolioThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <RootNavigator />
          </AuthProvider>
        </ToastProvider>
      </MechfolioThemeProvider>
    </SafeAreaProvider>
  );
}

function RootNavigator() {
  const { scheme, colors } = useTheme();

  useEffect(() => {
    if (Platform.OS !== 'web') SystemUI.setBackgroundColorAsync(colors.background).catch(() => {});
  }, [colors.background]);

  return (
    <>
      <StatusBar style={scheme === 'dark' ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen name="index" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
    </>
  );
}
