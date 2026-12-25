import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';

import { ApiError } from '@/src/api/client';
import type { Vehicle } from '@/src/api/types';
import { getVehicle, updateVehicle } from '@/src/api/vehicles';
import { FormFooter } from '@/src/components/ui/FormFooter';
import { Screen, ScreenHeader } from '@/src/components/ui/Screen';
import { ListSkeleton } from '@/src/components/ui/Skeleton';
import { ErrorState, Notice } from '@/src/components/ui/States';
import { useToast } from '@/src/components/ui/Toast';
import { OpenTaken, plateTakenIn, type TakenPlate } from '@/src/features/records/DuplicateNotice';
import { useVehicle } from '@/src/features/vehicles/VehicleContext';
import { checkVehicle, emptyVehicle, updatePayload, vehicleAlias, VehicleFields, vehicleValues } from '@/src/features/vehicles/VehicleFields';
import { conflictMessage, useForm } from '@/src/hooks/useForm';
import { useGoBack } from '@/src/hooks/useGoBack';
import { useUnsavedChanges } from '@/src/hooks/useUnsavedChanges';
import { errorMessage } from '@/src/utils/errors';

export default function EditVehicleScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const vehicleId = Number(id);
  const router = useRouter();
  const toast = useToast();
  const goBack = useGoBack(`/vehicles/${id}`);
  const { reload: reloadRecord } = useVehicle();
  const [vehicle, setVehicle] = useState<Vehicle | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [taken, setTaken] = useState<TakenPlate | null>(null);
  const form = useForm(emptyVehicle);
  const { values, reset, merge, check, fail, error, setError, dirty } = form;
  const { dialog, release } = useUnsavedChanges(dirty);

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const v = await getVehicle(vehicleId);
      setVehicle(v);
      reset(vehicleValues(v));
    } catch (e) {
      setLoadError(errorMessage(e, 'This vehicle didn’t load.'));
    }
  }, [reset, vehicleId]);

  useEffect(() => {
    load();
  }, [load]);

  const conflict = async () => {
    try {
      const v = await getVehicle(vehicleId);
      setVehicle(v);
      setError(conflictMessage('vehicle', merge(vehicleValues(v))));
    } catch (e) {
      fail(e, 'Someone else changed this vehicle, and their version didn’t load.');
    }
  };

  const save = async () => {
    if (!vehicle || !check(checkVehicle(values, vehicle))) return;
    setSaving(true);
    setTaken(null);
    try {
      const { warning } = await updateVehicle(vehicleId, { ...updatePayload(values, vehicle), version: vehicle.version });
      await reloadRecord();
      toast.success(['Vehicle updated.', warning].filter(Boolean).join(' '));
      release(() => (router.canGoBack() ? router.back() : router.replace(`/vehicles/${vehicleId}`)));
    } catch (e) {
      if (e instanceof ApiError && e.isVersionConflict) await conflict();
      else {
        setTaken(plateTakenIn(e));
        fail(e, 'The changes weren’t saved.', vehicleAlias);
      }
    } finally {
      setSaving(false);
    }
  };

  const plate = vehicle?.plate_display ?? 'Vehicle';
  return (
    <Screen
      width="form"
      overlay={dialog}
      notice={error ? <Notice tone="error" action={taken ? <OpenTaken vehicle={taken} /> : undefined}>{error}</Notice> : undefined}
      footer={vehicle ? <FormFooter label="Save changes" onSave={save} onCancel={goBack} saving={saving} disabled={!dirty} /> : undefined}
    >
      <ScreenHeader
        title={`Edit ${plate}`}
        crumb="Edit"
        trail={[
          { label: 'Vehicles', href: '/vehicles' },
          { label: plate, href: `/vehicles/${id}` },
        ]}
      />
      {vehicle ? (
        <VehicleFields form={form} unit={vehicle.odometer_unit} reading={vehicle.odometer_value} />
      ) : loadError ? (
        <ErrorState message={loadError} onRetry={load} />
      ) : (
        <ListSkeleton rows={6} plate={false} />
      )}
    </Screen>
  );
}
