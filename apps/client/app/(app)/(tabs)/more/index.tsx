import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useAuth } from '@/src/auth/AuthContext';
import { Avatar } from '@/src/components/ui/Avatar';
import { ConfirmDialog } from '@/src/components/ui/ConfirmDialog';
import {
  BuildingsIcon,
  CarIcon,
  ListChecksIcon,
  SignOutIcon,
  UserCircleIcon,
  UserPlusIcon,
  UsersIcon,
  UsersThreeIcon,
} from '@/src/components/ui/icons';
import { ListGroup, Section } from '@/src/components/ui/List';
import { ListRow } from '@/src/components/ui/ListRow';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { Txt } from '@/src/components/ui/Txt';
import { spacing } from '@/src/theme/tokens';

export default function MoreIndex() {
  const router = useRouter();
  const { user, logout, isDeveloper } = useAuth();
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  return (
    <Screen
      width="form"
      overlay={
        <ConfirmDialog
          visible={confirming}
          title="Sign out?"
          message="You’ll need your email and password to get back in."
          confirmLabel="Sign out"
          loading={busy}
          onCancel={() => setConfirming(false)}
          onConfirm={async () => {
            setBusy(true);
            await logout();
            router.replace('/(auth)/login');
          }}
        />
      }
    >
      <ScreenHeader title="More" />
      {user ? (
        <View style={styles.user}>
          <Avatar name={user.name} size={48} />
          <View style={styles.fill}>
            <Txt variant="bodyStrong" numberOfLines={1}>
              {user.name}
            </Txt>
            <Txt variant="secondary" tone="muted" numberOfLines={1}>
              {user.email}
            </Txt>
          </View>
        </View>
      ) : null}
      <Section title="Records">
        <ListGroup>
          <ListRow icon={CarIcon} title="Vehicles" href="/vehicles" />
          <ListRow icon={UsersIcon} title="Clients" href="/clients" />
        </ListGroup>
      </Section>
      {isDeveloper ? (
        <Section title="Administration">
          <ListGroup>
            <ListRow icon={UsersThreeIcon} title="Team" subtitle="Who can sign in" href="/more/users" />
            <ListRow icon={UserPlusIcon} title="Invitations" subtitle="Add someone to the garage" href="/more/invitations" />
            <ListRow icon={ListChecksIcon} title="Checklists" subtitle="Tasks added to new service jobs" href="/more/checklist-templates" />
            <ListRow icon={BuildingsIcon} title="Garage settings" subtitle="Contact details and service reminders" href="/more/garage-settings" />
          </ListGroup>
        </Section>
      ) : null}
      <Section title="You">
        <ListGroup>
          <ListRow icon={UserCircleIcon} title="Account" subtitle="Name, password and appearance" href="/more/account" />
          <ListRow icon={SignOutIcon} title="Sign out" destructive onPress={() => setConfirming(true)} />
        </ListGroup>
      </Section>
    </Screen>
  );
}

const styles = StyleSheet.create({
  user: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  fill: { flex: 1, minWidth: 0 },
});
