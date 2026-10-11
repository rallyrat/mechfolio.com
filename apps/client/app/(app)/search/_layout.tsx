import { Slot, Stack, usePathname } from 'expo-router';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { SearchPanel } from '@/src/features/search/SearchPanel';
import { SplitPane } from '@/src/components/ui/SplitPane';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, typography } from '@/src/theme/tokens';

export default function SearchLayout() {
  const { isDesktop } = useResponsive();
  const pathname = usePathname();
  const match = pathname.match(/\/search\/(\d+)/);
  const selectedId = match ? Number(match[1]) : undefined;

  if (isDesktop) {
    return (
      <SplitPane
        master={<SearchPanel selectedVehicleId={selectedId} compact />}
        detail={
          selectedId ? (
            <Slot />
          ) : (
            <DetailPlaceholder />
          )
        }
      />
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="[vehicleId]" />
    </Stack>
  );
}

function DetailPlaceholder() {
  const { colors } = useTheme();
  return (
    <View style={[styles.placeholder, { backgroundColor: colors.background }]}>
      <Text style={{ color: colors.mutedText, fontFamily: fontFamily.regular, fontSize: typography.body }}>
        Select a vehicle to see details
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
});
