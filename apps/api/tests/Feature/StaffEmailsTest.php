<?php

namespace Tests\Feature;

use App\Enums\ReminderDeliveryStatus as Status;
use App\Mail\EmailPreview;
use App\Mail\LibraryEmail;
use App\Mail\LibraryMail;
use App\Models\Client;
use App\Models\GarageSettings;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Services\InvitationService;
use App\Services\StaffEmails;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Password;
use RuntimeException;
use Tests\TestCase;

class StaffEmailsTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-25 13:32:00');
        config(['app.frontend_url' => 'https://garage.example.com']);
        GarageSettings::current()->update(['garage_name' => 'Zammit Garage']);
        $this->manager = User::factory()->developer()->create();
        Mail::fake();
    }

    /** The one email queued so far, as its reader gets it. */
    private function only(LibraryEmail $email, User|string $to): EmailPreview
    {
        Mail::assertQueuedCount(1);
        Mail::assertNothingSent();
        $mail = Mail::queued(LibraryMail::class)->sole();
        $this->assertSame($email, $mail->libraryEmail);
        $this->assertTrue($mail->hasTo($to instanceof User ? $to->email : $to));

        return EmailPreview::of($mail);
    }

    public function test_accepting_an_invitation_sends_a_welcome_once(): void
    {
        ['token' => $token] = app(InvitationService::class)->invite($this->manager, 'new@example.com', 'Tara Borg');
        $accept = ['token' => $token, 'password' => 'a-long-password', 'password_confirmation' => 'a-long-password'];
        $this->postJson('/api/invitations/accept', $accept)->assertCreated();
        $this->postJson('/api/invitations/accept', $accept)->assertUnprocessable();

        $text = $this->only(LibraryEmail::Welcome, 'new@example.com')->text;
        $this->assertStringContainsString('Hello Tara Borg,', $text);
        $this->assertStringContainsString('Your account at Zammit Garage is ready.', $text);
    }

    public function test_a_reset_password_is_confirmed(): void
    {
        $user = User::factory()->create();
        $reset = ['email' => $user->email, 'password' => 'a-long-password', 'password_confirmation' => 'a-long-password'];
        $this->postJson('/api/auth/reset-password', $reset + ['token' => 'wrong'])->assertUnprocessable();
        Mail::assertNothingQueued();
        $this->postJson('/api/auth/reset-password', $reset + ['token' => Password::createToken($user)])->assertOk();

        $email = $this->only(LibraryEmail::PasswordChanged, $user);
        $this->assertStringContainsString('25/12/2026 at 14:32', $email->text, 'The time in Malta.');
        $this->assertStringNotContainsString('a-long-password', $email->html);
    }

    public function test_a_password_changed_on_the_account_page_is_confirmed(): void
    {
        $user = User::factory()->create();
        $change = ['password' => 'a-long-password', 'password_confirmation' => 'a-long-password'];
        $this->actingAs($user, 'sanctum')->patchJson('/api/account', $change + ['current_password' => 'wrong'])->assertUnprocessable();
        Mail::assertNothingQueued();
        $this->patchJson('/api/account', $change + ['name' => $user->name, 'current_password' => 'password'])->assertOk();

        $this->only(LibraryEmail::PasswordChanged, $user);
    }

    public function test_a_new_name_is_confirmed_with_the_old_one(): void
    {
        $user = User::factory()->create(['name' => 'Tara Borg']);
        $this->actingAs($user, 'sanctum')->patchJson('/api/account', ['name' => 'Tara Borg'])->assertOk();
        Mail::assertNothingQueued();
        $this->patchJson('/api/account', ['name' => 'Tara Vella'])->assertOk();

        $text = $this->only(LibraryEmail::AccountUpdated, $user)->text;
        $this->assertStringContainsString('Name: Tara Vella (was Tara Borg)', $text);
        $this->assertStringContainsString('https://garage.example.com/more/account', $text);
    }

    public function test_switching_an_account_off_and_on_tells_the_person_once_each(): void
    {
        $user = User::factory()->create();
        $this->actingAs($this->manager, 'sanctum');
        $this->postJson("/api/users/{$user->id}/deactivate")->assertOk();
        $this->postJson("/api/users/{$user->id}/deactivate")->assertOk();
        $this->only(LibraryEmail::AccountOff, $user);

        $this->postJson("/api/users/{$user->id}/reactivate")->assertOk();
        $this->postJson("/api/users/{$user->id}/reactivate")->assertOk();
        $this->assertSame([LibraryEmail::AccountOff, LibraryEmail::AccountOn], Mail::queued(LibraryMail::class)->pluck('libraryEmail')->all());
    }

    public function test_managers_hear_about_a_reminder_only_after_the_last_attempt(): void
    {
        config(['mechfolio.reminders_send_enabled' => true]);
        User::factory()->developer()->inactive()->create();
        User::factory()->create();
        $client = Client::factory()->create(['email' => 'client@example.com', 'phone' => '+356 7900 0117']);
        $vehicle = Vehicle::factory()->create(['client_id' => $client->id]);
        $schedule = ServiceSchedule::query()->updateOrCreate(['vehicle_id' => $vehicle->id], ['interval_months' => 12, 'next_due_on' => '2027-01-20', 'revision' => 1]);
        $reminder = ReminderDelivery::query()->create([
            'service_schedule_id' => $schedule->id, 'schedule_revision' => $schedule->revision, 'vehicle_id' => $vehicle->id, 'client_id' => $client->id,
            'due_on' => '2027-01-20', 'recipient_email' => $client->email, 'scheduled_send_on' => '2026-12-21',
            'status' => Status::Failed, 'attempts' => 2, 'next_attempt_at' => now()->subMinute(),
        ]);
        // Only the reminder itself can't be sent. The notice goes through the queue.
        Mail::partialMock()->shouldReceive('send')->andThrow(new RuntimeException('Mailbox unavailable'));
        $emails = $this->spyOnNotices();

        $this->artisan('mechfolio:dispatch-reminders')->assertSuccessful();
        $this->assertSame([3, false], [$reminder->refresh()->attempts, $reminder->next_attempt_at === null]);
        $this->assertSame([], $emails->sent);

        $this->travel(25)->hours();
        $this->artisan('mechfolio:dispatch-reminders')->assertSuccessful();
        $this->artisan('mechfolio:dispatch-reminders')->assertSuccessful();
        $this->assertSame([4, true], [$reminder->refresh()->attempts, $reminder->next_attempt_at === null]);
        $this->assertCount(1, $emails->sent);
        $this->assertSame([$this->manager->email], array_column($emails->sent[0]->to, 'address'));
        $this->assertStringContainsString("{$vehicle->plate_display}, {$vehicle->make} {$vehicle->model}: +356 7900 0117", EmailPreview::of($emails->sent[0])->text);
    }

    /** Collects what is queued while sending is broken. */
    private function spyOnNotices(): object
    {
        $box = new class
        {
            public array $sent = [];
        };
        Mail::getFacadeRoot()->shouldReceive('queue')->andReturnUsing(function ($mail) use ($box) {
            $box->sent[] = $mail;
        });

        return $box;
    }

    public function test_a_failing_queue_does_not_undo_the_change(): void
    {
        $user = User::factory()->create();
        Mail::shouldReceive('to')->andThrow(new RuntimeException('Queue is down'));
        $this->actingAs($this->manager, 'sanctum')->postJson("/api/users/{$user->id}/deactivate")->assertOk();

        $this->assertFalse($user->refresh()->is_active);
    }

    public function test_a_queued_email_survives_the_trip_through_the_queue(): void
    {
        $user = User::factory()->create();
        app(StaffEmails::class)->nameChanged($user, 'Old Name');
        $mail = Mail::queued(LibraryMail::class)->sole();

        $this->assertSame(EmailPreview::of($mail)->html, EmailPreview::of(unserialize(serialize($mail)))->html);
    }
}
