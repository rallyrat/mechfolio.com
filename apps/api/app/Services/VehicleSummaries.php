<?php

namespace App\Services;

use App\Enums\JobStatus;
use App\Models\ServiceSchedule;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Carbon\Carbon;
use Illuminate\Support\Collection;

/** Vehicles as they appear in lists: with their open work and next service. */
final class VehicleSummaries
{
    public function __construct(private readonly ServiceScheduleService $schedules) {}

    /**
     * @param  Collection<int, Vehicle>  $vehicles  with `serviceSchedule` loaded
     * @return list<array<string, mixed>>
     */
    public function present(Collection $vehicles): array
    {
        if ($vehicles->isEmpty()) {
            return [];
        }

        $ids = $vehicles->pluck('id')->all();
        $openJobs = WorkJob::query()
            ->whereIn('vehicle_id', $ids)
            ->whereIn('status', [JobStatus::Draft, JobStatus::InProgress])
            ->orderByRaw("case when status = 'in_progress' then 0 else 1 end")
            ->orderByDesc('updated_at')
            ->get()
            ->groupBy('vehicle_id');

        return $vehicles->map(function (Vehicle $vehicle) use ($openJobs) {
            /** @var Collection<int, WorkJob> $jobs */
            $jobs = $openJobs->get($vehicle->id, collect());
            $inProgress = $jobs->first(fn (WorkJob $job) => $job->status === JobStatus::InProgress);
            $payload = $vehicle->toArray();
            $payload['active_job'] = $inProgress ? [
                'id' => $inProgress->id,
                'status' => $inProgress->status->value,
                'type' => $inProgress->type->value,
            ] : null;
            $payload['open_job_count'] = $jobs->count();
            $payload['has_draft_job'] = $jobs->contains(fn (WorkJob $job) => $job->status === JobStatus::Draft);
            $payload['next_service_status'] = $this->nextServiceStatus($vehicle->serviceSchedule);
            $payload['next_service_label'] = $this->nextServiceLabel($vehicle->serviceSchedule, $payload['next_service_status']);

            return $payload;
        })->values()->all();
    }

    private function nextServiceStatus(?ServiceSchedule $schedule): string
    {
        if ($schedule === null || $schedule->next_due_on === null) {
            return 'none';
        }

        $due = $schedule->next_due_on->toDateString();
        $today = $this->schedules->today();

        if ($due < $today) {
            return 'overdue';
        }
        if ($due <= Carbon::parse($today)->addDays(30)->toDateString()) {
            return 'due_soon';
        }

        return 'upcoming';
    }

    private function nextServiceLabel(?ServiceSchedule $schedule, string $status): ?string
    {
        if ($schedule === null || $schedule->next_due_on === null) {
            return null;
        }

        $date = $schedule->next_due_on->format('d/m/Y');

        return match ($status) {
            'overdue' => "Overdue · due {$date}",
            'due_soon' => "Due soon · {$date}",
            'upcoming' => "Next service {$date}",
            default => null,
        };
    }
}
