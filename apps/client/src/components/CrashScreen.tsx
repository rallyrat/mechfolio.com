import type { ErrorBoundaryProps } from 'expo-router';
import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';

import { LogoMark } from '@/src/components/brand/Logo';
import { Button } from '@/src/components/ui/Button';
import { ArrowClockwiseIcon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { MechfolioThemeProvider, useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { hideWebBoot } from '@/src/utils/boot';

/** Shown when a screen breaks. Says what to do next; the technical detail goes to the console. */
function CrashContent({ error, retry }: ErrorBoundaryProps) {
  const { colors } = useTheme();
  useEffect(() => {
    hideWebBoot();
    console.error(error);
  }, [error]);
  return (
    <View role="main" style={[styles.root, { backgroundColor: colors.background }]}>
      <LogoMark size={48} />
      <View style={styles.text}>
        <Txt variant="title" level={1} style={styles.centre}>
          Something went wrong
        </Txt>
        <Txt tone="muted" style={styles.centre}>
          Saved records are safe. Try again, and if this keeps happening, close Mechfolio and open it again.
        </Txt>
      </View>
      <Button label="Try again" icon={ArrowClockwiseIcon} onPress={() => retry()} />
    </View>
  );
}

/** Brings its own theme, because the root boundary renders outside the providers. */
export function CrashScreen(props: ErrorBoundaryProps) {
  return (
    <MechfolioThemeProvider>
      <CrashContent {...props} />
    </MechfolioThemeProvider>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  text: { gap: 6, maxWidth: 380 },
  centre: { textAlign: 'center' },
});
