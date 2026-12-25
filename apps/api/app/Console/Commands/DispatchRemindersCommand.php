<?php

namespace App\Console\Commands;

use App\Services\ReminderDispatchService;
use Illuminate\Console\Command;

class DispatchRemindersCommand extends Command
{
    protected $signature = 'mechfolio:dispatch-reminders';

    protected $description = 'Send the service reminders that are due';

    public function handle(ReminderDispatchService $service): int
    {
        $sent = $service->run();
        $this->info(ReminderDispatchService::sendingEnabled() ? "Sent {$sent} reminder(s)." : 'Reminder emails are switched off.');

        return self::SUCCESS;
    }
}
