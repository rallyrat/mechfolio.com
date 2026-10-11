import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';

import { ApiError } from '@/src/api/client';
import { getVehicle, updateVehicle } from '@/src/api/vehicles';
import { Button } from '@/src/components/ui/Button';
import { ErrorState } from '@/src/components/ui/ErrorState';
import { LoadingState } from '@/src/components/ui/LoadingState';
import { SaveIndicator, type SaveState } from '@/src/components/ui/SaveIndicator';
import { ScreenHeader } from '@/src/components/ui/ScreenHeader';
import { TextField } from '@/src/components/ui/TextField';
import { useResponsive } from '@/src/hooks/useResponsive';
import { useTheme } from '@/src/theme/ThemeProvider';
import { spacing } from '@/src/theme/tokens';
import { fieldErrors, vehicleTitle } from '@/src/utils/format';

export default function EditVehicleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const router = useRouter();
  const { colors } = useTheme();
  const { pageInset } = useResponsive();
  const [version, setVersion] = useState(0);
  const [title, setTitle] = useState('Edit vehicle');
  const [plate, setPlate] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [bodyType, setBodyType] = useState('');
  const [year, setYear] = useState('');
  const [vin, setVin] = useState('');
  const [odometer, setOdometer] = useState('');
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saveState, setSaveState] = useState<SaveState>('idle');
  const [error, setError] = useState<string | null>(null);
  const [fieldErr, setFieldErr] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const v = await getVehicle(vehicleId);
      setTitle(vehicleTitle(v));
      setPlate(v.plate_display);
      setMake(v.make);
      setModel(v.model);
      setBodyType(v.body_type ?? '');
      setYear(v.year ? String(v.year) : '');
      setVin(v.vin ?? '');
      setOdometer(String(v.odometer_value));
      setNotes(v.notes ?? '');
      setVersion(v.version);
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Failed to load vehicle');
    } finally {
      setLoading(false);
    }
  }, [vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const save = async () => {
    setSaveState('saving');
    setFieldErr({});
    setError(null);
    try {
      const updated = await updateVehicle(vehicleId, {
        plate,
        make,
        model,
        body_type: bodyType || null,
        year: year ? Number(year) : null,
        vin: vin || null,
        odometer_value: Number(odometer) || 0,
        notes: notes || null,
        version,
      });
      setVersion(updated.version);
      setSaveState('saved');
      router.replace(`/(app)/vehicles/${vehicleId}`);
    } catch (e) {
      setSaveState('error');
      if (e instanceof ApiError) {
        setError(e.message);
        setFieldErr(fieldErrors(e.errors));
        if (e.isVersionConflict) load();
      } else {
        setError("Couldn't save — retry");
      }
    }
  };

  if (loading) return <LoadingState />;
  if (error && !plate) return <ErrorState message={error} onRetry={load} />;

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{ padding: pageInset, gap: spacing.md, paddingBottom: spacing.xxxl }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Edit vehicle" subtitle={title} />
      <TextField label="Plate" value={plate} onChangeText={setPlate} autoCapitalize="characters" error={fieldErr.plate} />
      <TextField label="Make" value={make} onChangeText={setMake} error={fieldErr.make} />
      <TextField label="Model" value={model} onChangeText={setModel} error={fieldErr.model} />
      <TextField label="Body type" value={bodyType} onChangeText={setBodyType} />
      <TextField label="Year" value={year} onChangeText={setYear} keyboardType="number-pad" />
      <TextField label="VIN" value={vin} onChangeText={setVin} autoCapitalize="characters" error={fieldErr.vin} />
      <TextField label="Odometer (km)" value={odometer} onChangeText={setOdometer} keyboardType="number-pad" />
      <TextField label="Notes" value={notes} onChangeText={setNotes} multiline />
      <SaveIndicator state={saveState} />
      {error ? <Text style={{ color: colors.error }}>{error}</Text> : null}
      <Button label="Save changes" onPress={save} loading={saveState === 'saving'} />
      <Button label="Cancel" variant="ghost" onPress={() => router.back()} />
    </ScrollView>
  );
}
