import { Slot, Stack, usePathname } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { SearchPanel } from '@/src/features/home/SearchPanel';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';

/** Desktop keeps search beside the record, so checking several cars needs no going back. */
export default function SearchLayout() {
  const { isDesktop, isWide } = useResponsive();
  const { colors } = useTheme();
  const pathname = usePathname();
  const match = pathname.match(/\/search\/(\d+)/);

  if (!isDesktop) return <Stack screenOptions={{ headerShown: false }} />;

  return (
    <View style={styles.row}>
      <View style={[styles.master, { width: isWide ? 420 : 380, borderRightColor: colors.border }]}>
        <SearchPanel pane selectedVehicleId={match ? Number(match[1]) : undefined} />
      </View>
      <View style={styles.detail}>
        <Slot />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row' },
  master: { borderRightWidth: 1 },
  detail: { flex: 1, minWidth: 0 },
});
