<?php

namespace App\Services;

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

    public function upsertFromCompletedServiceJob(WorkJob $job, GarageSettings $settings): ServiceSchedule
    {
        $performed = Carbon::parse($job->performed_on, $this->timezone())->startOfDay();
        $nextDue = $this->addCalendarMonths($performed, (int) $settings->default_service_interval_months);

        $schedule = ServiceSchedule::query()->firstOrNew(['vehicle_id' => $job->vehicle_id]);
        $schedule->interval_months = (int) $settings->default_service_interval_months;
        $schedule->next_due_on = $nextDue->toDateString();
        $schedule->last_service_job_id = $job->id;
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
