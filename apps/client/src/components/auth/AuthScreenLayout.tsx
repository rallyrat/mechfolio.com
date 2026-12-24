import { usePathname } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BrakeDrawing } from '@/src/components/auth/BrakeDrawing';
import { Logo } from '@/src/components/brand/Logo';
import { SeoHead } from '@/src/components/SeoHead';
import { Txt } from '@/src/components/ui/Txt';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';

type Props = {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
};

/**
 * A real <form> on the web, which is what password managers look for. Submitting is handled by the
 * fields and button, so the browser's own submit is cancelled.
 */
export function AuthForm({ children }: { children: React.ReactNode }) {
  if (Platform.OS !== 'web') return <View style={styles.fields}>{children}</View>;
  return React.createElement(
    'form',
    {
      method: 'post',
      noValidate: true,
      onSubmit: (e: { preventDefault: () => void }) => e.preventDefault(),
      style: { display: 'flex', flexDirection: 'column', gap: spacing.lg + 2, margin: 0 },
    },
    children,
  );
}

const PANEL = '#17191C';

/** Phone and tablet: just the form. Desktop: the form beside the brand drawing. */
export function AuthScreenLayout({ title, subtitle, children }: Props) {
  const { colors, scheme } = useTheme();
  const { isDesktop, isMobile, width, height } = useResponsive();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const panelWidth = Math.min(width * 0.48, 920);
  const drawing = Math.max(height * 1.02, panelWidth * 1.12);

  return (
    <View role="main" style={[styles.root, { backgroundColor: isDesktop && scheme === 'light' ? colors.surface : colors.background }]}>
      <SeoHead
        title={title}
        description={subtitle ?? 'Sign in to your Mechfolio garage workspace.'}
        path={pathname || '/login'}
        noIndex
      />
      {isDesktop ? (
        <View style={[styles.panel, { width: panelWidth, backgroundColor: PANEL }]}>
          <View
            aria-hidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={{ position: 'absolute', left: panelWidth * 0.62 - drawing / 2, top: height * 0.56 - drawing / 2 }}
          >
            <BrakeDrawing size={drawing} />
          </View>
          <View style={styles.panelLogo}>
            <Logo height={32} tone="onDark" />
          </View>
        </View>
      ) : null}

      <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[
            styles.scroll,
            !isMobile && styles.scrollCentred,
            {
              paddingTop: insets.top + (isMobile ? spacing.xxxl : spacing.xxl),
              paddingBottom: insets.bottom + spacing.xxl,
            },
          ]}
        >
          <View style={styles.form}>
            {isDesktop ? null : (
              <View style={styles.formLogo}>
                <Logo height={34} />
              </View>
            )}
            <View style={styles.heading}>
              <Txt variant={isMobile ? 'title' : 'display'} level={1}>
                {title}
              </Txt>
              {subtitle ? <Txt tone="muted">{subtitle}</Txt> : null}
            </View>
            <View style={styles.fields}>{children}</View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  flex: { flex: 1 },
  panel: { overflow: 'hidden' },
  panelLogo: { position: 'absolute', left: 40, top: 40 },
  scroll: { flexGrow: 1, paddingHorizontal: spacing.xl, alignItems: 'center' },
  scrollCentred: { justifyContent: 'center' },
  form: { width: '100%', maxWidth: 392 },
  formLogo: { marginBottom: spacing.xxxl },
  heading: { gap: 6, marginBottom: 28 },
  fields: { gap: spacing.lg + 2 },
});
