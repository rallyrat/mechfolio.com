import React from 'react';

import type { OdometerUnit, Vehicle } from '@/src/api/types';
import { FieldRow } from '@/src/components/ui/FieldRow';
import { Panel, Section } from '@/src/components/ui/List';
import { TextField } from '@/src/components/ui/TextField';
import { NOT_WHOLE, nullable, optional, type useForm, wholeNumber } from '@/src/hooks/useForm';
import { formatDistance } from '@/src/utils/format';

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

/** Spaces and hyphens only make a VIN easier to read. */
const plainVin = (s: string) => s.replace(/[\s-]+/g, '').toUpperCase();

function checkVin(typed: string): string | undefined {
  const vin = plainVin(typed);
  if (!vin) return undefined;
  if (/[IOQ]/.test(vin)) return 'A VIN never has the letters I, O or Q. Check for a 1 or a 0.';
  if (/[^A-Z0-9]/.test(vin)) return 'A VIN has only letters and digits.';
  return vin.length === 17 ? undefined : `A VIN has 17 characters. This one has ${vin.length}.`;
}

/** `saved`: when editing. A VIN from before this check must not stand in the way of other changes. */
export function checkVehicle(v: VehicleValues, saved?: Vehicle): Partial<Record<keyof VehicleValues, string>> {
  const year = wholeNumber(v.year);
  const odometer = wholeNumber(v.odometer);
  return {
    plate: v.plate.trim() ? undefined : 'Enter the registration plate.',
    make: v.make.trim() ? undefined : 'Enter the make, like Toyota.',
    model: v.model.trim() ? undefined : 'Enter the model, like Yaris.',
    year: year === undefined || (year >= 1900 && year <= 2100) ? undefined : 'Enter a four-digit year.',
    odometer: Number.isNaN(odometer) ? NOT_WHOLE : undefined,
    vin: saved && plainVin(v.vin) === plainVin(saved.vin ?? '') ? undefined : checkVin(v.vin),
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

/** Only what was changed. An emptied odometer is left out, so the vehicle keeps its reading. */
export function updatePayload(v: VehicleValues, vehicle: Vehicle) {
  const before = vehicleValues(vehicle);
  const changed = (key: keyof VehicleValues) => v[key] !== before[key];
  const odometer = wholeNumber(v.odometer);
  return {
    ...(changed('plate') && { plate: v.plate.trim() }),
    ...(changed('make') && { make: v.make.trim() }),
    ...(changed('model') && { model: v.model.trim() }),
    ...(changed('body_type') && { body_type: nullable(v.body_type) }),
    ...(changed('year') && { year: wholeNumber(v.year) ?? null }),
    ...(changed('vin') && { vin: nullable(v.vin)?.toUpperCase() ?? null }),
    ...(changed('odometer') && odometer !== undefined && { odometer_value: odometer }),
    ...(changed('notes') && { notes: nullable(v.notes) }),
  };
}

type Form = Pick<ReturnType<typeof useForm<VehicleValues>>, 'values' | 'set' | 'errors'>;

export function VehicleFields({
  form: { values, set, errors },
  unit,
  reading,
}: {
  form: Form;
  unit: OdometerUnit;
  /** The saved odometer, when editing. */
  reading?: number;
}) {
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
            <TextField
              label="Odometer"
              value={values.odometer}
              onChangeText={set('odometer')}
              keyboardType="number-pad"
              inputMode="numeric"
              suffix={unit}
              error={errors.odometer}
              hint={reading && !values.odometer.trim() ? `Left empty, it stays ${formatDistance(reading, unit)}.` : undefined}
            />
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
            maxLength={32}
            error={errors.vin}
            hint={plainVin(values.vin) ? `${plainVin(values.vin).length} of 17 characters` : '17 characters, on the logbook or windscreen'}
          />
          <TextField label="Body type" value={values.body_type} onChangeText={set('body_type')} error={errors.body_type} placeholder="Hatchback, van, estate" />
          <TextField label="Notes" value={values.notes} onChangeText={set('notes')} multiline error={errors.notes} />
        </Panel>
      </Section>
    </>
  );
}
