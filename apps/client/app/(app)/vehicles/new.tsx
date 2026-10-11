import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { createVehicle } from '@/src/api/vehicles';
import { ApiError } from '@/src/api/client';
import { Button } from '@/src/components/ui/Button';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { fieldErrors } from '@/src/utils/format';

export default function NewVehicleScreen() {
  const { client_id, plate } = useLocalSearchParams<{ client_id?: string; plate?: string }>();
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [clientId, setClientId] = useState(client_id ?? '');
  const [plateValue, setPlateValue] = useState(plate ?? '');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [vin, setVin] = useState('');
  const [year, setYear] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const save = async () => {
    setLoading(true);
    setError(null);
    try {
      const vehicle = await createVehicle({
        client_id: Number(clientId),
        plate: plateValue,
        make,
        model,
        vin: vin || undefined,
        year: year ? Number(year) : undefined,
      });
      router.replace(`/(app)/vehicles/${vehicle.id}`);
    } catch (e) {
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
      } else {
        setError("Couldn't save — retry");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Add vehicle" />
      <TextField label="Client ID" value={clientId} onChangeText={setClientId} keyboardType="number-pad" error={fieldErr.client_id} hint="Link to an existing client record" />
      <TextField label="Plate" value={plateValue} onChangeText={setPlateValue} autoCapitalize="characters" error={fieldErr.plate} />
      <TextField label="Make" value={make} onChangeText={setMake} error={fieldErr.make} />
      <TextField label="Model" value={model} onChangeText={setModel} error={fieldErr.model} />
      <TextField label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
      <TextField label="VIN" value={vin} onChangeText={setVin} autoCapitalize="characters" error={fieldErr.vin} />
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button label="Save vehicle" onPress={save} loading={loading} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
