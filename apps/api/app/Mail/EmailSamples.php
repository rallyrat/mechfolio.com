<?php

namespace App\Mail;

use App\Models\Client;
use App\Models\GarageSettings;
use App\Models\Invitation;
use App\Models\ReminderDelivery;
use App\Models\User;
use App\Models\Vehicle;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Contracts\Mail\Mailable;
use Illuminate\Notifications\Messages\MailMessage;

/**
 * Every email with made-up values, for the preview gallery and the tests. Nothing is saved or sent.
 * Status: "live" is sent by the app, "ready" only has to be connected, "feature" needs something the app doesn't have.
 */
final class EmailSamples
{
    private const SUPPORT = 'support@mechfolio.com';

    private const COMPANY = 'Mechfolio, 12 Example Street, Birkirkara, Malta';

    /** @return list<array{id: string, group: string, name: string, status: string, note: string, mail: Mailable|MailMessage}> */
    public static function all(): array
    {
        $site = Theme::site();
        $token = '4f9c2ab7e1d84c60b35a7f21';
        $garage = self::garage();
        $common = ['name' => 'Martina Vella', 'email' => 'martina@example.com', 'garageName' => $garage->garage_name, 'supportEmail' => self::SUPPORT];
        $stop = ['unsubscribeUrl' => "{$site}/unsubscribe/{$token}", 'companyDetails' => self::COMPANY];
        $billing = ['billingUrl' => "{$site}/billing", 'plan' => 'Mechfolio, monthly', 'price' => '€41.30 a month', 'total' => '€41.30', 'paymentMethod' => 'Visa ending 4242'];

        $library = fn (string $group, string $name, string $status, string $note, LibraryEmail $email, array $values = []) => [
            'id' => $email->value, 'group' => $group, 'name' => $name, 'status' => $status, 'note' => $note,
            'mail' => new LibraryMail($email, $values + $common),
        ];

        $invitation = new Invitation(['name' => $common['name'], 'email' => $common['email']]);
        $invitation->expires_at = now()->addDays(7)->setTime(9, 30);
        $account = (new User)->forceFill(['id' => 1, 'name' => $common['name'], 'email' => $common['email']]);

        return [
            [
                'id' => 'invitation', 'group' => 'Getting started', 'name' => 'Invitation', 'status' => 'live',
                'note' => 'A manager invites someone. This takes the place of a sign-up email.',
                'mail' => new InvitationMail($invitation, $token, "{$site}/accept-invitation?token={$token}", $garage),
            ],
            $library('Getting started', 'Welcome', 'live', 'After someone accepts their invitation and chooses a password.', LibraryEmail::Welcome, ['appUrl' => $site]),
            $library('Getting started', 'Email verification', 'feature', 'Needs a way for people to change their email address. An invitation proves the first one already.', LibraryEmail::VerifyEmail, ['minutes' => 60, 'verifyUrl' => "{$site}/verify-email?token={$token}"]),

            [
                'id' => 'reset-password', 'group' => 'Signing in', 'name' => 'Password reset', 'status' => 'live',
                'note' => 'Someone uses “Forgot password”.',
                'mail' => (new ResetPassword($token))->toMail($account),
            ],
            $library('Signing in', 'One-time code', 'feature', 'Needs sign-in with a second step.', LibraryEmail::LoginCode, ['code' => '482916', 'minutes' => 10]),
            $library('Signing in', 'Password changed', 'live', 'After a reset, or a change on the account page.', LibraryEmail::PasswordChanged, ['changedAt' => '25/12/2026 at 14:32', 'resetUrl' => "{$site}/forgot-password"]),
            $library('Signing in', 'New sign-in', 'feature', 'Needs the app to remember which devices each person has used.', LibraryEmail::NewSignIn, ['device' => 'Chrome on Windows', 'signedInAt' => '25/12/2026 at 14:32', 'ipAddress' => '203.0.113.24', 'resetUrl' => "{$site}/forgot-password"]),

            $library('Account', 'Details changed', 'live', 'Someone’s name is changed on their account page.', LibraryEmail::AccountUpdated, ['changedAt' => '25/12/2026 at 14:32', 'accountUrl' => "{$site}/more/account", 'changes' => [['label' => 'Name', 'value' => 'Martina Vella', 'was' => 'Martina Zahra']]]),
            $library('Account', 'Switched off', 'live', 'A manager deactivates someone in Team.', LibraryEmail::AccountOff),
            $library('Account', 'Switched on again', 'live', 'A manager reactivates someone in Team.', LibraryEmail::AccountOn, ['appUrl' => $site]),

            [
                'id' => 'service-reminder', 'group' => 'Service reminders', 'name' => 'Service due', 'status' => 'live',
                'note' => 'To a client, before the service date. Built in, but reminder emails are switched off for now.',
                'mail' => new ServiceReminderMail(self::reminder(24), $garage),
            ],
            [
                'id' => 'service-reminder-late', 'group' => 'Service reminders', 'name' => 'Service overdue', 'status' => 'live',
                'note' => 'The same email, sent by hand after the date has passed.',
                'mail' => new ServiceReminderMail(self::reminder(-9), $garage),
            ],
            [
                'id' => 'service-reminder-copy', 'group' => 'Service reminders', 'name' => 'Garage’s copy', 'status' => 'live',
                'note' => 'To the garage, if “Send a copy” is on in Garage settings. It has no link to stop reminders.',
                'mail' => new ServiceReminderMail(self::reminder(24), $garage, isCopy: true),
            ],
            $library('Service reminders', 'Reminders not sent', 'live', 'To managers, after the last automatic attempt has failed. Waits for reminder emails to be switched on.', LibraryEmail::RemindersNotSent, ['name' => 'Joseph Borg', 'remindersUrl' => "{$site}/reminders", 'reminders' => [
                ['label' => 'KBD 417, Toyota Yaris', 'value' => '+356 7900 0117', 'href' => 'tel:+35679000117'],
                ['label' => 'LMR 082, Ford Transit', 'value' => '+356 7900 0182', 'href' => 'tel:+35679000182'],
            ]]),

            $library('Billing', 'Subscription confirmed', 'feature', 'Needs subscriptions and payments.', LibraryEmail::SubscriptionStarted, ['nextPaymentOn' => '25/01/2027'] + $billing),
            $library('Billing', 'Payment receipt', 'feature', 'Needs subscriptions and payments.', LibraryEmail::PaymentReceipt, [
                'lines' => [['label' => 'Mechfolio, monthly', 'value' => '€35.00'], ['label' => 'VAT (18%)', 'value' => '€6.30']],
                'paidOn' => '25/12/2026', 'invoiceNumber' => 'MF-2026-0142', 'billedTo' => $garage->garage_name, 'period' => '25/12/2026 to 24/01/2027',
                'invoiceUrl' => "{$site}/billing/invoices/MF-2026-0142", 'companyDetails' => self::COMPANY,
            ] + $billing),
            $library('Billing', 'Payment failed', 'feature', 'Needs subscriptions and payments.', LibraryEmail::PaymentFailed, ['retryOn' => '28/12/2026', 'worksUntil' => '08/01/2027'] + $billing),
            $library('Billing', 'Subscription cancelled', 'feature', 'Needs subscriptions and payments.', LibraryEmail::SubscriptionCancelled, ['endsOn' => '24/01/2027', 'recordsKeptUntil' => '24/04/2027'] + $billing),
            $library('Billing', 'Trial ending', 'feature', 'Needs subscriptions with a trial.', LibraryEmail::TrialEnding, ['endsOn' => '28/12/2026', 'vehicles' => 38, 'jobs' => 52, 'services' => 31] + $billing),

            $library('News', 'Announcement', 'feature', 'Needs a mailing list with consent, and a page to unsubscribe.', LibraryEmail::Announcement, [
                'heading' => 'Mechfolio has a new look',
                'summary' => 'Bigger buttons, clearer plates and a dark mode for the inspection pit.',
                'paragraphs' => [
                    'We have redrawn every screen of Mechfolio around how a workshop uses it: standing up, one hand on a phone, often in poor light.',
                    'Plates now look like plates, so you can find a car at a glance. The main button sits where your thumb is. Dark mode follows your phone.',
                    'Your records haven’t moved, and there is nothing to set up.',
                ],
                'actionText' => 'See what’s new', 'actionUrl' => $site,
            ] + $stop),
            $library('News', 'Feature update', 'feature', 'Needs a mailing list with consent, and a page to unsubscribe.', LibraryEmail::FeatureUpdate, [
                'heading' => 'Less typing, fewer missed services',
                'summary' => 'Four changes this month that make daily work quicker.',
                'items' => [
                    ['title' => 'Start a job in one step', 'text' => 'Choose the car, press Start job, and get to work. Drafts are still there if you need them.'],
                    ['title' => 'Search the way you talk', 'text' => 'First name or surname first, with or without accents, with or without +356.'],
                    ['title' => 'Every late service in one list', 'text' => 'Overdue now shows cars without an email address too, with the number to call.'],
                    ['title' => 'Nothing typed is lost', 'text' => 'If two people edit the same notes, you choose which to keep.'],
                ],
                'actionText' => 'Open Mechfolio', 'actionUrl' => $site,
            ] + $stop),
            $library('News', 'Come back', 'feature', 'Needs a mailing list with consent, and a page to unsubscribe.', LibraryEmail::ComeBack, ['lastUsedOn' => '12/11/2026', 'dueSoon' => 6, 'overdue' => 2, 'remindersUrl' => "{$site}/reminders"] + $stop),

            $library('Support', 'Message received', 'feature', 'Needs a support mailbox that can answer by itself.', LibraryEmail::SupportReceived, ['answerBy' => 'Monday 28/12/2026', 'topic' => 'Photo missing from a job', 'reference' => 'S-1048']),
        ];
    }

    private static function garage(): GarageSettings
    {
        return new GarageSettings([
            'garage_name' => 'Zammit & Sons Garage',
            'phone' => '+356 2000 0000',
            'email' => 'hello@zammit.example',
            'address' => "8 Example Street\nMosta, Malta",
        ]);
    }

    private static function reminder(int $daysAhead): ReminderDelivery
    {
        $client = (new Client)->forceFill(['id' => 1, 'first_name' => 'Daniel', 'surname' => 'Farrugia', 'email' => 'daniel@example.com']);
        $vehicle = (new Vehicle)->forceFill(['id' => 1, 'plate_display' => 'KBD 417', 'make' => 'Toyota', 'model' => 'Yaris']);
        $delivery = (new ReminderDelivery)->forceFill(['id' => 1, 'due_on' => now()->addDays($daysAhead)->toDateString()]);

        return $delivery->setRelation('client', $client)->setRelation('vehicle', $vehicle);
    }
}
