import { Stack, Tabs, usePathname } from 'expo-router';
import React from 'react';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { useAuth } from '@/src/auth/AuthContext';
import { Logo, LogoMark } from '@/src/components/brand/Logo';
import { SeoHead } from '@/src/components/SeoHead';
import { Avatar } from '@/src/components/ui/Avatar';
import { IconButton } from '@/src/components/ui/Button';
import {
  BellIcon,
  BuildingsIcon,
  CarIcon,
  HouseIcon,
  type Icon,
  ListChecksIcon,
  SignOutIcon,
  SquaresFourIcon,
  UserPlusIcon,
  UsersIcon,
  UsersThreeIcon,
  WrenchIcon,
} from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { useNamedPage } from '@/src/hooks/usePageTitle';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useSignOut } from '@/src/hooks/useSignOut';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily, iconSize, layout, radius, spacing } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';
import { isTabRoute } from '@/src/utils/routes';

type NavItem = { href: string; label: string; icon: Icon; match: RegExp };

const WORKSHOP: NavItem[] = [
  { href: '/search', label: 'Home', icon: HouseIcon, match: /^\/search/ },
  { href: '/jobs', label: 'Jobs', icon: WrenchIcon, match: /^\/jobs/ },
  { href: '/vehicles', label: 'Vehicles', icon: CarIcon, match: /^\/vehicles/ },
  { href: '/clients', label: 'Clients', icon: UsersIcon, match: /^\/clients/ },
  { href: '/reminders', label: 'Reminders', icon: BellIcon, match: /^\/reminders/ },
];
const ADMIN: NavItem[] = [
  { href: '/more/users', label: 'Team', icon: UsersThreeIcon, match: /^\/more\/users/ },
  { href: '/more/invitations', label: 'Invitations', icon: UserPlusIcon, match: /^\/more\/invitations/ },
  { href: '/more/checklist-templates', label: 'Checklists', icon: ListChecksIcon, match: /^\/more\/checklist/ },
  { href: '/more/garage-settings', label: 'Garage settings', icon: BuildingsIcon, match: /^\/more\/garage/ },
];

function titleForPath(pathname: string): string {
  return [...WORKSHOP, ...ADMIN].find((i) => i.match.test(pathname))?.label ?? 'Account';
}

function SideLink({ item, active, compact }: { item: NavItem; active: boolean; compact: boolean }) {
  const { colors } = useTheme();
  const link = useLinkProps();
  // From a record, go back to the tabs instead of stacking a second copy of them.
  const inTabs = isTabRoute(usePathname());
  const IconCmp = item.icon;
  return (
    <Pressable
      {...link(item.href, { mode: inTabs ? 'navigate' : 'dismissTo' })}
      accessibilityLabel={item.label}
      accessibilityState={{ selected: active }}
      aria-current={active ? 'page' : undefined}
      style={(state) => [
        styles.sideItem,
        compact && styles.sideItemCompact,
        {
          backgroundColor: active
            ? colors.surfaceSelected
            : (state as PressState).hovered || state.pressed
              ? colors.surfaceMuted
              : 'transparent',
        },
        colorTransition,
      ]}
    >
      <IconCmp size={iconSize.md} color={active ? colors.accentText : colors.mutedText} weight={active ? 'fill' : 'regular'} />
      <Txt
        variant={compact ? 'caption' : 'label'}
        tone={active ? 'default' : 'muted'}
        numberOfLines={1}
        maxFontSizeMultiplier={1.3}
        style={[compact ? styles.railLabel : styles.sideLabel, active && { fontFamily: fontFamily.semibold }]}
      >
        {compact && item.label === 'Garage settings' ? 'Garage' : item.label}
      </Txt>
    </Pressable>
  );
}

function Sidebar({ compact }: { compact: boolean }) {
  const { colors } = useTheme();
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { user, isDeveloper } = useAuth();
  const signOut = useSignOut();
  const link = useLinkProps();
  // The rail keeps daily destinations only; administration sits one tap away under More.
  const more: NavItem = { href: '/more', label: 'More', icon: SquaresFourIcon, match: /^\/more/ };

  return (
    <View
      role="navigation"
      aria-label="Main"
      style={[
        styles.sidebar,
        compact ? styles.rail : styles.wide,
        { borderRightColor: colors.border, paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.md },
      ]}
    >
      <View style={compact ? styles.railBrand : styles.brand}>{compact ? <LogoMark size={34} /> : <Logo height={25} />}</View>

      <View style={styles.sideGroup}>
        {WORKSHOP.map((i) => (
          <SideLink key={i.href} item={i} active={i.match.test(pathname)} compact={compact} />
        ))}
        {compact ? <SideLink item={more} active={more.match.test(pathname)} compact /> : null}
      </View>

      {!compact && isDeveloper ? (
        <View style={styles.sideGroup}>
          <Txt variant="caption" tone="subtle" style={styles.groupLabel}>
            Administration
          </Txt>
          {ADMIN.map((i) => (
            <SideLink key={i.href} item={i} active={i.match.test(pathname)} compact={false} />
          ))}
        </View>
      ) : null}

      <View style={styles.spacer} />

      {user && !compact ? (
        <View style={[styles.userRow, { borderTopColor: colors.border }]}>
          <Pressable
            {...link('/more/account', { mode: isTabRoute(pathname) ? 'navigate' : 'dismissTo' })}
            style={(state) => [
              styles.user,
              { backgroundColor: (state as PressState).hovered ? colors.surfaceMuted : 'transparent' },
              colorTransition,
            ]}
          >
            <Avatar name={user.name} />
            <View style={styles.userText}>
              <Txt variant="label" numberOfLines={1}>
                {user.name}
              </Txt>
              <Txt variant="caption" tone="muted" numberOfLines={1}>
                Your account
              </Txt>
            </View>
          </Pressable>
          <IconButton
            icon={SignOutIcon}
            label="Sign out"
            onPress={signOut}
          />
        </View>
      ) : null}
    </View>
  );
}

type TabName = 'search' | 'jobs' | 'reminders' | 'more';

/** The vehicle and client lists open from Home, so that tab stays lit while they are on screen. */
function useTabActive(name: TabName) {
  const pathname = usePathname();
  return name === 'search' ? /^\/(search|vehicles|clients)/.test(pathname) : pathname.startsWith(`/${name}`);
}

function tabLabel(name: TabName, label: string) {
  return function TabLabel() {
    const active = useTabActive(name);
    return (
      <Txt variant="caption" tone={active ? 'default' : 'muted'} maxFontSizeMultiplier={1.3} style={active && { fontFamily: fontFamily.semibold }}>
        {label}
      </Txt>
    );
  };
}

/** The brand tab hangs over the active destination. */
function tabIcon(name: TabName, IconCmp: Icon) {
  return function TabIcon() {
    const { colors } = useTheme();
    const focused = useTabActive(name);
    return (
      <View style={styles.tabIcon}>
        {focused ? (
          <Svg width={14} height={6} viewBox="0 0 14 6" style={styles.tabMarker}>
            <Path d="M0 0H14V1L7 6L0 1Z" fill={colors.brandTab} />
          </Svg>
        ) : null}
        <IconCmp size={iconSize.lg} color={focused ? colors.text : colors.mutedText} weight={focused ? 'fill' : 'regular'} />
      </View>
    );
  };
}

const TABS = [
  { name: 'search', title: 'Home', icon: tabIcon('search', HouseIcon), label: tabLabel('search', 'Home') },
  { name: 'jobs/index', title: 'Jobs', icon: tabIcon('jobs', WrenchIcon), label: tabLabel('jobs', 'Jobs') },
  { name: 'reminders/index', title: 'Reminders', icon: tabIcon('reminders', BellIcon), label: tabLabel('reminders', 'Reminders') },
  { name: 'more', title: 'More', icon: tabIcon('more', SquaresFourIcon), label: tabLabel('more', 'More') },
] as const;

/** Sidebar on larger screens; records and forms open in one stack above the tabs. */
export function AppShell() {
  const { isMobile, isWide } = useResponsive();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const named = useNamedPage(pathname);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <SeoHead
        title={named ?? titleForPath(pathname)}
        description="Staff-only Mechfolio garage workspace."
        path={pathname || '/search'}
        noIndex
      />
      {isMobile ? null : <Sidebar compact={!isWide} />}
      <View key="content" style={[styles.content, { paddingTop: insets.top }]} role="main">
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.background },
            animation: isMobile ? 'default' : 'none',
          }}
        />
      </View>
    </View>
  );
}

/** The top-level destinations. Phones get the tab bar; the sidebar drives the same tabs elsewhere. */
export function AppTabs() {
  const { isMobile } = useResponsive();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.background },
        tabBarHideOnKeyboard: true,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: isMobile
          ? {
              backgroundColor: colors.surface,
              borderTopColor: colors.border,
              borderTopWidth: 1,
              paddingBottom: insets.bottom,
              height: 62 + insets.bottom,
              elevation: 0,
            }
          : { display: 'none' },
        tabBarItemStyle: { paddingTop: 0 },
      }}
    >
      {TABS.map((t, i) => (
        <Tabs.Screen
          key={t.name}
          name={t.name}
          options={{
            title: t.title,
            tabBarIcon: t.icon,
            tabBarLabel: t.label,
            // VoiceOver reads the position; the default would count the two hidden tabs as well.
            tabBarAccessibilityLabel: Platform.OS === 'ios' ? `${t.title}, tab, ${i + 1} of ${TABS.length}` : undefined,
          }}
        />
      ))}
      <Tabs.Screen name="vehicles/index" options={{ href: null }} />
      <Tabs.Screen name="clients/index" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, flexDirection: 'row' },
  content: { flex: 1, minWidth: 0 },
  sidebar: { borderRightWidth: 1, gap: spacing.xl },
  wide: { width: layout.sidebarWidth, paddingHorizontal: spacing.md },
  rail: { width: layout.railWidth + 8, paddingHorizontal: 6 },
  brand: { paddingHorizontal: spacing.sm, paddingTop: 6 },
  railBrand: { alignItems: 'center' },
  sideGroup: { gap: 2 },
  groupLabel: { paddingHorizontal: 10, marginBottom: 4 },
  sideItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    minHeight: 40,
    paddingHorizontal: 10,
    borderRadius: radius.control,
  },
  sideItemCompact: { flexDirection: 'column', justifyContent: 'center', gap: 3, minHeight: 58, paddingHorizontal: 0 },
  sideLabel: { fontSize: 15 },
  railLabel: { fontSize: 11, letterSpacing: 0 },
  spacer: { flex: 1 },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: 4, borderTopWidth: 1, paddingTop: spacing.md },
  user: { flex: 1, minWidth: 0, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 6, borderRadius: radius.control },
  userText: { flex: 1, minWidth: 0 },
  tabIcon: { alignItems: 'center', justifyContent: 'center', width: 48, height: 34 },
  tabMarker: { position: 'absolute', top: -2 },
});
