import { Tabs, useLocalSearchParams } from 'expo-router';
import React from 'react';

import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, typography } from '@/src/theme/tokens';

export default function VehicleTabsLayout() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.mutedText,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fontFamily.medium, fontSize: typography.caption },
      }}
    >
      <Tabs.Screen name="index" options={{ title: 'Overview' }} />
      <Tabs.Screen name="history" options={{ title: 'History' }} />
      <Tabs.Screen name="documents" options={{ title: 'Documents' }} />
      <Tabs.Screen name="reminders" options={{ title: 'Reminders' }} initialParams={{ id }} />
      <Tabs.Screen name="edit" options={{ href: null }} />
      <Tabs.Screen name="transfer" options={{ href: null }} />
    </Tabs>
  );
}
