import { type Href, usePathname, useRouter } from 'expo-router';
import React from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';

import { CaretLeftIcon, CaretRightIcon } from '@/src/components/ui/icons';
import { Txt } from '@/src/components/ui/Txt';
import { usePageTitle } from '@/src/hooks/usePageTitle';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { iconSize, layout, spacing } from '@/src/theme/tokens';
import { colorTransition, type PressState } from '@/src/theme/web';
import { useLinkProps } from '@/src/utils/links';
import { isTabRoute } from '@/src/utils/routes';

export type Crumb = { label: string; href: string };

/** Full trail on larger screens; on phones, a back button to the last step. */
export function Breadcrumbs({ trail: all, current }: { trail: Crumb[]; current?: string }) {
  const { colors } = useTheme();
  const { isMobile, isWide } = useResponsive();
  const router = useRouter();
  const link = useLinkProps();
  // The full sidebar lists what sits under More, so the crumb would point somewhere redundant.
  const trail = isWide ? all.filter((c) => c.href !== '/more') : all;
  const parent = trail[trail.length - 1];
  if (!parent) return null;

  if (isMobile) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Back"
        onPress={() => (router.canGoBack() ? router.back() : router.replace(parent.href as Href))}
        style={styles.back}
      >
        <CaretLeftIcon size={iconSize.md} color={colors.mutedText} />
        <Txt variant="label" tone="muted">
          Back
        </Txt>
      </Pressable>
    );
  }

  return (
    <View role="navigation" aria-label="Breadcrumb" style={styles.crumbs}>
      {trail.map((c) => (
        <React.Fragment key={c.href}>
          <Pressable
            {...link(c.href, { mode: 'dismissTo' })}
            style={(state) => [styles.crumb, { opacity: (state as PressState).hovered ? 1 : 0.88 }, colorTransition]}
          >
            {(state) => (
              <Txt variant="secondary" tone={(state as PressState).hovered ? 'default' : 'muted'}>
                {c.label}
              </Txt>
            )}
          </Pressable>
          {current || c !== parent ? <CaretRightIcon size={12} color={colors.subtleText} /> : null}
        </React.Fragment>
      ))}
      {current ? (
        <Txt variant="secondary" aria-current="page" numberOfLines={1} style={styles.shrink}>
          {current}
        </Txt>
      ) : null}
    </View>
  );
}

type HeaderProps = {
  title: string;
  /** For the browser tab, when the title alone doesn’t say which record this is. */
  pageTitle?: string;
  subtitle?: string;
  trail?: Crumb[];
  /** Page actions. Beside the title on larger screens, below it on phones. */
  actions?: React.ReactNode;
  badge?: React.ReactNode;
  /** Last breadcrumb, when the title would repeat the one before it. */
  crumb?: string;
  /** Keep a single short action beside the title on phones too. */
  inlineAction?: boolean;
};

export function ScreenHeader({ crumb, inlineAction, title, pageTitle, subtitle, trail, actions, badge }: HeaderProps) {
  const { isMobile } = useResponsive();
  usePageTitle(pageTitle ?? title);
  return (
    <View style={styles.header}>
      {trail ? <Breadcrumbs trail={trail} current={crumb ?? title} /> : null}
      <View style={[styles.headerRow, isMobile && !inlineAction && styles.headerRowMobile]}>
        <View style={styles.headerText}>
          <View style={styles.titleRow}>
            <Txt variant="title" level={1} style={styles.shrink}>
              {title}
            </Txt>
            {badge}
          </View>
          {subtitle ? <Txt tone="muted">{subtitle}</Txt> : null}
        </View>
        {actions ? <View style={styles.actions}>{actions}</View> : null}
      </View>
    </View>
  );
}

type ScreenProps = {
  children: React.ReactNode;
  /** Forms read best narrow; lists and tables use the full column. */
  width?: 'content' | 'form';
  /** Stays visible at the bottom: the primary action of a form or job. */
  footer?: React.ReactNode;
  /** Shown just above the footer, so a failed save is visible wherever the form is scrolled. */
  notice?: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Rendered outside the scroll area, e.g. dialogs. */
  overlay?: React.ReactNode;
  gap?: number;
};

export function Screen({ children, width = 'content', footer, notice, refreshing = false, onRefresh, overlay, gap = spacing.xl }: ScreenProps) {
  const { colors } = useTheme();
  const { pageInset, isMobile } = useResponsive();
  const insets = useSafeAreaInsets();
  // The tab bar, where there is one, already clears the home indicator.
  const onTab = isTabRoute(usePathname());
  const bottomInset = isMobile && onTab ? 0 : insets.bottom;
  const maxWidth = (width === 'form' ? layout.formMax : layout.contentMax) + pageInset * 2;

  return (
    <KeyboardAvoidingView
      style={[styles.fill, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' && footer ? 'padding' : undefined}
    >
      <ScrollView
        style={styles.fill}
        keyboardShouldPersistTaps="handled"
        // On the web, focusing a field scrolls it into view, and "on-drag" would then blur it.
        keyboardDismissMode={Platform.OS === 'web' ? 'none' : 'on-drag'}
        refreshControl={
          onRefresh && Platform.OS !== 'web' ? (
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.mutedText} colors={[colors.accent]} />
          ) : undefined
        }
        contentContainerStyle={[
          styles.content,
          { maxWidth, paddingHorizontal: pageInset, paddingTop: isMobile ? spacing.md : spacing.xl, gap },
          !footer && { paddingBottom: spacing.xxxl + bottomInset },
        ]}
      >
        {children}
      </ScrollView>
      {footer ? (
        <View style={[styles.footer, { backgroundColor: colors.surface, borderTopColor: colors.border, paddingBottom: bottomInset }]}>
          {notice ? <View style={[styles.notice, { maxWidth, paddingHorizontal: pageInset }]}>{notice}</View> : null}
          <View style={[styles.footerInner, isMobile && styles.footerMobile, { maxWidth, paddingHorizontal: pageInset }]}>
            {footer}
          </View>
        </View>
      ) : null}
      {overlay}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  shrink: { flexShrink: 1 },
  crumb: { paddingVertical: 12, marginVertical: -12 },
  content: { width: '100%', paddingBottom: spacing.xxxl },
  footer: { borderTopWidth: 1 },
  footerInner: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  notice: { width: '100%', paddingTop: spacing.md },
  footerMobile: { paddingVertical: 10 },
  back: { flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', minHeight: 44, marginLeft: -5 },
  crumbs: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, minHeight: 24 },
  header: { gap: spacing.sm },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: spacing.lg },
  headerRowMobile: { flexDirection: 'column', gap: spacing.md },
  headerText: { flexShrink: 1, gap: 2 },
  titleRow: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: spacing.md },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm },
});
