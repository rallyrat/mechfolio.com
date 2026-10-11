<?php

namespace Tests\Feature;

use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Enums\ReminderDeliveryStatus;
use App\Enums\UserRole;
use App\Models\Client;
use App\Models\GarageSettings;
use App\Models\Invitation;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Models\WorkJob;
use App\Services\InvitationService;
use App\Services\MileageService;
use App\Services\PlateNormalizer;
use App\Services\ReminderDispatchService;
use App\Services\ServiceScheduleService;
use Database\Seeders\ChecklistTemplateSeeder;
use Database\Seeders\GarageSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class MechfolioDomainTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([GarageSettingsSeeder::class, ChecklistTemplateSeeder::class]);
    }

    private function developer(): User
    {
        return User::factory()->developer()->create([
            'email' => 'dev@example.com',
            'password' => Hash::make('password123456'),
        ]);
    }

    public function test_no_public_registration_route(): void
    {
        $this->assertFalse(Route::has('register'));
        $this->postJson('/api/auth/register', [])->assertNotFound();
    }

    public function test_login_and_role_enforcement(): void
    {
        $developer = $this->developer();
        $user = User::factory()->create(['password' => Hash::make('password123456')]);

        $this->postJson('/api/auth/login', [
            'email' => $user->email,
            'password' => 'password123456',
            'device_name' => 'test',
        ])->assertOk()->assertJsonPath('data.user.role', UserRole::User->value);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/invitations', ['email' => 'new@example.com', 'name' => 'New User'])
            ->assertForbidden();

        $this->actingAs($developer, 'sanctum')
            ->postJson('/api/invitations', ['email' => 'new@example.com', 'name' => 'New User'])
            ->assertCreated();
    }

    public function test_invitation_accept_and_resend_invalidates(): void
    {
        $developer = $this->developer();
        $service = app(InvitationService::class);
        $first = $service->create($developer, 'invite@example.com', 'Invitee');
        $second = $service->resend($first['invitation'], $developer);

        $this->getJson('/api/invitations/'.$first['token'])->assertNotFound();
        $this->postJson('/api/invitations/accept', [
            'token' => $second['token'],
            'password' => 'SecurePass123!',
            'password_confirmation' => 'SecurePass123!',
        ])->assertCreated();
    }

    public function test_deactivation_revokes_tokens(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('mobile')->plainTextToken;

        app(InvitationService::class)->deactivate($user);

        $this->withToken($token)->getJson('/api/account')->assertUnauthorized();
    }

    public function test_plate_normalization_in_search(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['first_name' => 'John', 'surname' => 'Zammit']);
        Vehicle::factory()->create([
            'client_id' => $client->id,
            'plate_display' => 'ABC 123',
            'plate_normalized' => app(PlateNormalizer::class)->normalize('ABC 123'),
            'make' => 'Toyota',
            'model' => 'Corolla',
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/search?q=abc-123')
            ->assertOk()
            ->assertJsonPath('data.vehicles.0.plate_normalized', 'ABC123');
    }

    public function test_attachment_upload_requires_auth_and_rejects_executable(): void
    {
        Storage::fake('private');
        $user = User::factory()->create();
        $vehicle = Vehicle::factory()->create();

        $this->post('/api/attachments', [], ['Accept' => 'application/json'])->assertUnauthorized();

        $bad = UploadedFile::fake()->create('malware.php', 10, 'application/x-php');
        $this->actingAs($user, 'sanctum')
            ->post('/api/attachments', [
                'attachable_type' => 'vehicle',
                'attachable_id' => $vehicle->id,
                'category' => 'other',
                'file' => $bad,
            ], ['Accept' => 'application/json'])
            ->assertStatus(422);

        $good = UploadedFile::fake()->image('photo.jpg');
        $this->actingAs($user, 'sanctum')
            ->post('/api/attachments', [
                'attachable_type' => 'vehicle',
                'attachable_id' => $vehicle->id,
                'category' => 'vehicle_photo',
                'file' => $good,
            ], ['Accept' => 'application/json'])
            ->assertCreated();
    }

    public function test_checklist_snapshot_on_job_create(): void
    {
        $user = User::factory()->create();
        $vehicle = Vehicle::factory()->create();
        VehicleOwnership::query()->create([
            'vehicle_id' => $vehicle->id,
            'client_id' => $vehicle->client_id,
            'started_at' => now(),
        ]);

        $response = $this->actingAs($user, 'sanctum')
            ->postJson('/api/work-jobs', [
                'vehicle_id' => $vehicle->id,
                'type' => 'service',
                'performed_on' => now()->toDateString(),
                'mileage' => 50000,
            ])->assertCreated();

        $this->assertGreaterThan(0, count($response->json('data.checklist_items')));
    }

    public function test_job_completion_and_developer_amend(): void
    {
        $developer = $this->developer();
        $vehicle = Vehicle::factory()->create(['odometer_value' => 40000]);
        $job = WorkJob::factory()->create([
            'vehicle_id' => $vehicle->id,
            'client_id' => $vehicle->client_id,
            'type' => JobType::Service,
            'status' => JobStatus::Draft,
            'mileage' => 41000,
            'performed_on' => now()->toDateString(),
            'resets_service_schedule' => true,
        ]);

        $this->actingAs($developer, 'sanctum')
            ->postJson("/api/work-jobs/{$job->id}/complete")
            ->assertOk();

        $vehicle->refresh();
        $this->assertSame(41000, $vehicle->odometer_value);

        $this->actingAs($developer, 'sanctum')
            ->postJson("/api/work-jobs/{$job->id}/amend", [
                'reason' => 'Corrected mileage reading',
                'mileage' => 40500,
            ])->assertOk();

        $vehicle->refresh();
        $this->assertSame(40500, $vehicle->odometer_value);
    }

    public function test_mileage_backdate_rules(): void
    {
        $vehicle = Vehicle::factory()->create(['odometer_value' => 50000]);
        $service = app(MileageService::class);

        $this->expectException(\InvalidArgumentException::class);
        $service->resolveForJob(
            $vehicle,
            60000,
            'km',
            now()->subMonths(2),
            now()->subMonth(),
            55000,
        );
    }

    public function test_leap_year_service_schedule(): void
    {
        $scheduleService = app(ServiceScheduleService::class);
        $from = \Carbon\Carbon::parse('2024-01-31', 'Europe/Malta');
        $next = $scheduleService->addCalendarMonths($from, 1);
        $this->assertSame('2024-02-29', $next->toDateString());
    }

    public function test_reminder_dedupe(): void
    {
        $client = Client::factory()->create(['email' => 'client@example.com']);
        $vehicle = Vehicle::factory()->create(['client_id' => $client->id]);
        $schedule = ServiceSchedule::query()->create([
            'vehicle_id' => $vehicle->id,
            'next_due_on' => now()->addMonth()->toDateString(),
            'interval_months' => 12,
            'revision' => 1,
        ]);

        $dispatch = app(ReminderDispatchService::class);
        $first = $dispatch->enqueueForSchedule($schedule, $client, $client->email);
        $second = $dispatch->enqueueForSchedule($schedule, $client, $client->email);

        $this->assertSame($first->id, $second->id);
        $this->assertSame(1, ReminderDelivery::query()->count());
    }

    public function test_ownership_transfer(): void
    {
        $user = User::factory()->create();
        $vehicle = Vehicle::factory()->create();
        $newClient = Client::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson("/api/vehicles/{$vehicle->id}/transfer", [
                'client_id' => $newClient->id,
                'version' => $vehicle->version,
            ])->assertOk()
            ->assertJsonPath('data.client_id', $newClient->id);

        $this->assertSame(2, VehicleOwnership::query()->where('vehicle_id', $vehicle->id)->count());
    }

    public function test_version_conflict_on_client_update(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create(['version' => 1]);

        $this->actingAs($user, 'sanctum')
            ->patchJson("/api/clients/{$client->id}", [
                'first_name' => 'Updated',
                'version' => 99,
            ])->assertStatus(409)
            ->assertJsonPath('code', 'version_conflict');
    }

    public function test_reminder_claim_is_atomic(): void
    {
        $vehicle = Vehicle::factory()->create();
        $schedule = ServiceSchedule::query()->create([
            'vehicle_id' => $vehicle->id,
            'next_due_on' => now()->addMonth()->toDateString(),
            'interval_months' => 12,
            'revision' => 1,
        ]);
        $delivery = ReminderDelivery::query()->create([
            'service_schedule_id' => $schedule->id,
            'vehicle_id' => $vehicle->id,
            'client_id' => $vehicle->client_id,
            'recipient_email' => 'a@example.com',
            'due_on' => now()->addWeek()->toDateString(),
            'scheduled_send_on' => now()->toDateString(),
            'status' => ReminderDeliveryStatus::Pending,
            'schedule_revision' => 1,
        ]);

        $service = app(ReminderDispatchService::class);
        $service->claimDueBatch(10);
        $delivery->refresh();
        $this->assertSame(ReminderDeliveryStatus::Claimed, $delivery->status);
    }

    public function test_create_developer_command_exists(): void
    {
        $this->artisan('mechfolio:create-developer')
            ->expectsQuestion('Developer name', 'Test Dev')
            ->expectsQuestion('Email address', 'cmd-dev@example.com')
            ->expectsQuestion('Password (min 12 characters)', 'LongPassword123!')
            ->expectsQuestion('Confirm password', 'LongPassword123!')
            ->assertSuccessful();

        $this->assertDatabaseHas('users', ['email' => 'cmd-dev@example.com', 'role' => 'developer']);
    }

    public function test_logout_with_session_auth_succeeds(): void
    {
        $user = User::factory()->create();

        // Cookie/SPA auth uses TransientToken — must not call delete() on it.
        $this->actingAs($user, 'sanctum')
            ->postJson('/api/auth/logout')
            ->assertOk()
            ->assertJsonPath('data.message', 'Logged out');
    }

    public function test_logout_with_api_token_revokes_token(): void
    {
        $user = User::factory()->create();
        $plain = $user->createToken('stress-device')->plainTextToken;

        $this->withHeader('Authorization', 'Bearer '.$plain)
            ->postJson('/api/auth/logout')
            ->assertOk();

        $this->assertDatabaseCount('personal_access_tokens', 0);
    }

    public function test_client_requires_email_or_phone(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/clients', [
                'first_name' => 'No',
                'surname' => 'Contact',
            ])->assertStatus(422);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/clients', [
                'first_name' => 'Phone',
                'surname' => 'Only',
                'phone' => '+356 11112222',
            ])->assertCreated();
    }

    public function test_duplicate_active_plate_returns_validation_error(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create();
        Vehicle::factory()->create([
            'client_id' => $client->id,
            'plate_display' => 'DUP 9',
            'plate_normalized' => 'DUP9',
        ]);

        $this->actingAs($user, 'sanctum')
            ->postJson('/api/vehicles', [
                'client_id' => $client->id,
                'plate' => 'dup-9',
                'make' => 'Ford',
                'model' => 'Focus',
            ])->assertStatus(422)
            ->assertJsonPath('errors.plate.0', 'This plate is already in use on an active vehicle.');
    }

    public function test_search_includes_active_job_and_service_fields(): void
    {
        $user = User::factory()->create();
        $client = Client::factory()->create();
        $vehicle = Vehicle::factory()->create([
            'client_id' => $client->id,
            'plate_display' => 'SRC 1',
            'plate_normalized' => 'SRC1',
            'odometer_value' => 12345,
        ]);
        ServiceSchedule::query()->create([
            'vehicle_id' => $vehicle->id,
            'next_due_on' => now()->addMonths(2)->toDateString(),
            'interval_months' => 12,
            'revision' => 1,
        ]);
        WorkJob::factory()->create([
            'vehicle_id' => $vehicle->id,
            'client_id' => $client->id,
            'status' => JobStatus::InProgress,
            'type' => JobType::Repair,
        ]);

        $this->actingAs($user, 'sanctum')
            ->getJson('/api/search?q=SRC')
            ->assertOk()
            ->assertJsonPath('data.vehicles.0.active_job.status', 'in_progress')
            ->assertJsonPath('data.vehicles.0.odometer_value', 12345)
            ->assertJsonPath('data.vehicles.0.next_service_status', 'upcoming');
    }
}
