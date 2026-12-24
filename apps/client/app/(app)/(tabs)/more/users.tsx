import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { deactivateUser, listUsers, reactivateUser } from '@/src/api/admin';
import type { User } from '@/src/api/types';
import { useAuth } from '@/src/auth/AuthContext';
import { Avatar } from '@/src/components/ui/Avatar';
import { Button } from '@/src/components/ui/Button';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import { UserPlusIcon } from '@/src/components/ui/icons';
import { ListGroup } from '@/src/components/ui/List';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState } from '@/src/components/ui/States';
import { StatusBadge } from '@/src/components/ui/StatusBadge';
import { useToast } from '@/src/components/ui/Toast';
import { Txt } from '@/src/components/ui/Txt';
import { useResource } from '@/src/hooks/useResource';
import { useResponsive } from '@/src/hooks/useResponsive';
import { spacing } from '@/src/theme/tokens';
import { errorMessage } from '@/src/utils/errors';

export default function UsersScreen() {
  const router = useRouter();
  const toast = useToast();
  const { user: me } = useAuth();
  const { isMobile } = useResponsive();
  const { data: users, error, retry, reload, refresh, refreshing } = useResource(listUsers, [], 'The team didn’t load.');
  const [target, setTarget] = useState<User | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  const change = async (u: User) => {
    setBusy(u.id);
    try {
      if (u.is_active) await deactivateUser(u.id);
      else await reactivateUser(u.id);
      toast.success(u.is_active ? `${u.name} can no longer sign in.` : `${u.name} can sign in again.`);
      await reload();
    } catch (e) {
      toast.error(errorMessage(e, 'That didn’t work.'));
    } finally {
      setBusy(null);
      setTarget(null);
    }
  };

  const action = (u: User) =>
    u.id === me?.id ? null : u.is_active ? (
      <Button label="Deactivate" accessibilityLabel={`Deactivate ${u.name}`} variant="ghost" onPress={() => setTarget(u)} />
    ) : (
      <Button label="Reactivate" accessibilityLabel={`Reactivate ${u.name}`} variant="secondary" loading={busy === u.id} onPress={() => change(u)} />
    );

  return (
    <Screen
      refreshing={refreshing}
      onRefresh={refresh}
      overlay={
        <ConfirmDialog
          visible={!!target}
          title={`Deactivate ${target?.name ?? ''}?`}
          message="They lose access straight away. Their past work stays, and you can reactivate them at any time."
          confirmLabel="Deactivate"
          destructive
          loading={busy !== null}
          onCancel={() => setTarget(null)}
          onConfirm={() => target && change(target)}
        />
      }
    >
      <ScreenHeader
        title="Team"
        subtitle="Everyone who can sign in to this garage."
        trail={[{ label: 'More', href: '/more' }]}
        actions={<Button label="Invite someone" icon={UserPlusIcon} onPress={() => router.push('/more/invitations')} />}
      />
      {users ? (
        <ListGroup>
          {users.map((u) => (
            <View key={u.id} style={styles.row}>
              <Avatar name={u.name} size={40} />
              <View style={styles.fill}>
                <Txt variant="label" style={styles.name} numberOfLines={1}>
                  {u.name}
                  {u.id === me?.id ? <Txt variant="label" tone="muted"> (you)</Txt> : null}
                </Txt>
                <Txt variant="secondary" tone="muted" numberOfLines={1}>
                  {u.email}
                </Txt>
                <View style={styles.badges}>
                  <StatusBadge kind="custom" tone="muted" label={u.role === 'developer' ? 'Manager' : 'Staff'} />
                  {u.is_active ? null : <StatusBadge kind="custom" tone="warning" label="Deactivated" />}
                  {isMobile ? <View style={styles.actionBelow}>{action(u)}</View> : null}
                </View>
              </View>
              {isMobile ? null : action(u)}
            </View>
          ))}
        </ListGroup>
      ) : error ? (
        <ErrorState message={error} onRetry={retry} />
      ) : (
        <ListSkeleton rows={3} plate={false} />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, paddingLeft: spacing.lg, paddingRight: spacing.sm, paddingVertical: spacing.md },
  fill: { flex: 1, minWidth: 0, gap: 1 },
  name: { fontSize: 16, lineHeight: 22 },
  actionBelow: { marginLeft: 'auto' },
  badges: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 5 },
});
