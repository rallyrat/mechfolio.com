<?php

namespace Tests\Feature;

use App\Enums\ReminderDeliveryStatus as Status;
use App\Mail\InvitationMail;
use App\Mail\ServiceReminderMail;
use App\Models\AuditEvent;
use App\Models\Client;
use App\Models\GarageSettings;
use App\Models\Invitation;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use App\Services\ReminderDispatchService;
use App\Services\WorkJobWorkflowService;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Mail\MailManager;
use Illuminate\Support\Facades\Mail;
use PHPUnit\Framework\Attributes\DataProvider;
use RuntimeException;
use Tests\TestCase;

class ServiceReminderTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-24 09:00:00');
        config(['mechfolio.reminders_send_enabled' => true, 'app.url' => 'https://garage.example.com']);
        GarageSettings::current()->update(['garage_name' => "Zammit & Sons' Garage", 'phone' => '2123 4567']);
        $this->actingAs(User::factory()->developer()->create(), 'sanctum');
        Mail::fake();
    }

    private function client(array $with = []): Client
    {
        return Client::factory()->create($with + ['email' => fake()->unique()->userName().'@example.com']);
    }

    /** A car serviced today, so the next service is on 24/12/2027 and its email on 24/11/2027. */
    private function servicedCar(?Client $owner = null): Vehicle
    {
        $vehicle = Vehicle::factory()->create(['client_id' => ($owner ?? $this->client())->id, 'odometer_value' => 1000]);
        $this->completeService($vehicle);

        return $vehicle->refresh();
    }

    private function completeService(Vehicle $vehicle): void
    {
        $job = WorkJob::factory()->create([
            'vehicle_id' => $vehicle->id, 'client_id' => $vehicle->client_id, 'type' => 'service', 'status' => 'in_progress',
            'performed_on' => now()->toDateString(), 'mileage' => 1000, 'mileage_unit' => 'km', 'resets_service_schedule' => true,
        ]);
        $this->postJson("/api/work-jobs/{$job->id}/complete")->assertOk();
    }

    private function dispatchReminders(): void
    {
        $this->artisan('mechfolio:dispatch-reminders')->assertSuccessful();
    }

    private function onSendDay(): void
    {
        $this->travelTo('2027-11-24 09:00:00');
    }

    private function mailServerFails(string $message = 'Connection could not be established'): void
    {
        Mail::shouldReceive('to')->andThrow(new RuntimeException($message));
    }

    private function transfer(Vehicle $vehicle, Client $to): void
    {
        $this->postJson("/api/vehicles/{$vehicle->id}/transfer", ['client_id' => $to->id, 'version' => $vehicle->refresh()->version])->assertOk();
    }

    private function updateClient(Client $client, array $changes): void
    {
        $this->patchJson("/api/clients/{$client->id}", $changes + ['version' => $client->refresh()->version])->assertOk();
    }

    public function test_a_new_service_replaces_the_waiting_reminder_at_once(): void
    {
        $vehicle = $this->servicedCar();
        $this->travel(2)->months();
        $this->completeService($vehicle);

        $this->assertSame(1, ReminderDelivery::query()->where('status', Status::Pending)->count());
        $this->assertSame('2028-02-24', ReminderDelivery::query()->where('status', Status::Pending)->sole()->due_on->toDateString());
        $this->assertSame(1, ReminderDelivery::query()->where('status', Status::Cancelled)->count());
    }

    public function test_after_a_transfer_only_the_new_owner_is_reminded(): void
    {
        $vehicle = $this->servicedCar($old = $this->client());
        $this->transfer($vehicle, $new = $this->client());
        $this->onSendDay();
        $this->dispatchReminders();
        $this->dispatchReminders();

        Mail::assertSentCount(1);
        Mail::assertSent(ServiceReminderMail::class, fn ($m) => $m->hasTo($new->email));
        $this->assertSame('Vehicle changed owner.', ReminderDelivery::query()->where('client_id', $old->id)->sole()->failure_reason);
    }

    public function test_a_transfer_back_or_to_the_same_address_keeps_one_reminder(): void
    {
        $vehicle = $this->servicedCar($a = $this->client());
        $this->transfer($vehicle, $this->client());
        $this->transfer($vehicle, $a);
        $this->assertSame($a->id, ReminderDelivery::query()->where('status', Status::Pending)->sole()->client_id);

        $partner = $this->client(['email' => $a->email]);
        $this->transfer($vehicle, $partner);
        $this->assertSame($partner->id, ReminderDelivery::query()->where('status', Status::Pending)->sole()->client_id);
    }

    public function test_a_changed_address_is_used_and_nobody_is_reminded_twice(): void
    {
        $this->servicedCar($client = $this->client(['email' => 'old@example.com']));
        $this->updateClient($client, ['email' => 'new@example.com']);
        $this->onSendDay();
        $this->dispatchReminders();
        $this->updateClient($client, ['email' => 'newer@example.com']);
        $this->dispatchReminders();

        Mail::assertSentCount(1);
        Mail::assertSent(ServiceReminderMail::class, fn ($m) => $m->hasTo('new@example.com'));
    }

    public function test_an_address_or_opt_in_added_later_queues_a_reminder(): void
    {
        $this->servicedCar($client = $this->client(['email' => null, 'phone' => '79000000']));
        $this->assertSame(0, ReminderDelivery::query()->count());

        $this->updateClient($client, ['email' => 'added@example.com']);
        $this->assertSame(Status::Pending, ReminderDelivery::query()->sole()->status);
        $this->updateClient($client, ['service_email_preference' => 'disabled']);
        $this->assertSame(Status::Cancelled, ReminderDelivery::query()->sole()->status);
        $this->updateClient($client, ['service_email_preference' => 'enabled']);
        $this->assertSame(Status::Pending, ReminderDelivery::query()->sole()->status);
        $this->updateClient($client, ['email' => null]);
        $this->assertSame('Client has no email.', ReminderDelivery::query()->sole()->failure_reason);
    }

    public function test_archiving_the_client_cancels_the_reminder(): void
    {
        $this->servicedCar($client = $this->client());
        $this->postJson("/api/clients/{$client->id}/archive", ['version' => $client->refresh()->version])->assertOk();

        $this->assertSame(Status::Cancelled, ReminderDelivery::query()->sole()->status);
    }

    public function test_reminders_wait_while_sending_is_off_and_go_out_once_it_is_on(): void
    {
        $this->servicedCar();
        $this->onSendDay();
        config(['mechfolio.reminders_send_enabled' => false]);
        $this->dispatchReminders();
        $this->assertSame(Status::Pending, ReminderDelivery::query()->sole()->status);

        config(['mechfolio.reminders_send_enabled' => true]);
        $this->dispatchReminders();
        $this->dispatchReminders();
        Mail::assertSentCount(1);
    }

    public function test_a_reminder_past_its_service_date_is_listed_instead_of_sent(): void
    {
        $this->servicedCar();
        config(['mechfolio.reminders_send_enabled' => false]);
        $this->travelTo('2027-12-24 20:00:00');
        $this->dispatchReminders();
        $this->assertSame(Status::Pending, ReminderDelivery::query()->sole()->status, 'Still in time on the day itself.');

        $this->travelTo('2027-12-25 09:00:00');
        config(['mechfolio.reminders_send_enabled' => true]);
        $this->dispatchReminders();
        Mail::assertNothingSent();
        $reminder = ReminderDelivery::query()->sole();
        $this->assertSame([Status::NeedsAttention, 'Service date passed.'], [$reminder->status, $reminder->failure_reason]);
    }

    public function test_a_failure_is_retried_with_growing_delays_then_left_for_a_person(): void
    {
        $this->servicedCar();
        $this->onSendDay();
        $this->mailServerFails();

        foreach ([1, 6, 24] as $attempt => $hours) {
            $this->dispatchReminders();
            $reminder = ReminderDelivery::query()->sole();
            $this->assertSame([Status::Failed, $attempt + 1], [$reminder->status, $reminder->attempts]);
            $this->assertTrue($reminder->next_attempt_at->equalTo(now()->addHours($hours)));
            $this->dispatchReminders();
            $this->assertSame($attempt + 1, $reminder->refresh()->attempts, 'Not before its time.');
            $this->travel($hours)->hours();
        }
        $this->dispatchReminders();
        $reminder->refresh();
        $this->assertSame([Status::Failed, 4, null], [$reminder->status, $reminder->attempts, $reminder->next_attempt_at]);
        $this->travel(5)->days();
        $this->dispatchReminders();
        $this->assertSame(4, $reminder->refresh()->attempts);
    }

    public function test_one_failure_recovers_by_itself(): void
    {
        $this->servicedCar();
        $this->onSendDay();
        ReminderDelivery::query()->sole()->update(['status' => Status::Failed, 'attempts' => 1, 'next_attempt_at' => now()->addHour()]);
        $this->dispatchReminders();
        Mail::assertNothingSent();
        $this->travel(61)->minutes();
        $this->dispatchReminders();

        Mail::assertSentCount(1);
        $this->assertSame(Status::Accepted, ReminderDelivery::query()->sole()->status);
    }

    public function test_a_run_that_was_cut_off_is_picked_up_by_the_next(): void
    {
        $this->servicedCar();
        $this->onSendDay();
        app(ReminderDispatchService::class)->claimDueBatch();
        $this->dispatchReminders();

        Mail::assertSentCount(1);
    }

    public function test_the_notice_period_moves_waiting_reminders_only(): void
    {
        $this->servicedCar();
        $this->servicedCar();
        [$waiting, $sent] = ReminderDelivery::query()->orderBy('id')->get();
        $sent->update(['status' => Status::Accepted]);
        $this->patchJson('/api/garage-settings', ['reminder_lead_days' => 14, 'version' => GarageSettings::current()->version])
            ->assertOk()->assertJsonPath('data.reminders_send_enabled', true);

        $this->assertSame('2027-12-10', $waiting->refresh()->scheduled_send_on->toDateString());
        $this->assertSame('2027-11-24', $sent->refresh()->scheduled_send_on->toDateString());
    }

    public function test_the_send_day_follows_the_garage_not_utc(): void
    {
        $this->servicedCar();
        $this->travelTo('2027-11-23 22:30:00');
        $this->dispatchReminders();
        Mail::assertNothingSent();
        $this->travelTo('2027-11-23 23:30:00');
        $this->dispatchReminders();
        Mail::assertSentCount(1);
    }

    /** Replies go to the garage once, not also to the address that staff emails use. */
    public function test_replies_go_to_the_garage_or_to_the_default_when_it_has_no_email(): void
    {
        config(['mail.reply_to' => ['address' => 'office@example.com', 'name' => 'Office']]);
        $delivery = ReminderDelivery::query()->where('vehicle_id', $this->servicedCar()->id)->sole();
        $replyTo = function (?string $garageEmail) use ($delivery): array {
            GarageSettings::current()->update(['email' => $garageEmail]);
            // The real mailer, without sending: the fake one leaves out the default reply address.
            $sent = (new MailManager($this->app))->mailer('array')->to('client@example.com')
                ->send(new ServiceReminderMail($delivery, GarageSettings::current()->refresh()));

            return array_map(fn ($a) => $a->toString(), $sent->getOriginalMessage()->getReplyTo());
        };

        $this->assertSame(['"Zammit & Sons\' Garage" <garage@example.com>'], $replyTo('garage@example.com'));
        $this->assertSame(['"Office" <office@example.com>'], $replyTo(null));
    }

    public function test_the_garage_gets_a_copy_without_the_opt_out_link(): void
    {
        GarageSettings::current()->update(['reminder_copy_enabled' => true, 'reminder_copy_email' => 'office@example.com']);
        $this->servicedCar($client = $this->client());
        $this->onSendDay();
        $this->dispatchReminders();

        Mail::assertSentCount(2);
        Mail::assertSent(ServiceReminderMail::class, fn ($m) => $m->hasTo($client->email) && ! $m->hasTo('office@example.com'));
        Mail::assertSent(ServiceReminderMail::class, fn ($m) => $m->hasTo('office@example.com')
            && str_starts_with($m->envelope()->subject, 'Copy: ')
            && ! str_contains($m->render(), 'service-emails'));
    }

    public function test_a_failed_reminder_can_be_sent_by_hand(): void
    {
        $this->servicedCar($client = $this->client());
        $this->onSendDay();
        $reminder = ReminderDelivery::query()->sole();
        $reminder->update(['status' => Status::Failed, 'attempts' => 4, 'failure_reason' => 'Mailbox unavailable']);

        $this->postJson("/api/reminders/{$reminder->id}/send")->assertOk()->assertJsonPath('data.status', 'accepted');
        $this->postJson("/api/reminders/{$reminder->id}/send")->assertUnprocessable()->assertJsonPath('message', 'This reminder has already been sent.');
        Mail::assertSentCount(1);
        $this->assertSame(1, AuditEvent::query()->where('action', 'reminder.sent_by_hand')->count());
    }

    public function test_a_late_reminder_sent_by_hand_uses_the_current_address_and_says_was_due(): void
    {
        $this->servicedCar($client = $this->client());
        $this->travelTo('2028-01-10 09:00:00');
        $this->dispatchReminders();
        $this->updateClient($client, ['email' => 'current@example.com']);
        $this->postJson('/api/reminders/'.ReminderDelivery::query()->sole()->id.'/send')->assertOk();

        Mail::assertSent(ServiceReminderMail::class, fn ($m) => $m->hasTo('current@example.com')
            && str_contains($m->envelope()->subject, 'service was due 24/12/2027')
            && str_contains($m->render(), 'was due on 24/12/2027')
            && ! str_contains($m->render(), 'is due on'));
    }

    public function test_sending_by_hand_is_refused_when_it_no_longer_applies(): void
    {
        $vehicle = $this->servicedCar($client = $this->client());
        $this->travelTo('2028-01-10 09:00:00');
        $this->dispatchReminders();
        $reminder = ReminderDelivery::query()->sole();

        config(['mechfolio.reminders_send_enabled' => false]);
        $this->postJson("/api/reminders/{$reminder->id}/send")->assertUnprocessable()->assertJsonPath('message', 'Reminder emails are switched off.');
        config(['mechfolio.reminders_send_enabled' => true]);

        ServiceSchedule::query()->where('vehicle_id', $vehicle->id)->increment('revision');
        $this->postJson("/api/reminders/{$reminder->id}/send")->assertUnprocessable()->assertJsonPath('message', 'This reminder no longer applies.');
        Mail::assertNothingSent();
    }

    public function test_a_failed_send_by_hand_says_so(): void
    {
        $this->servicedCar();
        $this->onSendDay();
        $this->mailServerFails(str_repeat('x', 5000));
        $reminder = ReminderDelivery::query()->sole();
        $this->postJson("/api/reminders/{$reminder->id}/send")->assertUnprocessable();

        $this->assertSame([Status::Failed, null], [$reminder->refresh()->status, $reminder->next_attempt_at]);
    }

    public function test_dismissing_closes_a_reminder_for_good(): void
    {
        $this->servicedCar($client = $this->client());
        $reminder = ReminderDelivery::query()->sole();
        $this->postJson("/api/reminders/{$reminder->id}/dismiss")->assertUnprocessable();

        $reminder->update(['status' => Status::Failed, 'failure_reason' => 'Mailbox unavailable']);
        $this->postJson("/api/reminders/{$reminder->id}/dismiss")->assertOk()->assertJsonPath('data.status', 'cancelled');
        $this->updateClient($client, ['email' => 'other@example.com']);
        $this->artisan('mechfolio:sync-reminders')->assertSuccessful();
        $this->assertSame(0, ReminderDelivery::query()->where('status', Status::Pending)->count());
        $this->assertSame(1, AuditEvent::query()->where('action', 'reminder.dismissed')->count());
    }

    public function test_the_nightly_check_repairs_old_rows(): void
    {
        $vehicle = $this->servicedCar();
        $vehicle->update(['client_id' => ($new = $this->client())->id]);
        $this->artisan('mechfolio:sync-reminders')->assertSuccessful();
        $this->artisan('mechfolio:sync-reminders')->assertSuccessful();

        $this->assertSame($new->id, ReminderDelivery::query()->where('status', Status::Pending)->sole()->client_id);
        $this->assertSame(2, ReminderDelivery::query()->count());
    }

    public function test_the_list_says_whether_emails_are_on(): void
    {
        $this->getJson('/api/reminders')->assertOk()->assertJsonPath('meta.sending_enabled', true);
        config(['mechfolio.reminders_send_enabled' => false]);
        $this->getJson('/api/reminders')->assertOk()->assertJsonPath('meta.sending_enabled', false);
    }

    public function test_completing_from_a_stale_copy_is_refused(): void
    {
        $vehicle = Vehicle::factory()->create(['odometer_value' => 0]);
        $job = WorkJob::factory()->create(['vehicle_id' => $vehicle->id, 'client_id' => $vehicle->client_id, 'status' => 'in_progress', 'performed_on' => '2026-12-24', 'mileage' => 1000]);
        $stale = WorkJob::query()->findOrFail($job->id);
        $this->postJson("/api/work-jobs/{$job->id}/complete")->assertOk();

        $this->expectExceptionMessage('Job is already completed.');
        app(WorkJobWorkflowService::class)->complete($stale, User::factory()->create());
    }

    #[DataProvider('parts')]
    public function test_the_reminder_names_the_garage_and_the_car(string $part): void
    {
        $vehicle = $this->servicedCar($this->client(['first_name' => "Ta' O'Brien"]));
        $mail = new ServiceReminderMail(ReminderDelivery::query()->sole());

        $this->assertSame("{$vehicle->plate_display}: service due 24/12/2027", $mail->envelope()->subject);
        $this->assertSame("Zammit & Sons' Garage", $mail->envelope()->from->name);
        $contents = [$vehicle->plate_display, $vehicle->make, '24/12/2027', "Ta' O'Brien", "Zammit & Sons' Garage", '2123 4567'];
        foreach ($contents as $text) {
            $part === 'html' ? $mail->assertSeeInHtml($text) : $mail->assertSeeInText($text);
        }
    }

    public static function parts(): array
    {
        return [['html'], ['text']];
    }

    public function test_the_text_of_staff_emails_prints_names_as_they_are(): void
    {
        $invitation = new Invitation(['name' => "Tara O'Brien & Żeża", 'email' => 't@example.com']);
        $invitation->expires_at = now()->addWeek();
        $mail = new InvitationMail($invitation, 'token', 'https://garage.example.com/accept-invitation?token=a&b=1');
        $mail->assertSeeInText("Hello Tara O'Brien & Żeża,");
        $mail->assertSeeInText('?token=a&b=1');
        $mail->assertSeeInHtml("Tara O'Brien & Żeża");

        $user = User::factory()->create(['name' => "Tara O'Brien"]);
        $reset = (new ResetPassword('abc'))->toMail($user);
        $text = view($reset->view[1], $reset->data())->render();
        $this->assertStringContainsString("Hello Tara O'Brien,", $text);
        $this->assertStringContainsString($reset->actionUrl, $text);
        $this->assertStringContainsString('Choose a new password', view($reset->view[0], $reset->data())->render());
    }

    public function test_a_client_can_stop_reminders_from_the_email(): void
    {
        $this->servicedCar($client = $this->client());
        $this->app['auth']->forgetGuards();
        $headers = (new ServiceReminderMail(ReminderDelivery::query()->sole()))->headers()->text;
        $url = trim($headers['List-Unsubscribe'], '<>');
        $this->assertStringStartsWith('https://garage.example.com/api/service-emails/', $url);
        $path = substr($url, strlen('https://garage.example.com'));

        $this->get($path)->assertOk()->assertSee('Stop service reminders?');
        $this->assertSame('enabled', $client->refresh()->service_email_preference->value, 'Opening the link changes nothing.');

        // From a page on our own address, as the browser sends it. No session or CSRF token exists here.
        $this->withHeader('Referer', 'https://garage.example.com/')->post($path, ['List-Unsubscribe' => 'One-Click'])->assertOk()->assertSee('Service reminders are off');
        $this->assertSame('disabled', $client->refresh()->service_email_preference->value);
        $this->assertSame(Status::Cancelled, ReminderDelivery::query()->sole()->status);
    }

    public function test_an_altered_opt_out_link_does_nothing(): void
    {
        $this->servicedCar($client = $this->client());
        $other = $this->client();
        $url = trim((new ServiceReminderMail(ReminderDelivery::query()->sole()))->headers()->text['List-Unsubscribe'], '<>');
        $forged = str_replace("/service-emails/{$client->id}/", "/service-emails/{$other->id}/", $url);

        $this->get($forged)->assertForbidden();
        $this->post($forged)->assertForbidden();
        $this->assertSame('enabled', $other->refresh()->service_email_preference->value);
    }
}
