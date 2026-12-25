<?php

namespace App\Console\Commands;

use App\Models\ServiceSchedule;
use App\Services\ReminderDispatchService;
use Illuminate\Console\Command;

class SyncRemindersCommand extends Command
{
    protected $signature = 'mechfolio:sync-reminders';

    protected $description = 'Check every waiting reminder against the current owner, address and service date. Sends nothing';

    public function handle(ReminderDispatchService $service): int
    {
        ServiceSchedule::query()->eachById(fn (ServiceSchedule $s) => $service->syncVehicle($s->vehicle_id));

        return self::SUCCESS;
    }
}
