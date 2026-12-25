<?php

namespace App\Services;

use App\Enums\ChecklistItemStatus;
use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Models\ChecklistTemplate;
use App\Models\GarageSettings;
use App\Models\JobChecklistItem;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

final class WorkJobWorkflowService
{
    public function __construct(
        private readonly MileageService $mileageService,
        private readonly ServiceScheduleService $scheduleService,
        private readonly ReminderDispatchService $reminderDispatchService,
        private readonly AuditService $auditService,
    ) {}

    /**
     * Copy the tasks of the checklist in use to the job, after any tasks it already has.
     * Template tasks that are already on the job are not added twice.
     */
    public function seedChecklistFromTemplate(WorkJob $job): void
    {
        $template = ChecklistTemplate::inUse();
        if ($template === null) {
            return;
        }

        $present = $job->checklistItems()->where('is_custom', false)->pluck('label')->all();
        $offset = (int) $job->checklistItems()->max('position');

        foreach ($template->items as $index => $item) {
            if (in_array($item->label, $present, true)) {
                continue;
            }
            JobChecklistItem::query()->create([
                'work_job_id' => $job->id,
                'label' => $item->label,
                'status' => ChecklistItemStatus::Pending,
                'position' => $offset + ($item->position ?: $index),
                'is_custom' => false,
            ]);
        }
    }

    /**
     * Only service jobs carry the template's tasks and schedule the next service.
     * Leaving "service" removes the template tasks nobody has touched; work already recorded stays.
     */
    public function applyTypeChange(WorkJob $job, ?bool $resetsSchedule = null): void
    {
        $isService = $job->type === JobType::Service;
        $job->resets_service_schedule = $resetsSchedule ?? $isService;

        if ($isService) {
            $this->seedChecklistFromTemplate($job);

            return;
        }

        $job->checklistItems()
            ->where('is_custom', false)
            ->where('status', ChecklistItemStatus::Pending)
            ->where(fn ($q) => $q->whereNull('notes')->orWhere('notes', ''))
            ->delete();
    }

    /**
     * @param  array{acknowledge_unresolved?: bool, acknowledge_reason?: string|null, resets_service_schedule?: bool|null}  $options
     */
    public function complete(WorkJob $job, User $actor, array $options = []): WorkJob
    {
        return DB::transaction(function () use ($job, $actor, $options) {
            // Lock before checking, so that two people completing the same job cannot both succeed.
            $vehicle = $job->vehicle()->lockForUpdate()->firstOrFail();
            WorkJob::query()->whereKey($job->id)->lockForUpdate()->firstOrFail();
            $job->refresh();
            $pending = $this->assertCanComplete($job, $options);

            $latestJob = WorkJob::query()
                ->where('vehicle_id', $vehicle->id)
                ->where('status', JobStatus::Completed)
                ->where('id', '!=', $job->id)
                ->orderByDesc('performed_on')
                ->first();

            $newer = $this->mileageService->latestReading($vehicle->id, $job->id, $job->performed_on);
            $mileage = $this->mileageService->resolveForJob(
                $vehicle,
                $job->mileage,
                $job->mileage_unit,
                $job->performed_on,
                $latestJob?->performed_on,
                $newer?->mileage,
                $options['mileage_correction_reason'] ?? null,
                $newer?->mileage_unit,
            );

            $odometerBefore = $vehicle->only(['odometer_value', 'odometer_unit']);
            $this->mileageService->setOdometer($vehicle, $mileage['value'], $mileage['unit']);
            $vehicle->save();

            if (array_key_exists('resets_service_schedule', $options) && $options['resets_service_schedule'] !== null) {
                $job->resets_service_schedule = (bool) $options['resets_service_schedule'];
            }

            $job->status = JobStatus::Completed;
            $job->completed_at = now();
            $job->save();

            if ($mileage['reason'] !== null) {
                $this->auditService->record(
                    $actor,
                    'work_job.mileage_corrected',
                    $job,
                    $mileage['reason'],
                    $odometerBefore,
                    $vehicle->only(['odometer_value', 'odometer_unit']),
                );
            }

            if ($pending > 0) {
                $this->auditService->record(
                    $actor,
                    'work_job.checklist_acknowledged',
                    $job,
                    (string) $options['acknowledge_reason'],
                );
            }

            if ($job->type === JobType::Service && $job->resets_service_schedule) {
                $this->refreshSchedule($vehicle);
            }

            $this->auditService->record($actor, 'work_job.completed', $job);

            return $job->fresh(['checklistItems', 'parts', 'vehicle', 'client', 'vehicle.serviceSchedule']);
        });
    }

    /** Returns how many checklist items were acknowledged as unresolved. */
    private function assertCanComplete(WorkJob $job, array $options): int
    {
        if ($job->status === JobStatus::Completed) {
            throw new InvalidArgumentException('Job is already completed.');
        }
        if ($job->status === JobStatus::Cancelled) {
            throw new InvalidArgumentException('Cancelled jobs cannot be completed.');
        }
        $this->assertNotInFuture($job->performed_on, 'Change the date before completing it.');

        $pending = $job->checklistItems()
            ->where('status', ChecklistItemStatus::Pending)
            ->count();

        if ($pending > 0) {
            if (! ($options['acknowledge_unresolved'] ?? false)) {
                throw new InvalidArgumentException(
                    "{$pending} checklist item(s) are still pending. Resolve them or acknowledge with a reason."
                );
            }
            if (trim((string) ($options['acknowledge_reason'] ?? '')) === '') {
                throw new InvalidArgumentException('Provide a reason when acknowledging unresolved checklist items.');
            }
        }

        return $pending;
    }

    public function developerAmend(WorkJob $job, User $actor, array $changes, string $reason): WorkJob
    {
        if (! $actor->isDeveloper()) {
            throw new InvalidArgumentException('Only developers can amend completed jobs.');
        }

        if (isset($changes['performed_on'])) {
            $this->assertNotInFuture(Carbon::parse($changes['performed_on']), 'Enter the date the work was done.');
        }

        return DB::transaction(function () use ($job, $actor, $changes, $reason) {
            $vehicle = $job->vehicle()->lockForUpdate()->firstOrFail();
            $job->refresh();
            $before = $job->only(['mileage', 'performed_on', 'notes', 'version']);
            // Did the vehicle's current reading come from this job? Only then does it follow the correction down.
            $setOdometer = $this->compareToVehicle($job, $vehicle) === 0
                && $this->mileageService->latestReading($vehicle->id)?->is($job);

            if (isset($changes['mileage'])) {
                $job->mileage = (int) $changes['mileage'];
            }
            if (isset($changes['performed_on'])) {
                $job->performed_on = $changes['performed_on'];
            }
            if (array_key_exists('notes', $changes)) {
                $job->notes = $changes['notes'];
            }
            $mileageChanged = $job->isDirty('mileage');
            $dateChanged = $job->isDirty('performed_on');

            if (($mileageChanged || $dateChanged) && $job->mileage !== null) {
                $newer = $this->mileageService->latestReading($vehicle->id, $job->id, $job->performed_on);
                $unit = $job->mileage_unit ?? $vehicle->odometer_unit;
                $newerUnit = $newer?->mileage_unit ?? $vehicle->odometer_unit;
                if ($newer !== null && $this->mileageService->compare($job->mileage, $unit, $newer->mileage, $newerUnit) > 0) {
                    throw new InvalidArgumentException('Backdated job cannot record higher mileage than a newer job.');
                }
            }

            $job->version = (int) $job->version + 1;
            $job->save();

            if ($mileageChanged || $dateChanged) {
                $latest = $this->mileageService->latestReading($vehicle->id);
                $raises = $latest !== null && $latest->is($job) && $this->compareToVehicle($job, $vehicle) > 0;
                if ($latest !== null && ($setOdometer || $raises)) {
                    $this->mileageService->setOdometer($vehicle, $latest->mileage, $latest->mileage_unit ?? $vehicle->odometer_unit);
                    $vehicle->save();
                }
            }
            if ($dateChanged && $job->type === JobType::Service && $job->resets_service_schedule) {
                $this->refreshSchedule($vehicle);
            }

            $this->auditService->record($actor, 'work_job.amended', $job, $reason, $before, $job->only(['mileage', 'performed_on', 'notes', 'version']));

            return $job->fresh();
        });
    }

    /** The job's reading against the vehicle's, or null when the job has none. */
    private function compareToVehicle(WorkJob $job, Vehicle $vehicle): ?int
    {
        return $job->mileage === null ? null : $this->mileageService->compare(
            $job->mileage,
            $job->mileage_unit ?? $vehicle->odometer_unit,
            (int) $vehicle->odometer_value,
            $vehicle->odometer_unit,
        );
    }

    /** Recalculate the next service, then replace the reminder for the old date with one for the new date. */
    private function refreshSchedule(Vehicle $vehicle): void
    {
        $this->scheduleService->syncFromServiceHistory($vehicle->id, GarageSettings::current());
        $this->reminderDispatchService->syncVehicle($vehicle->id);
    }

    private function assertNotInFuture(CarbonInterface $performedOn, string $advice): void
    {
        if ($performedOn->toDateString() > $this->scheduleService->today()) {
            throw new InvalidArgumentException("The job’s date, {$performedOn->format('d/m/Y')}, is in the future. {$advice}");
        }
    }
}
