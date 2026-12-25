<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Mail\LibraryEmail;
use App\Mail\LibraryMail;
use App\Mail\Theme;
use App\Models\GarageSettings;
use App\Models\ReminderDelivery;
use App\Models\User;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\Mail;
use Throwable;

/**
 * Tells staff what happened to their account, and managers which reminders need a phone call.
 * Queued, and a failure is only reported: what the email is about has already happened.
 */
final class StaffEmails
{
    public function welcome(User $user): void
    {
        $this->send($user, LibraryEmail::Welcome, ['appUrl' => Theme::site()]);
    }

    public function passwordChanged(User $user): void
    {
        $this->send($user, LibraryEmail::PasswordChanged, [
            'changedAt' => $this->now(),
            'resetUrl' => Theme::site().'/forgot-password',
        ]);
    }

    public function nameChanged(User $user, string $oldName): void
    {
        $this->send($user, LibraryEmail::AccountUpdated, [
            'changedAt' => $this->now(),
            'accountUrl' => Theme::site().'/more/account',
            'changes' => [['label' => 'Name', 'value' => $user->name, 'was' => $oldName]],
        ]);
    }

    public function switchedOff(User $user): void
    {
        $this->send($user, LibraryEmail::AccountOff);
    }

    public function switchedOn(User $user): void
    {
        $this->send($user, LibraryEmail::AccountOn, ['appUrl' => Theme::site()]);
    }

    /** @param  Collection<int, ReminderDelivery>  $deliveries  Those that will not be tried again. */
    public function remindersNotSent(Collection $deliveries): void
    {
        if ($deliveries->isEmpty()) {
            return;
        }

        $rows = $deliveries->map(function (ReminderDelivery $d) {
            $phone = $d->client->phone;

            return [
                'label' => $d->vehicle->plate_display.', '.trim($d->vehicle->make.' '.$d->vehicle->model),
                'value' => filled($phone) ? $phone : $d->client->fullName(),
                'href' => filled($phone) ? 'tel:'.preg_replace('/[^\d+]/', '', $phone) : null,
            ];
        })->values()->all();

        User::query()->where('role', UserRole::Developer)->where('is_active', true)->orderBy('id')->get()
            ->each(fn (User $manager) => $this->send($manager, LibraryEmail::RemindersNotSent, [
                'reminders' => $rows,
                'remindersUrl' => Theme::site().'/reminders',
            ]));
    }

    /** @param  array<string, mixed>  $values */
    private function send(User $user, LibraryEmail $email, array $values = []): void
    {
        try {
            Mail::to($user->email)->queue(new LibraryMail($email, $values + [
                'name' => $user->name,
                'email' => $user->email,
                'garageName' => GarageSettings::current()->garage_name,
            ]));
        } catch (Throwable $e) {
            report($e);
        }
    }

    private function now(): string
    {
        return now((string) config('mechfolio.garage_timezone', 'Europe/Malta'))->format('d/m/Y \a\t H:i');
    }
}
