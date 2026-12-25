<?php

namespace App\Mail;

/**
 * Emails to staff and customers of Mechfolio that need only a view and some values. Each has a view in
 * mail/library, named after its value. StaffEmails sends some; EmailSamples has sample values for all,
 * and says which are not sent by anything yet.
 */
enum LibraryEmail: string
{
    case Welcome = 'welcome';
    case VerifyEmail = 'verify-email';
    case LoginCode = 'login-code';
    case PasswordChanged = 'password-changed';
    case NewSignIn = 'new-sign-in';
    case AccountUpdated = 'account-updated';
    case AccountOff = 'account-off';
    case AccountOn = 'account-on';
    case RemindersNotSent = 'reminders-not-sent';
    case SubscriptionStarted = 'subscription-started';
    case PaymentReceipt = 'payment-receipt';
    case PaymentFailed = 'payment-failed';
    case SubscriptionCancelled = 'subscription-cancelled';
    case TrialEnding = 'trial-ending';
    case SupportReceived = 'support-received';
    case Announcement = 'announcement';
    case FeatureUpdate = 'feature-update';
    case ComeBack = 'come-back';

    /** @param  array<string, mixed>  $data */
    public function subject(array $data): string
    {
        return match ($this) {
            self::Welcome => 'Welcome to Mechfolio',
            self::VerifyEmail => 'Confirm your email address',
            self::LoginCode => "{$data['code']} is your Mechfolio code",
            self::PasswordChanged => 'Your Mechfolio password was changed',
            self::NewSignIn => 'New sign-in to your Mechfolio account',
            self::AccountUpdated => 'Your Mechfolio account details were changed',
            self::AccountOff => 'Your Mechfolio account is switched off',
            self::AccountOn => 'Your Mechfolio account is on again',
            self::RemindersNotSent => count($data['reminders']) === 1
                ? 'A service reminder wasn’t sent'
                : count($data['reminders']).' service reminders weren’t sent',
            self::SubscriptionStarted => 'Your Mechfolio subscription is active',
            self::PaymentReceipt => "Your Mechfolio receipt, {$data['total']}",
            self::PaymentFailed => 'Your Mechfolio payment didn’t go through',
            self::SubscriptionCancelled => 'Your Mechfolio subscription is cancelled',
            self::TrialEnding => "Your Mechfolio trial ends on {$data['endsOn']}",
            self::SupportReceived => "We have your message: {$data['topic']}",
            self::Announcement, self::FeatureUpdate => $data['heading'],
            self::ComeBack => "{$data['dueSoon']} cars at {$data['garageName']} are due a service",
        };
    }

    /** Marketing needs a way to stop it. Emails about someone's own account do not. */
    public function isMarketing(): bool
    {
        return in_array($this, [self::Announcement, self::FeatureUpdate, self::ComeBack], true);
    }
}
