import { useRouter } from 'expo-router';
import React from 'react';
import { Text } from 'react-native';

import { useAuth } from '@/src/auth/AuthContext';
import { AuthScreenLayout } from '@/src/components/auth/AuthScreenLayout';
import { Button } from '@/src/components/ui/Button';
import { useTheme } from '@/src/theme/ThemeProvider';
import { fontFamily } from '@/src/theme/tokens';

export default function DeactivatedScreen() {
  const { logout } = useAuth();
  const router = useRouter();
  const { colors } = useTheme();

  return (
    <AuthScreenLayout title="Account deactivated" subtitle="Contact your garage manager if this is unexpected.">
      <Text style={{ color: colors.mutedText, fontFamily: fontFamily.regular, lineHeight: 22 }}>
        You can’t access Mechfolio until your account is reactivated.
      </Text>
      <Button
        label="Sign out"
        variant="secondary"
        onPress={async () => {
          await logout();
          router.replace('/(auth)/login');
        }}
      />
    </AuthScreenLayout>
  );
}
