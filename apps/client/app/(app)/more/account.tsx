import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { updateAccount } from '@/src/api/account';
import { ApiError } from '@/src/api/client';
import { useAuth } from '@/src/auth/AuthContext';
import { Button } from '@/src/components/ui/Button';
import { SaveIndicator, type SaveState } from '@/src/components/ui/SaveIndicator';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function AccountScreen() {
  const { user, refreshUser } = useAuth();
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [name, setName] = useState(user?.name ?? '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [password, setPassword] = useState('');
  const [confirmation, setConfirmation] = useState('');
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const save = async () => {
    setSaveState('saving');
    setFieldErr({});
    try {
      await updateAccount({
        name: name !== user?.name ? name : undefined,
        password: password || undefined,
        password_confirmation: confirmation || undefined,
        current_password: password ? currentPassword : undefined,
      });
      await refreshUser();
      setSaveState('saved');
      setPassword('');
      setConfirmation('');
      setCurrentPassword('');
    } catch (e) {
      setSaveState('error');
      if (e instanceof ApiError) setFieldErr(fieldErrors(e.errors));
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Account" />
      <TextField label="Name" value={name} onChangeText={setName} error={fieldErr.name} />
      <TextField label="Email" value={user?.email ?? ''} editable={false} />
      <Text style={{ color: colors.mutedText, marginTop: spacing.md }}>Change password</Text>
      <TextField label="Current password" value={currentPassword} onChangeText={setCurrentPassword} secureTextEntry error={fieldErr.current_password} />
      <TextField label="New password" value={password} onChangeText={setPassword} secureTextEntry error={fieldErr.password} />
      <TextField label="Confirm new password" value={confirmation} onChangeText={setConfirmation} secureTextEntry />
      <SaveIndicator state={saveState} />
      <Button label="Save changes" onPress={save} />
      <Button label="Back" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
