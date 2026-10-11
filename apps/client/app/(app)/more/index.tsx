import { useRouter } from 'expo-router';
import React from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { Gear, SignOut, UserCircle, UsersThree, Wrench } from 'phosphor-react-native';

import { useAuth } from '@/src/auth/AuthContext';
import { ListRow } from '@/src/components/ui/ListRow';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';

export default function MoreIndex() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const router = useRouter();
  const { user, logout, isDeveloper } = useAuth();

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, paddingBottom: spacing.xxxl }}
    >
      <ScreenHeader title="More" subtitle={user ? `${user.name} · ${user.email}` : undefined} />

      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        <ListRow
          title="Account"
          subtitle="Name and password"
          onPress={() => router.push('/(app)/more/account')}
          meta={<UserCircle size={22} color={colors.mutedText} />}
        />
        {isDeveloper ? (
          <>
            <ListRow
              title="Users"
              onPress={() => router.push('/(app)/more/users')}
              meta={<UsersThree size={22} color={colors.mutedText} />}
            />
            <ListRow
              title="Invitations"
              onPress={() => router.push('/(app)/more/invitations')}
              meta={<UsersThree size={22} color={colors.mutedText} />}
            />
            <ListRow
              title="Garage settings"
              onPress={() => router.push('/(app)/more/garage-settings')}
              meta={<Gear size={22} color={colors.mutedText} />}
            />
            <ListRow
              title="Checklist templates"
              onPress={() => router.push('/(app)/more/checklist-templates')}
              meta={<Wrench size={22} color={colors.mutedText} />}
            />
          </>
        ) : null}
        <ListRow
          title="Sign out"
          onPress={async () => {
            await logout();
            router.replace('/(auth)/login');
          }}
          meta={<SignOut size={22} color={colors.error} />}
          showChevron={false}
        />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  group: {
    borderRadius: radius.panel,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
});
