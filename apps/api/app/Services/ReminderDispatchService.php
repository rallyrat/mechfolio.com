<?php

namespace App\Services;

use App\Enums\ReminderDeliveryStatus as Status;
use App\Enums\ServiceEmailPreference;
use App\Mail\ServiceReminderMail;
use App\Models\Client;
use App\Models\GarageSettings;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\Vehicle;
use Carbon\Carbon;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use InvalidArgumentException;

/**
 * Keeps one correct reminder per scheduled service, and sends it once.
 *
 * `syncVehicle` decides who should be reminded and corrects the rows; call it after anything that
 * affects that: a new service date, a new owner, a changed address, an opt-out, an archive.
 */
final class ReminderDispatchService
{
    /** Hours to wait after the first, second and third failure. After the fourth, a person has to look. */
    private const RETRY_HOURS = [1, 6, 24];

    /** Not sent and not closed: these can still change. */
    private const OPEN = [Status::Pending, Status::Claimed, Status::Failed, Status::NeedsAttention];

    public function __construct(
        private readonly ServiceScheduleService $scheduleService,
        private readonly StaffEmails $staffEmails,
    ) {}

    public static function sendingEnabled(): bool
    {
        return (bool) Config::get('mechfolio.reminders_send_enabled', false);
    }

    /** One scheduled run. While sending is off, reminders simply wait. */
    public function run(): int
    {
        $this->setAsidePastDue();
        if (! self::sendingEnabled()) {
            ReminderDelivery::query()
                ->where('status', Status::Claimed)
                ->update(['status' => Status::Pending, 'claimed_at' => null]);

            return 0;
        }

        // Correct the rows first, so that what is sent goes to the current owner and address.
        $this->dueNow()->orWhere('status', Status::Claimed)->distinct()->pluck('vehicle_id')
            ->each(fn (int $id) => $this->syncVehicle($id));
        $this->claimDueBatch();

        // Includes rows left behind by a run that was cut off.
        $sent = 0;
        $givenUp = collect();
        foreach (ReminderDelivery::query()->where('status', Status::Claimed)->orderBy('id')->pluck('id') as $id) {
            $delivery = $this->process($id);
            $sent += $delivery?->status === Status::Accepted ? 1 : 0;
            if ($delivery?->status === Status::Failed && $delivery->next_attempt_at === null) {
                $givenUp->push($delivery);
            }
        }
        $this->staffEmails->remindersNotSent($givenUp);

        return $sent;
    }

    public function claimDueBatch(int $limit = 50): int
    {
        $claimed = 0;
        foreach ($this->dueNow()->orderBy('id')->limit($limit)->pluck('id') as $id) {
            $claimed += $this->dueNow()->whereKey($id)->update(['status' => Status::Claimed, 'claimed_at' => now()]);
        }

        return $claimed;
    }

    /** Send again because someone asked. Unlike the scheduled run, this may be after the service date. */
    public function sendNow(ReminderDelivery $delivery): ReminderDelivery
    {
        if (! self::sendingEnabled()) {
            throw new InvalidArgumentException('Reminder emails are switched off.');
        }

        $this->syncVehicle($delivery->vehicle_id);
        $claimed = ReminderDelivery::query()
            ->whereKey($delivery->id)
            ->whereIn('status', [Status::Pending, Status::Failed, Status::NeedsAttention])
            ->update(['status' => Status::Claimed, 'claimed_at' => now()]);
        $delivery->refresh();
        if ($claimed === 0) {
            throw new InvalidArgumentException(match ($delivery->status) {
                Status::Accepted => 'This reminder has already been sent.',
                Status::Claimed => 'This reminder is being sent now.',
                default => 'This reminder no longer applies.',
            });
        }

        return $this->process($delivery->id, manual: true) ?? $delivery->refresh();
    }

    /** Someone has dealt with it another way, such as by phone. */
    public function dismiss(ReminderDelivery $delivery): ReminderDelivery
    {
        $done = ReminderDelivery::query()
            ->whereKey($delivery->id)
            ->whereIn('status', [Status::Failed, Status::NeedsAttention])
            ->update([
                'status' => Status::Cancelled,
                'failure_reason' => 'Dismissed.',
                'next_attempt_at' => null,
                'dismissed_at' => now(),
            ]);
        if ($done === 0) {
            throw new InvalidArgumentException('Only reminders that weren’t sent can be dismissed.');
        }

        return $delivery->refresh();
    }

    /** Cancel what no longer applies to this vehicle and queue what is missing. Safe to repeat. */
    public function syncVehicle(int $vehicleId): void
    {
        DB::transaction(function () use ($vehicleId) {
            $vehicle = Vehicle::query()->lockForUpdate()->find($vehicleId);
            $schedule = ServiceSchedule::query()->where('vehicle_id', $vehicleId)->first();
            if ($vehicle === null || $schedule === null) {
                return;
            }

            $client = $vehicle->client;
            $kept = ReminderDelivery::query()
                ->where('vehicle_id', $vehicleId)
                ->whereIn('status', self::OPEN)
                ->orderBy('id')
                ->lockForUpdate()
                ->get()
                ->filter(function (ReminderDelivery $d) use ($vehicle, $schedule) {
                    $reason = $this->reasonToCancel($d, $schedule, $vehicle);
                    if ($reason !== null) {
                        $this->cancel($d, $reason);
                    }

                    return $reason === null;
                });

            if ($this->reasonNotToEmail($vehicle) !== null
                || $schedule->next_due_on === null
                || $schedule->next_due_on->toDateString() < $this->scheduleService->today()) {
                return;
            }

            $this->ensureQueued($schedule, $client, $kept);
        });
    }

    public function syncClient(Client $client): void
    {
        $client->vehicles()->orderBy('id')->pluck('id')->each(fn (int $id) => $this->syncVehicle($id));
    }

    /** Move waiting reminders after the notice period changes. Sent ones are left alone. */
    public function reschedulePending(int $leadDays): void
    {
        ReminderDelivery::query()->where('status', Status::Pending)->eachById(function (ReminderDelivery $d) use ($leadDays) {
            $d->update(['scheduled_send_on' => $this->sendOn($d->due_on, $leadDays)]);
        });
    }

    /** @param  Collection<int, ReminderDelivery>  $kept */
    private function ensureQueued(ServiceSchedule $schedule, Client $client, $kept): void
    {
        $forThisService = ReminderDelivery::query()
            ->where('service_schedule_id', $schedule->id)
            ->where('schedule_revision', $schedule->revision);

        // Reminded, or dealt with by phone: one is enough, even if the address changes afterwards.
        $settled = (clone $forThisService)
            ->where('client_id', $client->id)
            ->where(fn (Builder $q) => $q->where('status', Status::Accepted)->orWhereNotNull('dismissed_at'))
            ->exists();
        if ($settled) {
            $kept->each(fn (ReminderDelivery $d) => $this->cancel($d, 'Already reminded.'));

            return;
        }

        // There is one row per address and service, so an earlier row for this address is used again.
        $sameAddress = (clone $forThisService)
            ->whereDate('due_on', $schedule->next_due_on)
            ->where('recipient_email', $client->email)
            ->first();
        $row = $sameAddress ?? $kept->first() ?? new ReminderDelivery([
            'service_schedule_id' => $schedule->id,
            'schedule_revision' => $schedule->revision,
            'vehicle_id' => $schedule->vehicle_id,
            'due_on' => $schedule->next_due_on,
        ]);
        $kept->reject(fn (ReminderDelivery $d) => $d->is($row))
            ->each(fn (ReminderDelivery $d) => $this->cancel($d, 'Replaced by another reminder.'));

        $unchanged = $row->exists && $row->status !== Status::Cancelled && $row->recipient_email === $client->email;
        if ($unchanged) {
            return;
        }

        $row->fill([
            'client_id' => $client->id,
            'recipient_email' => $client->email,
            'scheduled_send_on' => $this->sendOn($schedule->next_due_on, (int) GarageSettings::current()->reminder_lead_days),
            'status' => Status::Pending,
            'attempts' => 0,
            'next_attempt_at' => null,
            'claimed_at' => null,
            'dismissed_at' => null,
            'failure_reason' => null,
        ])->save();
    }

    /**
     * Send one claimed reminder. The row stays locked while it is sent, so a second run skips it. If this
     * run is cut off the lock is released, the row is still claimed, and the next run picks it up.
     */
    private function process(int $id, bool $manual = false): ?ReminderDelivery
    {
        $settings = GarageSettings::current();
        $delivery = DB::transaction(function () use ($id, $manual, $settings) {
            $delivery = ReminderDelivery::query()->whereKey($id)->lock('for update skip locked')->first();
            if ($delivery === null || $delivery->status !== Status::Claimed) {
                return null;
            }

            $delivery->load(['client', 'vehicle', 'serviceSchedule']);
            $reason = $this->reasonToCancel($delivery, $delivery->serviceSchedule, $delivery->vehicle);
            if ($reason !== null) {
                return $this->cancel($delivery, $reason);
            }
            if (! $manual && $delivery->due_on->toDateString() < $this->scheduleService->today()) {
                $delivery->update(['status' => Status::NeedsAttention, 'failure_reason' => 'Service date passed.']);

                return $delivery;
            }
            $this->useCurrentAddress($delivery);

            try {
                Mail::to($delivery->client->email)->send(new ServiceReminderMail($delivery, $settings));
                $delivery->update([
                    'status' => Status::Accepted,
                    'sent_at' => now(),
                    'attempts' => $delivery->attempts + 1,
                    'next_attempt_at' => null,
                    'failure_reason' => null,
                ]);
            } catch (\Throwable $e) {
                $wait = $manual ? null : (self::RETRY_HOURS[$delivery->attempts] ?? null);
                $delivery->update([
                    'status' => Status::Failed,
                    'attempts' => $delivery->attempts + 1,
                    'next_attempt_at' => $wait === null ? null : now()->addHours($wait),
                    'failure_reason' => Str::limit($e->getMessage(), 500),
                ]);
            }

            return $delivery;
        });

        if ($delivery?->status === Status::Accepted) {
            $this->sendCopy($delivery, $settings);
        }

        return $delivery;
    }

    /** Normally corrected already, except for a reminder past its date that someone sends by hand. */
    private function useCurrentAddress(ReminderDelivery $delivery): void
    {
        $address = $delivery->client->email;
        $taken = ReminderDelivery::query()
            ->whereKeyNot($delivery->id)
            ->where('service_schedule_id', $delivery->service_schedule_id)
            ->where('schedule_revision', $delivery->schedule_revision)
            ->whereDate('due_on', $delivery->due_on)
            ->where('recipient_email', $address)
            ->exists();
        if (! $taken) {
            $delivery->update(['recipient_email' => $address]);
        }
    }

    /** The garage's own copy, sent separately so that a bad address there cannot stop the client's email. */
    private function sendCopy(ReminderDelivery $delivery, GarageSettings $settings): void
    {
        if (! $settings->reminder_copy_enabled || blank($settings->reminder_copy_email)) {
            return;
        }
        try {
            Mail::to($settings->reminder_copy_email)->send(new ServiceReminderMail($delivery, $settings, isCopy: true));
        } catch (\Throwable $e) {
            report($e);
        }
    }

    /** An email about a date that has gone by would only confuse. These are listed for a phone call instead. */
    private function setAsidePastDue(): void
    {
        ReminderDelivery::query()
            ->where(fn (Builder $q) => $q
                ->where('status', Status::Pending)
                ->orWhere(fn (Builder $q) => $q->where('status', Status::Failed)->whereNotNull('next_attempt_at')))
            ->whereDate('due_on', '<', $this->scheduleService->today())
            ->update(['status' => Status::NeedsAttention, 'failure_reason' => 'Service date passed.', 'next_attempt_at' => null]);
    }

    /** @return Builder<ReminderDelivery> */
    private function dueNow(): Builder
    {
        return ReminderDelivery::query()->where(fn (Builder $q) => $q
            ->where(fn (Builder $q) => $q
                ->where('status', Status::Pending)
                ->whereDate('scheduled_send_on', '<=', $this->scheduleService->today()))
            ->orWhere(fn (Builder $q) => $q
                ->where('status', Status::Failed)
                ->where('next_attempt_at', '<=', now())));
    }

    private function reasonToCancel(ReminderDelivery $delivery, ServiceSchedule $schedule, Vehicle $vehicle): ?string
    {
        return match (true) {
            (int) $schedule->revision !== (int) $delivery->schedule_revision => 'Schedule revision changed.',
            (int) $vehicle->client_id !== (int) $delivery->client_id => 'Vehicle changed owner.',
            default => $this->reasonNotToEmail($vehicle),
        };
    }

    private function reasonNotToEmail(Vehicle $vehicle): ?string
    {
        $client = $vehicle->client;

        return match (true) {
            $client->archived_at !== null, $vehicle->archived_at !== null => 'Client or vehicle archived.',
            $client->service_email_preference === ServiceEmailPreference::Disabled => 'Client opted out of service emails.',
            blank($client->email) => 'Client has no email.',
            default => null,
        };
    }

    private function cancel(ReminderDelivery $delivery, string $reason): ReminderDelivery
    {
        $delivery->update(['status' => Status::Cancelled, 'failure_reason' => $reason, 'next_attempt_at' => null]);

        return $delivery;
    }

    private function sendOn(\DateTimeInterface $dueOn, int $leadDays): string
    {
        return $this->scheduleService->scheduledSendOn(Carbon::parse($dueOn), $leadDays)->toDateString();
    }
}
