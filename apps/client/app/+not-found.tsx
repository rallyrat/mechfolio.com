import { Link, Stack } from 'expo-router';
import { StyleSheet, Text, View } from 'react-native';

import { SeoHead } from '@/src/components/SeoHead';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, spacing, typography } from '@/src/theme/tokens';

export default function NotFoundScreen() {
  const { colors } = useTheme();
  return (
    <>
      <SeoHead title="Not found" description="This Mechfolio screen does not exist." path="/404" noIndex />
      <Stack.Screen options={{ title: 'Not found' }} />
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>Screen not found</Text>
        <Link href="/" style={{ marginTop: spacing.lg }}>
          <Text style={{ color: colors.accent, fontFamily: fontFamily.medium }}>Go home</Text>
        </Link>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.xl,
  },
  title: {
    fontFamily: fontFamily.semibold,
    fontSize: typography.subheading,
  },
});
