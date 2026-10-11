import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Switch, Text, View } from 'react-native';

import { getGarageSettings, updateGarageSettings } from '@/src/api/admin';
import { ApiError } from '@/src/api/client';
import type { GarageSettings } from '@/src/api/types';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { SaveIndicator, type SaveState } from '@/src/components/ui/SaveIndicator';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';

export default function GarageSettingsScreen() {
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [settings, setSettings] = useState<GarageSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setSettings(await getGarageSettings());
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load settings');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    if (!settings) return;
    setSaveState('saving');
    try {
      const updated = await updateGarageSettings({
        garage_name: settings.garage_name,
        address: settings.address,
        phone: settings.phone,
        email: settings.email,
        reminder_copy_enabled: settings.reminder_copy_enabled,
        reminder_copy_email: settings.reminder_copy_email,
        default_service_interval_months: settings.default_service_interval_months,
        reminder_lead_days: settings.reminder_lead_days,
        odometer_unit: settings.odometer_unit,
        vin_override_enabled: settings.vin_override_enabled,
        version: settings.version,
      });
      setSettings(updated);
      setSaveState('saved');
    } catch (e) {
      setSaveState('error');
      if (e instanceof ApiError && e.isVersionConflict) load();
    }
  };

  if (loading) return <LoadingState />;
  if (error || !settings) return <ErrorState message={error ?? 'Settings unavailable'} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Garage settings" />
      <TextField label="Garage name" value={settings.garage_name} onChangeText={(v) => setSettings({ ...settings, garage_name: v })} />
      <TextField label="Address" value={settings.address ?? ''} onChangeText={(v) => setSettings({ ...settings, address: v })} multiline />
      <TextField label="Phone" value={settings.phone ?? ''} onChangeText={(v) => setSettings({ ...settings, phone: v })} />
      <TextField label="Email" value={settings.email ?? ''} onChangeText={(v) => setSettings({ ...settings, email: v })} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: colors.text }}>Reminder copy to garage</Text>
        <Switch
          value={settings.reminder_copy_enabled}
          onValueChange={(v) => setSettings({ ...settings, reminder_copy_enabled: v })}
        />
      </View>
      <TextField
        label="Reminder copy email"
        value={settings.reminder_copy_email ?? ''}
        onChangeText={(v) => setSettings({ ...settings, reminder_copy_email: v })}
      />
      <SaveIndicator state={saveState} />
      <Button label="Save settings" onPress={save} />
    </ScrollView>
  );
}
