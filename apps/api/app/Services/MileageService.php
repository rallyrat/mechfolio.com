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
    /** Far above any real reading, and well inside what the database can hold. */
    public const MAX_READING = 9_999_999;

    public const TOO_HIGH = 'Enter a reading up to 9,999,999.';

    private const KM_PER_MILE = 1.609344;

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
     * The vehicle's reading after this job, in the vehicle's own unit.
     *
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
        ?string $latestJobMileageUnit = null,
    ): array {
        $unchanged = [
            'value' => (int) $vehicle->odometer_value,
            'unit' => $vehicle->odometer_unit,
            'reason' => null,
        ];
        if ($jobMileage === null) {
            return $unchanged;
        }

        $unit = $jobMileageUnit ?? $vehicle->odometer_unit;
        $toVehicle = $this->compare($jobMileage, $unit, $unchanged['value'], $unchanged['unit']);

        if ($latestJobDate !== null && $performedOn->lt($latestJobDate)) {
            $latestUnit = $latestJobMileageUnit ?? $vehicle->odometer_unit;
            if ($latestJobMileage !== null && $this->compare($jobMileage, $unit, $latestJobMileage, $latestUnit) > 0) {
                throw new InvalidArgumentException('Backdated job cannot record higher mileage than a newer job.');
            }

            // Backdated readings must not overwrite a newer vehicle odometer.
            if ($latestJobMileage !== null || $toVehicle <= 0) {
                return $unchanged;
            }
        }

        // Older than the vehicle's own record: history being typed in, not a new reading.
        if ($toVehicle < 0 && $this->isBeforeVehicleWasAdded($vehicle, $performedOn)) {
            return $unchanged;
        }

        $reason = null;
        if ($toVehicle < 0) {
            $reason = trim((string) $correctionReason);
            if ($reason === '') {
                throw new InvalidArgumentException(
                    'Mileage is lower than the current reading. Provide a correction reason to continue.'
                );
            }
        }

        return [
            'value' => $toVehicle === 0 ? $unchanged['value'] : $this->convert($jobMileage, $unit, $unchanged['unit']),
            'unit' => $unchanged['unit'],
            'reason' => $reason,
        ];
    }

    /**
     * The vehicle keeps its own unit. Every change raises the version, so a vehicle form opened earlier
     * cannot put the old reading back.
     */
    public function setOdometer(Vehicle $vehicle, int $mileage, string $unit): void
    {
        $vehicle->odometer_value = $this->convert($mileage, $unit, $vehicle->odometer_unit);
        if ($vehicle->isDirty('odometer_value')) {
            $vehicle->version = (int) $vehicle->version + 1;
        }
    }

    /**
     * Compare two readings that may be in different units: below 0, 0 or above 0, like <=>.
     * Readings are whole numbers, so across units anything less than a mile apart counts as the same.
     */
    public function compare(int $a, string $unitA, int $b, string $unitB): int
    {
        if ($unitA === $unitB) {
            return $a <=> $b;
        }
        $difference = $this->toKm($a, $unitA) - $this->toKm($b, $unitB);

        return abs($difference) < self::KM_PER_MILE ? 0 : $difference <=> 0;
    }

    private function convert(int $value, string $from, string $to): int
    {
        return match (true) {
            $from === $to => $value,
            $to === 'km' => (int) round($this->toKm($value, $from)),
            default => (int) round($value / self::KM_PER_MILE),
        };
    }

    private function toKm(int $value, string $unit): float
    {
        return $unit === 'mi' ? $value * self::KM_PER_MILE : $value;
    }

    private function isBeforeVehicleWasAdded(Vehicle $vehicle, CarbonInterface $performedOn): bool
    {
        $added = $vehicle->created_at?->copy()->timezone((string) Config::get('mechfolio.garage_timezone', 'Europe/Malta'));

        return $added !== null && $performedOn->toDateString() < $added->toDateString();
    }
}
