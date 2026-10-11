import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { createInvitation, listInvitations, resendInvitation, revokeInvitation } from '@/src/api/admin';
import type { Invitation } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { ListRow } from '@/src/components/ui/ListRow';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { radius, spacing } from '@/src/theme/tokens';
import { formatDate } from '@/src/utils/format';

export default function InvitationsScreen() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [items, setItems] = useState<Invitation[]>([]);
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setItems(await listInvitations());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const invite = async () => {
    await createInvitation({ email, name });
    setEmail('');
    setName('');
    load();
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Invitations" />
      <TextField label="Name" value={name} onChangeText={setName} />
      <TextField label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" />
      <Button label="Send invitation" onPress={invite} />
      {loading ? <LoadingState /> : null}
      {error ? <ErrorState message={error} onRetry={load} /> : null}
      <View style={[styles.group, { borderColor: colors.border, backgroundColor: colors.surface }]}>
        {items.map((inv) => (
          <ListRow
            key={inv.id}
            title={inv.name}
            subtitle={`${inv.email} · expires ${formatDate(inv.expires_at)}`}
            onPress={async () => {
              if (inv.revoked_at || inv.accepted_at) return;
              await resendInvitation(inv.id);
            }}
            meta={
              !inv.accepted_at && !inv.revoked_at ? (
                <Button
                  label="Revoke"
                  variant="ghost"
                  onPress={async () => {
                    await revokeInvitation(inv.id);
                    load();
                  }}
                />
              ) : undefined
            }
          />
        ))}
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
