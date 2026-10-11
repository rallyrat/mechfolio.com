<?php

namespace App\Console\Commands;

use App\Enums\ReminderDeliveryStatus;
use App\Models\ReminderDelivery;
use App\Services\ReminderDispatchService;
use Illuminate\Console\Command;

class DispatchRemindersCommand extends Command
{
    protected $signature = 'mechfolio:dispatch-reminders';

    protected $description = 'Claim and process due service reminder deliveries';

    public function handle(ReminderDispatchService $service): int
    {
        $claimed = $service->claimDueBatch();
        $this->info("Claimed {$claimed} reminder(s).");

        ReminderDelivery::query()
            ->where('status', ReminderDeliveryStatus::Claimed)
            ->orderBy('id')
            ->each(fn (ReminderDelivery $delivery) => $service->processClaimed($delivery));

        return self::SUCCESS;
    }
}
