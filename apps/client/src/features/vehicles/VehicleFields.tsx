import React from 'react';

import type { OdometerUnit, Vehicle } from '@/src/api/types';
import { FieldRow } from '@/src/components/ui/FieldRow';
import { Panel, Section } from '@/src/components/ui/List';
import { TextField } from '@/src/components/ui/TextField';
import { nullable, optional, type useForm, wholeNumber } from '@/src/hooks/useForm';

export const emptyVehicle = {
  plate: '',
  make: '',
  model: '',
  body_type: '',
  year: '',
  vin: '',
  odometer: '',
  notes: '',
};
export type VehicleValues = typeof emptyVehicle;

export function vehicleValues(v: Vehicle): VehicleValues {
  return {
    plate: v.plate_display,
    make: v.make,
    model: v.model,
    body_type: v.body_type ?? '',
    year: v.year ? String(v.year) : '',
    vin: v.vin ?? '',
    odometer: String(v.odometer_value),
    notes: v.notes ?? '',
  };
}

export function checkVehicle(v: VehicleValues): Partial<Record<keyof VehicleValues, string>> {
  const year = wholeNumber(v.year);
  const odometer = wholeNumber(v.odometer);
  return {
    plate: v.plate.trim() ? undefined : 'Enter the registration plate.',
    make: v.make.trim() ? undefined : 'Enter the make, like Toyota.',
    model: v.model.trim() ? undefined : 'Enter the model, like Yaris.',
    year: year === undefined || (year >= 1900 && year <= 2100) ? undefined : 'Enter a four-digit year.',
    odometer: Number.isNaN(odometer) ? 'Use numbers only.' : undefined,
  };
}

/** API names that differ from the form's. */
export const vehicleAlias = { odometer_value: 'odometer' } as const;

export function createPayload(v: VehicleValues) {
  return {
    plate: v.plate.trim(),
    make: v.make.trim(),
    model: v.model.trim(),
    body_type: optional(v.body_type),
    year: wholeNumber(v.year),
    vin: optional(v.vin)?.toUpperCase(),
    odometer_value: wholeNumber(v.odometer),
    notes: optional(v.notes),
  };
}

export function updatePayload(v: VehicleValues) {
  return {
    plate: v.plate.trim(),
    make: v.make.trim(),
    model: v.model.trim(),
    body_type: nullable(v.body_type),
    year: wholeNumber(v.year) ?? null,
    vin: nullable(v.vin)?.toUpperCase() ?? null,
    odometer_value: wholeNumber(v.odometer) ?? 0,
    notes: nullable(v.notes),
  };
}

type Form = Pick<ReturnType<typeof useForm<VehicleValues>>, 'values' | 'set' | 'errors'>;

export function VehicleFields({ form: { values, set, errors }, unit }: { form: Form; unit: OdometerUnit }) {
  return (
    <>
      <Section title="Vehicle">
        <Panel>
          <TextField
            label="Plate"
            required
            plate
            value={values.plate}
            onChangeText={set('plate')}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            error={errors.plate}
          />
          <FieldRow>
            <TextField label="Make" required value={values.make} onChangeText={set('make')} autoCapitalize="words" error={errors.make} />
            <TextField label="Model" required value={values.model} onChangeText={set('model')} autoCapitalize="words" error={errors.model} />
          </FieldRow>
          <FieldRow>
            <TextField label="Year" value={values.year} onChangeText={set('year')} keyboardType="number-pad" inputMode="numeric" maxLength={4} error={errors.year} />
            <TextField label="Odometer" value={values.odometer} onChangeText={set('odometer')} keyboardType="number-pad" inputMode="numeric" suffix={unit} error={errors.odometer} />
          </FieldRow>
        </Panel>
      </Section>
      <Section title="More details">
        <Panel>
          <TextField
            label="VIN"
            plate
            value={values.vin}
            onChangeText={set('vin')}
            autoCapitalize="characters"
            autoCorrect={false}
            autoComplete="off"
            maxLength={17}
            error={errors.vin}
            hint={values.vin.trim() ? `${values.vin.trim().length} of 17 characters` : '17 characters, on the logbook or windscreen'}
          />
          <TextField label="Body type" value={values.body_type} onChangeText={set('body_type')} placeholder="Hatchback, van, estate" />
          <TextField label="Notes" value={values.notes} onChangeText={set('notes')} multiline />
        </Panel>
      </Section>
    </>
  );
}
