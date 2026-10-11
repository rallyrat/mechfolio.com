import { usePathname } from 'expo-router';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeoHead } from '@/src/components/SeoHead';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing, typography } from '@/src/theme/tokens';

type Props = {
  title?: string;
  subtitle?: string;
  children: React.ReactNode;
};

export function AuthScreenLayout({ title = 'Mechfolio', subtitle, children }: Props) {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const wash =
    scheme === 'dark'
      ? ['#111315', '#14201A']
      : ['#E8EEEA', '#F4F6F5'];

  const seoTitle = title === 'Mechfolio' ? 'Sign in' : title;

  return (
    <View style={[styles.root, { backgroundColor: wash[1] }]}>
      <SeoHead
        title={seoTitle}
        description={subtitle ?? 'Sign in to your Mechfolio garage workspace.'}
        path={pathname || '/login'}
        noIndex
      />
      <View style={[styles.wash, { backgroundColor: wash[0], opacity: 0.35 }]} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingTop: insets.top + spacing.xxxl, paddingBottom: insets.bottom + spacing.xl },
          ]}
          keyboardShouldPersistTaps="handled"
        >
          <Text style={[styles.hero, { color: colors.accent }]} accessibilityRole="header">
            {title}
          </Text>
          {subtitle ? (
            <Text style={[styles.sub, { color: colors.mutedText }]}>{subtitle}</Text>
          ) : null}
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  wash: {
    ...StyleSheet.absoluteFill,
  },
  flex: {
    flex: 1,
  },
  scroll: {
    paddingHorizontal: spacing.xl,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  hero: {
    fontFamily: fontFamily.bold,
    fontSize: 40,
    lineHeight: 44,
    marginBottom: spacing.sm,
  },
  sub: {
    fontFamily: fontFamily.regular,
    fontSize: typography.body,
    marginBottom: spacing.xl,
    lineHeight: typography.body * 1.5,
  },
  card: {
    borderWidth: 1,
    borderRadius: 12,
    padding: spacing.xl,
    gap: spacing.lg,
  },
});
