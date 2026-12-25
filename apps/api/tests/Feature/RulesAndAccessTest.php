<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\AuditEvent;
use App\Models\ChecklistTemplate;
use App\Models\Client;
use App\Models\Invitation;
use App\Models\JobChecklistItem;
use App\Models\JobPart;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use App\Services\MileageService;
use Database\Seeders\ChecklistTemplateSeeder;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Notification;
use RuntimeException;
use Tests\TestCase;

class RulesAndAccessTest extends TestCase
{
    use RefreshDatabase;

    private User $manager;

    private User $mechanic;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-24 09:00:00');
        $this->manager = User::factory()->create(['role' => UserRole::Developer, 'is_active' => true]);
        $this->mechanic = User::factory()->create(['role' => UserRole::User, 'is_active' => true]);
    }

    private function asManager(): static
    {
        return $this->actingAs($this->manager, 'sanctum');
    }

    private function asMechanic(): static
    {
        return $this->actingAs($this->mechanic, 'sanctum');
    }

    private function job(array $with = [], array $vehicle = []): WorkJob
    {
        $car = Vehicle::factory()->create($vehicle + ['odometer_value' => 50000, 'odometer_unit' => 'km']);

        return WorkJob::query()->create($with + [
            'vehicle_id' => $car->id, 'client_id' => $car->client_id, 'type' => 'repair', 'performed_on' => '2026-12-24', 'status' => 'in_progress',
        ])->refresh();
    }

    // Signing in

    public function test_capitals_and_spaces_in_an_email_do_not_matter(): void
    {
        Notification::fake();
        $user = User::factory()->create(['email' => 'Ella.Borg@Example.com', 'password' => 'first-long-password', 'is_active' => true]);
        $this->assertSame('ella.borg@example.com', $user->refresh()->email);

        $this->postJson('/api/auth/login', ['email' => ' ELLA.Borg@example.COM ', 'password' => 'first-long-password', 'device_name' => 'phone'])->assertOk();

        $this->postJson('/api/auth/forgot-password', ['email' => 'Ella.BORG@example.com'])->assertOk();
        $token = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $mail) use (&$token) {
            $token = $mail->token;

            return true;
        });
        $this->postJson('/api/auth/reset-password', [
            'token' => $token, 'email' => 'ELLA.BORG@EXAMPLE.COM', 'password' => 'second-long-password', 'password_confirmation' => 'second-long-password',
        ])->assertOk();
        $this->assertTrue(Hash::check('second-long-password', $user->refresh()->password));
    }

    public function test_failed_sign_ins_use_up_only_their_own_attempts(): void
    {
        Notification::fake();
        $login = fn (string $email, string $password = 'wrong') => $this->postJson('/api/auth/login', ['email' => $email, 'password' => $password, 'device_name' => 'phone']);
        $user = User::factory()->create(['email' => 'ann@example.com', 'password' => 'right-long-password', 'is_active' => true]);

        foreach (range(1, 10) as $i) {
            $login($i % 2 ? 'ann@example.com' : 'ANN@example.com')->assertUnprocessable();
        }
        $login('ann@example.com')->assertTooManyRequests();
        $login('ann@example.com', 'right-long-password')->assertTooManyRequests();

        // The person who forgot it can still ask for a link, and colleagues on the same connection can sign in.
        $this->postJson('/api/auth/forgot-password', ['email' => 'ann@example.com'])->assertOk();
        Notification::assertSentTo($user, ResetPassword::class);
        User::factory()->create(['email' => 'ben@example.com', 'password' => 'right-long-password', 'is_active' => true]);
        foreach (range(1, 12) as $i) {
            $login('ben@example.com', 'right-long-password')->assertOk();
        }

        $this->travel(61)->seconds();
        $login('ann@example.com', 'right-long-password')->assertOk();
    }

    public function test_guessing_many_emails_from_one_address_is_stopped(): void
    {
        foreach (range(1, 30) as $i) {
            $this->postJson('/api/auth/login', ['email' => "guess{$i}@example.com", 'password' => 'wrong'])->assertUnprocessable();
        }
        $this->postJson('/api/auth/login', ['email' => 'guess31@example.com', 'password' => 'wrong'])->assertTooManyRequests();
    }

    public function test_password_links_are_limited_per_person(): void
    {
        Notification::fake();
        foreach (range(1, 5) as $i) {
            $this->postJson('/api/auth/forgot-password', ['email' => 'ann@example.com'])->assertOk();
        }
        $this->postJson('/api/auth/forgot-password', ['email' => 'Ann@example.com'])->assertTooManyRequests();
        $this->postJson('/api/auth/forgot-password', ['email' => 'ben@example.com'])->assertOk();
    }

    // Archived clients

    public function test_a_manager_can_restore_an_archived_client_and_their_reminders(): void
    {
        $client = Client::factory()->create(['email' => 'c@example.com']);
        $car = Vehicle::factory()->create(['client_id' => $client->id]);
        ServiceSchedule::query()->create(['vehicle_id' => $car->id, 'interval_months' => 12, 'next_due_on' => '2027-03-01', 'revision' => 1]);
        $waiting = fn () => ReminderDelivery::query()->where('client_id', $client->id)->where('status', 'pending')->count();

        $this->asMechanic()->postJson("/api/clients/{$client->id}/archive", ['version' => 1])->assertOk();
        $this->assertSame([], $this->getJson('/api/clients')->json('data.data'));
        $this->assertSame([$client->id], $this->getJson('/api/clients?archived=1')->collect('data.data')->pluck('id')->all());
        $this->assertSame(0, $waiting());

        $this->postJson("/api/clients/{$client->id}/restore", ['version' => 2])->assertForbidden();
        $this->asManager()->postJson("/api/clients/{$client->id}/restore", ['version' => 1])->assertConflict();
        $this->postJson("/api/clients/{$client->id}/restore", ['version' => 2])->assertOk()->assertJsonPath('data.archived_at', null);

        $this->assertSame([], $this->getJson('/api/clients?archived=1')->json('data.data'));
        $this->assertSame(1, $waiting());
        $this->assertSame(['client.archived', 'client.restored'], AuditEvent::query()->orderBy('id')->pluck('action')->all());
    }

    public function test_nothing_new_is_added_for_an_archived_client(): void
    {
        $archived = Client::factory()->create(['first_name' => 'Rita', 'surname' => 'Zammit', 'archived_at' => now()]);
        $theirs = Vehicle::factory()->create(['client_id' => $archived->id]);
        $other = Vehicle::factory()->create();
        $this->asMechanic();

        $this->postJson('/api/vehicles', ['client_id' => $archived->id, 'plate' => 'ABC 123', 'make' => 'VW', 'model' => 'Golf'])
            ->assertUnprocessable()->assertJsonPath('errors.client_id.0', 'Rita Zammit is archived. A manager can restore them from their client page.');
        $this->postJson("/api/vehicles/{$other->id}/transfer", ['client_id' => $archived->id, 'version' => 1])->assertUnprocessable();
        $this->postJson('/api/work-jobs', ['vehicle_id' => $theirs->id, 'type' => 'repair', 'performed_on' => '2026-12-24'])
            ->assertUnprocessable()->assertJsonValidationErrors('vehicle_id');

        // Their car can still go to someone else, and then it is an ordinary car again.
        $this->postJson("/api/vehicles/{$theirs->id}/transfer", ['client_id' => $other->client_id, 'version' => 1])->assertOk();
        $this->postJson('/api/work-jobs', ['vehicle_id' => $theirs->id, 'type' => 'repair', 'performed_on' => '2026-12-24'])->assertCreated();
    }

    // Values the database cannot hold

    public function test_impossible_numbers_and_ids_are_refused_with_a_message(): void
    {
        $job = $this->job();
        $this->asMechanic();
        $new = ['vehicle_id' => $job->vehicle_id, 'type' => 'repair', 'performed_on' => '2026-12-24'];

        $this->postJson('/api/work-jobs', $new + ['mileage' => 9999999999])->assertUnprocessable()->assertJsonPath('errors.mileage.0', MileageService::TOO_HIGH);
        $this->postJson('/api/work-jobs', $new + ['mileage' => MileageService::MAX_READING])->assertCreated();
        $this->patchJson("/api/work-jobs/{$job->id}", ['mileage' => 10000000, 'version' => 1])->assertUnprocessable();
        $this->patchJson("/api/vehicles/{$job->vehicle_id}", ['odometer_value' => 10000000, 'version' => 1])->assertUnprocessable()->assertJsonPath('errors.odometer_value.0', MileageService::TOO_HIGH);
        $this->postJson("/api/work-jobs/{$job->id}/parts", ['description' => 'Oil', 'quantity' => 100000])->assertUnprocessable()->assertJsonValidationErrors('quantity');
        $this->postJson("/api/work-jobs/{$job->id}/parts", ['description' => 'Oil', 'quantity' => 99999])->assertCreated();

        foreach (['clients', 'vehicles', 'work-jobs', 'attachments'] as $records) {
            $this->getJson("/api/{$records}/abc")->assertNotFound();
            $this->getJson("/api/{$records}/99999999999999999999")->assertNotFound();
            $this->getJson("/api/{$records}/999999999999999999")->assertNotFound();
        }
        $this->postJson('/api/work-jobs', ['vehicle_id' => 'abc'] + $new)->assertUnprocessable();
        $this->postJson('/api/work-jobs', $new + ['assigned_to' => 'abc'])->assertUnprocessable();
        $this->postJson('/api/vehicles', ['client_id' => 'abc', 'plate' => 'X1', 'make' => 'a', 'model' => 'b'])->assertUnprocessable();
        $this->getJson('/api/work-jobs?status[]=draft')->assertUnprocessable();
        $this->postJson('/api/clients', ['first_name' => 'A', 'surname' => 'B', 'email' => str_repeat('a', 60).'@'.str_repeat('b.', 100).'com'])->assertUnprocessable();
    }

    public function test_a_plate_needs_a_letter_or_a_digit(): void
    {
        $car = Vehicle::factory()->create();
        $this->asMechanic();
        foreach (['-', ' - - ', '...'] as $plate) {
            $this->postJson('/api/vehicles', ['client_id' => $car->client_id, 'plate' => $plate, 'make' => 'a', 'model' => 'b'])
                ->assertUnprocessable()->assertJsonPath('errors.plate.0', 'Enter the letters and numbers on the plate.');
            $this->patchJson("/api/vehicles/{$car->id}", ['plate' => $plate, 'version' => 1])->assertUnprocessable();
        }
        $this->postJson('/api/vehicles', ['client_id' => $car->client_id, 'plate' => 'Ħ-1', 'make' => 'a', 'model' => 'b'])->assertCreated();
    }

    public function test_every_change_needs_the_current_version(): void
    {
        $job = $this->job();
        $changes = [
            ['patch', "/api/clients/{$job->client_id}", ['notes' => 'x']],
            ['patch', "/api/vehicles/{$job->vehicle_id}", ['notes' => 'x']],
            ['patch', "/api/work-jobs/{$job->id}", ['notes' => 'x']],
            ['patch', '/api/garage-settings', ['garage_name' => 'x']],
            ['post', "/api/vehicles/{$job->vehicle_id}/transfer", ['client_id' => Client::factory()->create()->id]],
            ['post', "/api/clients/{$job->client_id}/archive", []],
        ];
        $this->asManager();
        foreach ($changes as [$method, $url, $body]) {
            $this->json($method, $url, $body)->assertUnprocessable()->assertJsonValidationErrors('version');
            $this->json($method, $url, $body + ['version' => 0])->assertConflict();
        }
        // The last two change the same car and client a second time.
        foreach ($changes as $i => [$method, $url, $body]) {
            $this->json($method, $url, $body + ['version' => $i < 4 ? 1 : 2])->assertOk();
        }
    }

    // Closed jobs

    public function test_completed_and_cancelled_jobs_cannot_be_changed(): void
    {
        $this->asManager();
        foreach (['completed', 'cancelled'] as $status) {
            $job = $this->job(['status' => $status]);
            $task = JobChecklistItem::query()->create(['work_job_id' => $job->id, 'label' => 'Oil', 'status' => 'pending', 'position' => 1]);
            $part = JobPart::query()->create(['work_job_id' => $job->id, 'description' => 'Filter', 'quantity' => 1]);
            $url = "/api/work-jobs/{$job->id}";

            $this->patchJson($url, ['notes' => 'x', 'version' => 1])->assertUnprocessable();
            $this->patchJson($url, ['status' => 'in_progress', 'version' => 1])->assertUnprocessable();
            $this->patchJson("{$url}/checklist-items/{$task->id}", ['status' => 'completed'])->assertUnprocessable();
            $this->postJson("{$url}/checklist-items", ['label' => 'x'])->assertUnprocessable();
            $this->postJson("{$url}/parts", ['description' => 'x', 'quantity' => 1])->assertUnprocessable();
            $this->deleteJson("{$url}/parts/{$part->id}")->assertUnprocessable();

            $this->assertSame([$status, 1, null], [$job->refresh()->status->value, $job->version, $job->notes]);
            $this->assertSame(['pending', 1, 1], [$task->refresh()->status->value, $job->checklistItems()->count(), $job->parts()->count()]);
        }
        $this->patchJson($url, ['notes' => 'x', 'version' => 1])->assertJsonPath('message', 'This job was cancelled and can’t be changed. Start a new job instead.');

        $completed = WorkJob::query()->where('status', 'completed')->sole();
        $this->postJson("/api/work-jobs/{$completed->id}/amend", ['reason' => 'Typing mistake', 'notes' => 'Right'])->assertOk();
        $this->assertSame('Right', $completed->refresh()->notes);
    }

    // The audit log

    public function test_corrected_mileage_and_transfers_are_in_the_audit_log(): void
    {
        $job = $this->job(['mileage' => 40000]);
        $this->asMechanic()->postJson("/api/work-jobs/{$job->id}/complete")->assertUnprocessable();
        $this->postJson("/api/work-jobs/{$job->id}/complete", ['mileage_correction_reason' => 'Typed wrong last time'])->assertOk();

        $event = AuditEvent::query()->where('action', 'work_job.mileage_corrected')->sole();
        $this->assertSame([$this->mechanic->id, 'Typed wrong last time'], [$event->actor_id, $event->reason]);
        $this->assertSame([50000, 40000], [$event->before_json['odometer_value'], $event->after_json['odometer_value']]);

        $to = Client::factory()->create();
        $car = $job->vehicle->refresh();
        $from = $car->client_id;
        $this->postJson("/api/vehicles/{$car->id}/transfer", ['client_id' => $to->id, 'version' => $car->version])->assertOk();
        $event = AuditEvent::query()->where('action', 'vehicle.transferred')->sole();
        $this->assertSame([['client_id' => $from], ['client_id' => $to->id]], [$event->before_json, $event->after_json]);
    }

    // Miles and kilometres

    public function test_readings_in_miles_and_kilometres_are_compared_as_distances(): void
    {
        $this->asManager();
        $complete = fn (WorkJob $job, array $with = []) => $this->postJson("/api/work-jobs/{$job->id}/complete", $with);

        // 63 000 mi is 101 389 km: further than 100 000 km. The car stays in kilometres.
        $job = $this->job(['mileage' => 63000, 'mileage_unit' => 'mi'], ['odometer_value' => 100000]);
        $complete($job)->assertOk();
        $this->assertSame([101389, 'km'], array_values($job->vehicle->refresh()->only(['odometer_value', 'odometer_unit'])));

        // Correcting it follows the car down, still in kilometres.
        $this->postJson("/api/work-jobs/{$job->id}/amend", ['reason' => 'Misread', 'mileage' => 62500])->assertOk();
        $this->assertSame(100584, $job->vehicle->refresh()->odometer_value);

        // 60 000 km is less than 50 000 mi, although the number is higher.
        $job = $this->job(['mileage' => 60000, 'mileage_unit' => 'km'], ['odometer_value' => 50000, 'odometer_unit' => 'mi']);
        $complete($job)->assertUnprocessable();
        $complete($job, ['mileage_correction_reason' => 'Checked'])->assertOk();
        $this->assertSame([37282, 'mi'], array_values($job->vehicle->refresh()->only(['odometer_value', 'odometer_unit'])));

        // The same reading written in the other unit is not "lower" because of rounding.
        $job = $this->job(['mileage' => 62137, 'mileage_unit' => 'mi'], ['odometer_value' => 100000]);
        $complete($job)->assertOk();
        $this->assertSame(100000, $job->vehicle->refresh()->odometer_value);
    }

    // Checklists

    public function test_exactly_one_checklist_is_in_use(): void
    {
        $this->seed(ChecklistTemplateSeeder::class);
        $standard = ChecklistTemplate::query()->sole();
        $running = $this->job(['type' => 'service']);
        JobChecklistItem::query()->create(['work_job_id' => $running->id, 'label' => 'Old task', 'status' => 'pending', 'position' => 1]);
        $tasksOfNewService = fn () => $this->postJson('/api/work-jobs', ['vehicle_id' => $running->vehicle_id, 'type' => 'service', 'performed_on' => '2026-12-24'])
            ->assertCreated()->collect('data.checklist_items')->pluck('label')->all();
        $inUse = fn () => ChecklistTemplate::query()->where('is_active', true)->pluck('id')->all();

        $this->asManager();
        $new = $this->postJson('/api/checklist-templates', ['name' => 'Diesel', 'items' => [['label' => 'Fuel filter']]])->assertCreated()->assertJsonPath('data.is_active', true)->json('data.id');
        $this->assertSame([$new], $inUse());
        $this->assertSame(['Fuel filter'], $tasksOfNewService());
        $this->assertSame(['Old task'], $running->checklistItems()->pluck('label')->all());

        $this->patchJson("/api/checklist-templates/{$new}", ['is_active' => false])->assertUnprocessable();
        $this->patchJson("/api/checklist-templates/{$standard->id}", ['is_active' => true])->assertOk()->assertJsonPath('data.is_active', true);
        $this->assertSame([$standard->id], $inUse());
        $this->assertCount(11, $tasksOfNewService());

        // Renaming changes nothing else, and seeding again does not bring the standard list back.
        $this->patchJson("/api/checklist-templates/{$new}", ['name' => 'Diesel cars'])->assertOk()->assertJsonPath('data.is_active', false);
        $this->patchJson("/api/checklist-templates/{$new}", ['is_active' => true])->assertOk();
        $standard->update(['name' => 'Petrol cars']);
        $this->seed(ChecklistTemplateSeeder::class);
        $this->assertSame([$new], $inUse());

        $this->expectException(UniqueConstraintViolationException::class);
        DB::table('checklist_templates')->update(['is_active' => true]);
    }

    // Invitations

    public function test_inviting_someone_who_has_an_account_says_what_to_do(): void
    {
        Mail::fake();
        User::factory()->create(['email' => 'left@example.com', 'is_active' => false]);
        $this->asManager();
        $this->postJson('/api/invitations', ['email' => 'Left@Example.com', 'name' => 'Lee'])->assertUnprocessable()
            ->assertJsonPath('message', 'This person’s account is switched off. Reactivate them in Team instead.');
        $this->postJson('/api/invitations', ['email' => $this->mechanic->email, 'name' => 'Lee'])->assertUnprocessable();
        $this->assertSame(0, Invitation::query()->count());

        // The same when the account appeared after the invitation.
        $id = $this->postJson('/api/invitations', ['email' => 'late@example.com', 'name' => 'Late'])->assertCreated()->json('data.invitation.id');
        User::factory()->create(['email' => 'late@example.com', 'is_active' => false]);
        $this->postJson("/api/invitations/{$id}/resend")->assertUnprocessable();
        $this->assertNull(Invitation::query()->sole()->revoked_at);
    }

    public function test_an_invitation_whose_email_failed_is_kept_and_can_be_sent_again(): void
    {
        $this->asManager();
        Mail::extend('broken', fn () => throw new RuntimeException('Connection refused'));
        config(['mail.default' => 'broken', 'mail.mailers.broken' => ['transport' => 'broken']]);
        $id = $this->postJson('/api/invitations', ['email' => 'new@example.com', 'name' => 'New'])->assertCreated()
            ->assertJsonPath('data.invitation.sent_at', null)->json('data.invitation.id');

        Mail::fake();
        $this->postJson("/api/invitations/{$id}/resend")->assertOk();
        $open = Invitation::query()->whereNull('revoked_at')->sole();
        $this->assertNotNull($open->sent_at);
        $this->assertNotNull(collect($this->getJson('/api/invitations')->json('data'))->firstWhere('id', $open->id)['sent_at']);
    }
}
