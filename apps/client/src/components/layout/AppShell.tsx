import { Href, Tabs, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  Bell,
  ListChecks,
  MagnifyingGlass,
  SquaresFour,
} from 'phosphor-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SeoHead } from '@/src/components/SeoHead';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, layout, spacing, typography } from '@/src/theme/tokens';

function titleForPath(pathname: string): string {
  if (pathname.startsWith('/jobs')) return 'Jobs';
  if (pathname.startsWith('/reminders')) return 'Reminders';
  if (pathname.startsWith('/more')) return 'More';
  if (pathname.startsWith('/clients')) return 'Client';
  if (pathname.startsWith('/vehicles')) return 'Vehicle';
  if (pathname.startsWith('/search')) return 'Search';
  return 'Workspace';
}

const NAV_ITEMS: { href: Href; label: string; icon: typeof MagnifyingGlass; match: RegExp }[] = [
  { href: '/(app)/search', label: 'Search', icon: MagnifyingGlass, match: /^\/search/ },
  { href: '/(app)/jobs', label: 'Jobs', icon: ListChecks, match: /^\/jobs/ },
  { href: '/(app)/reminders', label: 'Reminders', icon: Bell, match: /^\/reminders/ },
  { href: '/(app)/more', label: 'More', icon: SquaresFour, match: /^\/more/ },
];

function SidebarNav() {
  const { colors } = useTheme();
  const pathname = usePathname();
  const router = useRouter();
  const insets = useSafeAreaInsets();

  return (
    <View
      style={[
        styles.sidebar,
        {
          backgroundColor: colors.surface,
          borderRightColor: colors.border,
          paddingTop: insets.top + spacing.lg,
        },
      ]}
    >
      <Text style={[styles.brand, { color: colors.accent }]}>Mechfolio</Text>
      {NAV_ITEMS.map(({ href, label, icon: Icon, match }) => {
        const active = match.test(pathname);
        return (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => router.push(href)}
            style={[
              styles.sideItem,
              active && { backgroundColor: colors.surfaceMuted },
            ]}
          >
            <Icon size={28} color={active ? colors.accent : colors.mutedText} />
            <Text
              style={{
                color: active ? colors.text : colors.mutedText,
                fontFamily: fontFamily.medium,
                fontSize: typography.body,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function AppShell() {
  const { isDesktop } = useResponsive();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const seo = (
    <SeoHead
      title={titleForPath(pathname)}
      description="Staff-only Mechfolio garage workspace."
      path={pathname || '/search'}
      noIndex
    />
  );

  if (isDesktop) {
    return (
      <View style={[styles.desktopRoot, { backgroundColor: colors.background }]}>
        {seo}
        <SidebarNav />
        <View style={styles.desktopContent}>
          <Tabs screenOptions={{ headerShown: false, tabBarStyle: { display: 'none' } }}>
            <Tabs.Screen name="search" />
            <Tabs.Screen name="jobs" />
            <Tabs.Screen name="reminders" />
            <Tabs.Screen name="more" />
            <Tabs.Screen name="clients" options={{ href: null }} />
            <Tabs.Screen name="vehicles" options={{ href: null }} />
          </Tabs>
        </View>
      </View>
    );
  }

  return (
    <>
      {seo}
      <View
        style={[
          styles.phoneRoot,
          {
            backgroundColor: colors.background,
            // Clear status bar / Dynamic Island / notch on native phones.
            paddingTop: insets.top,
          },
        ]}
      >
        <Tabs
          screenOptions={{
            headerShown: false,
            tabBarActiveTintColor: colors.accent,
            tabBarInactiveTintColor: colors.mutedText,
            tabBarStyle: {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              paddingBottom: insets.bottom,
              height: 56 + insets.bottom,
            },
            tabBarLabelStyle: {
              fontFamily: fontFamily.medium,
              fontSize: typography.caption,
            },
          }}
        >
          <Tabs.Screen
            name="search"
            options={{
              title: 'Search',
              tabBarIcon: ({ color }) => <MagnifyingGlass size={28} color={String(color)} />,
            }}
          />
          <Tabs.Screen
            name="jobs"
            options={{
              title: 'Jobs',
              tabBarIcon: ({ color }) => <ListChecks size={28} color={String(color)} />,
            }}
          />
          <Tabs.Screen
            name="reminders"
            options={{
              title: 'Reminders',
              tabBarIcon: ({ color }) => <Bell size={28} color={String(color)} />,
            }}
          />
          <Tabs.Screen
            name="more"
            options={{
              title: 'More',
              tabBarIcon: ({ color }) => <SquaresFour size={28} color={String(color)} />,
            }}
          />
          <Tabs.Screen name="clients" options={{ href: null }} />
          <Tabs.Screen name="vehicles" options={{ href: null }} />
        </Tabs>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  desktopRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  phoneRoot: {
    flex: 1,
  },
  sidebar: {
    width: 220,
    borderRightWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: spacing.md,
    gap: spacing.xs,
  },
  brand: {
    fontFamily: fontFamily.bold,
    fontSize: typography.subheading,
    marginBottom: spacing.lg,
    paddingHorizontal: spacing.sm,
  },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: layout.minTouchTarget,
    paddingHorizontal: spacing.sm,
    borderRadius: 8,
  },
  desktopContent: {
    flex: 1,
  },
});
