<?php

namespace App\Services;

use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Models\GarageSettings;
use App\Models\ServiceSchedule;
use App\Models\WorkJob;
use Carbon\Carbon;
use Illuminate\Support\Facades\Config;

final class ServiceScheduleService
{
    public function timezone(): string
    {
        return (string) Config::get('mechfolio.garage_timezone', 'Europe/Malta');
    }

    public function addCalendarMonths(Carbon $from, int $months): Carbon
    {
        $day = $from->day;
        $result = $from->copy()->timezone($this->timezone())->addMonthsNoOverflow($months);
        if ($result->day < $day) {
            return $result;
        }

        return $result;
    }

    public function today(): string
    {
        return now($this->timezone())->toDateString();
    }

    /**
     * Set the next service from the latest completed service, whatever order the jobs were entered in.
     * Returns the schedule when it changed, otherwise null.
     */
    public function syncFromServiceHistory(int $vehicleId, GarageSettings $settings): ?ServiceSchedule
    {
        $latest = WorkJob::query()
            ->where('vehicle_id', $vehicleId)
            ->where('status', JobStatus::Completed)
            ->where('type', JobType::Service)
            ->where('resets_service_schedule', true)
            ->orderByDesc('performed_on')
            ->orderByDesc('completed_at')
            ->orderByDesc('id')
            ->first();
        if ($latest === null) {
            return null;
        }

        $schedule = ServiceSchedule::query()->firstOrNew(['vehicle_id' => $vehicleId]);
        $sameService = (int) $schedule->last_service_job_id === (int) $latest->id;
        if ($sameService && $schedule->override_reason !== null) {
            return null;
        }

        // Correcting a service keeps the interval it was scheduled with.
        $months = $sameService && $schedule->interval_months
            ? (int) $schedule->interval_months
            : (int) $settings->default_service_interval_months;
        $performed = Carbon::parse($latest->performed_on, $this->timezone())->startOfDay();
        $nextDue = $this->addCalendarMonths($performed, $months)->toDateString();
        if ($sameService && $schedule->next_due_on?->toDateString() === $nextDue) {
            return null;
        }

        $schedule->interval_months = $months;
        $schedule->next_due_on = $nextDue;
        $schedule->last_service_job_id = $latest->id;
        $schedule->override_reason = null;
        $schedule->revision = (int) ($schedule->revision ?? 0) + 1;
        $schedule->save();

        return $schedule;
    }

    public function scheduledSendOn(Carbon $dueOn, int $leadDays): Carbon
    {
        return $dueOn->copy()->timezone($this->timezone())->subDays($leadDays)->startOfDay();
    }
}
