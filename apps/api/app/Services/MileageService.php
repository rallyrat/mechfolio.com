<?php

namespace App\Services;

use App\Enums\JobStatus;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Config;
use InvalidArgumentException;

final class MileageService
{
    /** The newest completed job that has a mileage. Same-day jobs count in the order they were completed. */
    public function latestReading(int $vehicleId, ?int $exceptJobId = null, ?CarbonInterface $after = null): ?WorkJob
    {
        return WorkJob::query()
            ->where('vehicle_id', $vehicleId)
            ->where('status', JobStatus::Completed)
            ->whereNotNull('mileage')
            ->when($exceptJobId !== null, fn ($q) => $q->where('id', '!=', $exceptJobId))
            ->when($after !== null, fn ($q) => $q->whereDate('performed_on', '>', $after->toDateString()))
            ->orderByDesc('performed_on')
            ->orderByDesc('completed_at')
            ->orderByDesc('id')
            ->first();
    }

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
            if ($latestJobMileage !== null || $jobMileage <= (int) $vehicle->odometer_value) {
                return [
                    'value' => (int) $vehicle->odometer_value,
                    'unit' => $vehicle->odometer_unit,
                    'reason' => null,
                ];
            }
        }

        // Older than the vehicle's own record: history being typed in, not a new reading.
        if ($jobMileage < (int) $vehicle->odometer_value && $this->isBeforeVehicleWasAdded($vehicle, $performedOn)) {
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
            $this->setOdometer($vehicle, $mileage, $unit);
        }
    }

    /** Every change raises the version, so a vehicle form opened earlier cannot put the old reading back. */
    public function setOdometer(Vehicle $vehicle, int $mileage, string $unit): void
    {
        $vehicle->odometer_value = $mileage;
        $vehicle->odometer_unit = $unit;
        if ($vehicle->isDirty(['odometer_value', 'odometer_unit'])) {
            $vehicle->version = (int) $vehicle->version + 1;
        }
    }

    private function isBeforeVehicleWasAdded(Vehicle $vehicle, CarbonInterface $performedOn): bool
    {
        $added = $vehicle->created_at?->copy()->timezone((string) Config::get('mechfolio.garage_timezone', 'Europe/Malta'));

        return $added !== null && $performedOn->toDateString() < $added->toDateString();
    }
}
