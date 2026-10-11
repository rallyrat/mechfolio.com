import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { deactivateUser, listUsers, reactivateUser } from '@/src/api/admin';
import type { User } from '@/src/api/types';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';

export default function UsersScreen() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [confirmId, setConfirmId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setUsers(await listUsers());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load users');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const toggleActive = async (user: User) => {
    if (user.is_active) {
      setConfirmId(user.id);
      return;
    }
    await reactivateUser(user.id);
    load();
  };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: colors.background }} contentContainerStyle={{ padding: pageInset }}>
      <ScreenHeader title="Users" subtitle="Developer-only team management." />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {users.map((u) => (
          <ListRow
            key={u.id}
            title={u.name}
            subtitle={`${u.email} · ${u.role}`}
            meta={
              <StatusBadge
                kind="custom"
                label={u.is_active ? 'Active' : 'Inactive'}
                tone={u.is_active ? 'success' : 'muted'}
              />
            }
            onPress={() => toggleActive(u)}
          />
        ))}
      </View>
      <ConfirmDialog
        visible={confirmId !== null}
        title="Deactivate user?"
        message="They will lose access until reactivated."
        destructive
        confirmLabel="Deactivate"
        onCancel={() => setConfirmId(null)}
        onConfirm={async () => {
          if (confirmId) await deactivateUser(confirmId);
          setConfirmId(null);
          load();
        }}
      />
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
