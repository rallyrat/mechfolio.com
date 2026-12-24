import { type Href, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { LogoMark } from '@/src/components/brand/Logo';
import { SeoHead } from '@/src/components/SeoHead';
import { Button } from '@/src/components/ui/Button';
import { Txt } from '@/src/components/ui/Txt';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';

export default function NotFoundScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  return (
    <View role="main" style={[styles.root, { backgroundColor: colors.background }]}>
      <SeoHead title="Page not found" description="This Mechfolio page does not exist." path="/404" noIndex />
      <LogoMark size={48} />
      <View style={styles.text}>
        <Txt variant="title" level={1} style={styles.centre}>
          Page not found
        </Txt>
        <Txt tone="muted" style={styles.centre}>
          The link may be old, or the record may have moved.
        </Txt>
      </View>
      <Button label="Go to Home" onPress={() => router.replace('/' as Href)} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl, gap: spacing.xl },
  text: { gap: 6, maxWidth: 360 },
  centre: { textAlign: 'center' },
});
