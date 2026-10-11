<?php

namespace App\Services;

use App\Models\Vehicle;
use Carbon\CarbonInterface;
use InvalidArgumentException;

final class MileageService
{
    /**
     * @return array{value: int, unit: string, reason: string|null}
     */
    public function resolveForJob(
        Vehicle $vehicle,
        ?int $jobMileage,
        ?string $jobMileageUnit,
        CarbonInterface $performedOn,
        ?CarbonInterface $latestJobDate,
        ?int $latestJobMileage,
        ?string $correctionReason = null,
    ): array {
        $unit = $jobMileageUnit ?? $vehicle->odometer_unit;

        if ($jobMileage === null) {
            return [
                'value' => (int) $vehicle->odometer_value,
                'unit' => $vehicle->odometer_unit,
                'reason' => null,
            ];
        }

        if ($latestJobDate !== null && $performedOn->lt($latestJobDate)) {
            if ($latestJobMileage !== null && $jobMileage > $latestJobMileage) {
                throw new InvalidArgumentException('Backdated job cannot record higher mileage than a newer job.');
            }

            // Backdated readings must not overwrite a newer vehicle odometer.
            return [
                'value' => (int) $vehicle->odometer_value,
                'unit' => $vehicle->odometer_unit,
                'reason' => null,
            ];
        }

        if ($jobMileage < (int) $vehicle->odometer_value) {
            $reason = trim((string) $correctionReason);
            if ($reason === '') {
                throw new InvalidArgumentException(
                    'Mileage is lower than the current reading. Provide a correction reason to continue.'
                );
            }

            return [
                'value' => $jobMileage,
                'unit' => $unit,
                'reason' => $reason,
            ];
        }

        return [
            'value' => $jobMileage,
            'unit' => $unit,
            'reason' => null,
        ];
    }

    public function applyToVehicle(Vehicle $vehicle, int $mileage, string $unit, bool $allowDecrease = false): void
    {
        if ($mileage >= (int) $vehicle->odometer_value || $allowDecrease) {
            $vehicle->odometer_value = $mileage;
            $vehicle->odometer_unit = $unit;
        }
    }
}
