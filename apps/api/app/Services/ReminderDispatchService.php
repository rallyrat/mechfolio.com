<?php

namespace App\Services;

use App\Enums\ReminderDeliveryStatus;
use App\Enums\ServiceEmailPreference;
use App\Mail\ServiceReminderMail;
use App\Models\ReminderDelivery;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;

final class ReminderDispatchService
{
    public function claimDueBatch(int $limit = 50): int
    {
        $today = now()->toDateString();
        $ids = ReminderDelivery::query()
            ->where('status', ReminderDeliveryStatus::Pending)
            ->whereDate('scheduled_send_on', '<=', $today)
            ->orderBy('id')
            ->limit($limit)
            ->pluck('id');

        $claimed = 0;
        foreach ($ids as $id) {
            $updated = ReminderDelivery::query()
                ->whereKey($id)
                ->where('status', ReminderDeliveryStatus::Pending)
                ->update([
                    'status' => ReminderDeliveryStatus::Claimed,
                    'claimed_at' => now(),
                ]);
            if ($updated === 1) {
                $claimed++;
            }
        }

        return $claimed;
    }

    public function processClaimed(ReminderDelivery $delivery): ReminderDelivery
    {
        return DB::transaction(function () use ($delivery) {
            $delivery->refresh();
            if ($delivery->status !== ReminderDeliveryStatus::Claimed) {
                return $delivery;
            }

            $delivery->load(['client', 'vehicle', 'serviceSchedule']);
            $client = $delivery->client;
            $vehicle = $delivery->vehicle;
            $schedule = $delivery->serviceSchedule;

            if ($client->archived_at !== null || $vehicle->archived_at !== null) {
                $delivery->update([
                    'status' => ReminderDeliveryStatus::Cancelled,
                    'failure_reason' => 'Client or vehicle archived.',
                ]);

                return $delivery->fresh();
            }

            if ($client->service_email_preference === ServiceEmailPreference::Disabled) {
                $delivery->update([
                    'status' => ReminderDeliveryStatus::Cancelled,
                    'failure_reason' => 'Client opted out of service emails.',
                ]);

                return $delivery->fresh();
            }

            if ((int) $schedule->revision !== (int) $delivery->schedule_revision) {
                $delivery->update([
                    'status' => ReminderDeliveryStatus::Cancelled,
                    'failure_reason' => 'Schedule revision changed.',
                ]);

                return $delivery->fresh();
            }

            if (! Config::get('mechfolio.reminders_send_enabled', false)) {
                $delivery->update([
                    'status' => ReminderDeliveryStatus::NeedsAttention,
                    'failure_reason' => 'Automatic sending disabled.',
                ]);

                return $delivery->fresh();
            }

            try {
                Mail::to($delivery->recipient_email)->send(new ServiceReminderMail($delivery));
                $delivery->update([
                    'status' => ReminderDeliveryStatus::Accepted,
                    'sent_at' => now(),
                    'failure_reason' => null,
                ]);
            } catch (\Throwable $e) {
                $delivery->update([
                    'status' => ReminderDeliveryStatus::Failed,
                    'failure_reason' => $e->getMessage(),
                ]);
            }

            return $delivery->fresh();
        });
    }

    public function enqueueForSchedule(\App\Models\ServiceSchedule $schedule, \App\Models\Client $client, string $recipientEmail): ReminderDelivery
    {
        $settings = \App\Models\GarageSettings::current();
        $dueOn = \Carbon\Carbon::parse($schedule->next_due_on);
        $scheduledSend = app(ServiceScheduleService::class)->scheduledSendOn($dueOn, (int) $settings->reminder_lead_days);

        return ReminderDelivery::query()->firstOrCreate(
            [
                'service_schedule_id' => $schedule->id,
                'schedule_revision' => $schedule->revision,
                'due_on' => $schedule->next_due_on,
                'recipient_email' => $recipientEmail,
            ],
            [
                'vehicle_id' => $schedule->vehicle_id,
                'client_id' => $client->id,
                'scheduled_send_on' => $scheduledSend->toDateString(),
                'status' => ReminderDeliveryStatus::Pending,
            ]
        );
    }
}
