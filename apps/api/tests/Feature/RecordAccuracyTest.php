<?php

namespace Tests\Feature;

use App\Enums\JobStatus;
use App\Models\AuditEvent;
use App\Models\Client;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Database\Seeders\ChecklistTemplateSeeder;
use Database\Seeders\GarageSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Testing\TestResponse;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

/** The odometer and the next service follow the latest work by date, whatever order records are entered in. */
class RecordAccuracyTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([GarageSettingsSeeder::class, ChecklistTemplateSeeder::class]);
        $this->travelTo('2026-12-24 09:00:00');
        $this->actingAs(User::factory()->developer()->create(), 'sanctum');
    }

    private function vehicle(int $odometer = 50000, array $client = []): Vehicle
    {
        return Vehicle::factory()->create([
            'client_id' => Client::factory()->create($client + ['email' => 'owner@workshop.invalid'])->id,
            'odometer_value' => $odometer,
            'odometer_unit' => 'km',
        ]);
    }

    private function job(Vehicle $vehicle, array $values = []): int
    {
        return $this->postJson('/api/work-jobs', $values + [
            'vehicle_id' => $vehicle->id,
            'type' => 'repair',
            'performed_on' => '2026-12-24',
        ])->assertCreated()->json('data.id');
    }

    private function complete(int $job, array $values = []): TestResponse
    {
        return $this->postJson("/api/work-jobs/{$job}/complete", $values + [
            'acknowledge_unresolved' => true,
            'acknowledge_reason' => 'Not needed',
        ]);
    }

    private function completed(Vehicle $vehicle, array $values = []): int
    {
        $job = $this->job($vehicle, $values);
        $this->complete($job)->assertOk();

        return $job;
    }

    private function amend(int $job, array $values): TestResponse
    {
        return $this->postJson("/api/work-jobs/{$job}/amend", $values + ['reason' => 'Typing mistake']);
    }

    private function dueOn(): ?string
    {
        return ServiceSchedule::query()->sole()->next_due_on?->toDateString();
    }

    public function test_history_from_before_the_vehicle_was_added_keeps_the_odometer(): void
    {
        $vehicle = $this->vehicle(90000);

        $this->completed($vehicle, ['performed_on' => '2024-01-10', 'mileage' => 60000]);

        $this->assertSame(90000, $vehicle->fresh()->odometer_value);
    }

    public function test_old_job_can_set_the_odometer_of_a_vehicle_added_without_one(): void
    {
        $vehicle = $this->vehicle(0);

        $this->completed($vehicle, ['performed_on' => '2024-01-10', 'mileage' => 60000]);

        $this->assertSame(60000, $vehicle->fresh()->odometer_value);
    }

    public function test_newer_job_without_a_mileage_does_not_hide_an_older_reading(): void
    {
        $vehicle = $this->vehicle(50000);
        $this->completed($vehicle);

        $this->completed($vehicle, ['performed_on' => '2026-12-01', 'mileage' => 51000]);
        $this->assertSame(51000, $vehicle->fresh()->odometer_value);

        $this->completed($vehicle, ['performed_on' => '2026-11-01', 'mileage' => 49000]);
        $this->assertSame(51000, $vehicle->fresh()->odometer_value);
    }

    public function test_lower_reading_today_still_needs_a_reason(): void
    {
        $vehicle = $this->vehicle(500000);
        $job = $this->job($vehicle, ['mileage' => 50000]);

        $this->complete($job)->assertStatus(422);
        $this->complete($job, ['mileage_correction_reason' => 'Extra zero'])->assertOk();

        $this->assertSame(50000, $vehicle->fresh()->odometer_value);
    }

    public function test_amending_an_old_job_keeps_the_odometer(): void
    {
        $vehicle = $this->vehicle(40000);
        $old = $this->completed($vehicle, ['performed_on' => '2026-12-01', 'mileage' => 50000]);
        $this->completed($vehicle, ['mileage' => 90000]);

        $this->amend($old, ['mileage' => 51000])->assertOk();
        $this->assertSame(90000, $vehicle->fresh()->odometer_value);

        $this->amend($old, ['mileage' => 95000])->assertStatus(422);
        $this->assertSame(51000, WorkJob::query()->find($old)->mileage);
    }

    public function test_the_odometer_follows_an_amendment_of_the_latest_job(): void
    {
        $vehicle = $this->vehicle(40000);
        $job = $this->completed($vehicle, ['mileage' => 50000]);

        $this->amend($job, ['mileage' => 52000])->assertOk();
        $this->assertSame(52000, $vehicle->fresh()->odometer_value);

        $this->amend($job, ['mileage' => 51500])->assertOk();
        $this->assertSame(51500, $vehicle->fresh()->odometer_value);
    }

    public function test_amending_notes_leaves_an_odometer_corrected_by_hand(): void
    {
        $vehicle = $this->vehicle(40000);
        $job = $this->completed($vehicle, ['mileage' => 500000]);
        $this->patchJson("/api/vehicles/{$vehicle->id}", ['odometer_value' => 50000, 'version' => $vehicle->fresh()->version])->assertOk();

        $this->amend($job, ['notes' => 'Checked again'])->assertOk();

        $this->assertSame(50000, $vehicle->fresh()->odometer_value);
    }

    public function test_a_vehicle_form_opened_before_a_job_was_completed_conflicts(): void
    {
        $vehicle = $this->vehicle(50000);
        $version = $vehicle->fresh()->version;
        $this->completed($vehicle, ['mileage' => 55000]);

        $this->patchJson("/api/vehicles/{$vehicle->id}", ['notes' => 'New tyres', 'odometer_value' => 50000, 'version' => $version])
            ->assertStatus(409);

        $this->assertSame(55000, $vehicle->fresh()->odometer_value);
    }

    public function test_a_job_that_leaves_the_odometer_alone_does_not_cause_a_conflict(): void
    {
        $vehicle = $this->vehicle(50000);
        $version = $vehicle->fresh()->version;
        $this->completed($vehicle);

        $this->patchJson("/api/vehicles/{$vehicle->id}", ['notes' => 'New tyres', 'version' => $version])->assertOk();
    }

    public function test_future_work_can_be_planned_but_not_completed(): void
    {
        $vehicle = $this->vehicle();
        $job = $this->job($vehicle, ['performed_on' => '2026-12-25', 'mileage' => 50100]);

        $this->complete($job)->assertStatus(422)
            ->assertJsonPath('message', 'The job’s date, 25/12/2026, is in the future. Change the date before completing it.');
        $this->assertSame(JobStatus::Draft, WorkJob::query()->find($job)->status);

        $this->completed($vehicle, ['mileage' => 50500]);
    }

    public function test_today_is_the_garages_day(): void
    {
        $job = $this->job($this->vehicle(), ['performed_on' => '2026-12-25']);
        // 25 December has begun in Malta, not yet in UTC.
        $this->travelTo('2026-12-24 23:30:00');

        $this->complete($job)->assertOk();
    }

    public function test_a_job_cannot_be_amended_into_the_future(): void
    {
        $job = $this->completed($this->vehicle());

        $this->amend($job, ['performed_on' => '2027-12-24'])->assertStatus(422);
    }

    public function test_an_older_service_entered_later_keeps_the_next_service(): void
    {
        $vehicle = $this->vehicle();
        $this->completed($vehicle, ['type' => 'service', 'performed_on' => '2026-12-10']);
        $this->completed($vehicle, ['type' => 'service', 'performed_on' => '2025-03-05']);

        $this->assertSame('2027-12-10', $this->dueOn());
        $this->assertSame(1, ReminderDelivery::query()->count());
    }

    public function test_amending_a_service_date_moves_the_next_service(): void
    {
        $vehicle = $this->vehicle();
        $first = $this->completed($vehicle, ['type' => 'service', 'performed_on' => '2026-10-01']);
        $second = $this->completed($vehicle, ['type' => 'service', 'performed_on' => '2026-12-10']);

        $this->amend($second, ['performed_on' => '2026-11-10'])->assertOk();
        $this->assertSame('2027-11-10', $this->dueOn());
        $revision = ServiceSchedule::query()->sole()->revision;
        $this->assertTrue(ReminderDelivery::query()->where('schedule_revision', $revision)->whereDate('due_on', '2027-11-10')->exists());

        // Now the first one is the latest.
        $this->amend($first, ['performed_on' => '2026-12-01'])->assertOk();
        $this->assertSame('2027-12-01', $this->dueOn());
        $this->assertSame(2, AuditEvent::query()->where('action', 'work_job.amended')->count());
    }

    public function test_a_next_service_already_past_is_listed_but_not_emailed(): void
    {
        $this->completed($this->vehicle(), ['type' => 'service', 'performed_on' => '2024-06-01']);

        $this->assertSame('2025-06-01', $this->dueOn());
        $this->assertSame(0, ReminderDelivery::query()->count());
        $this->getJson('/api/service-schedules')->assertOk()->assertJsonPath('data.total', 1);
    }

    public static function clientsWithoutEmails(): array
    {
        return [
            'no email' => [['email' => null, 'phone' => '79000000']],
            'opted out' => [['service_email_preference' => 'disabled']],
        ];
    }

    #[DataProvider('clientsWithoutEmails')]
    public function test_services_due_include_clients_who_get_no_email(array $client): void
    {
        $vehicle = $this->vehicle(50000, $client);
        $this->completed($vehicle, ['type' => 'service', 'performed_on' => '2025-10-01']);

        $this->getJson('/api/service-schedules')->assertOk()
            ->assertJsonPath('data.data.0.vehicle.id', $vehicle->id)
            ->assertJsonPath('data.data.0.vehicle.client.id', $vehicle->client_id);
    }

    public function test_services_due_are_soonest_first_and_leave_out_archived_records(): void
    {
        $make = function (string $performedOn): Vehicle {
            $vehicle = $this->vehicle();
            $this->completed($vehicle, ['type' => 'service', 'performed_on' => $performedOn]);

            return $vehicle;
        };
        $later = $make('2026-12-20');
        $overdue = $make('2025-10-01');
        $make('2025-09-01')->update(['archived_at' => now()]);
        $make('2025-08-01')->client->update(['archived_at' => now()]);

        $this->assertSame([$overdue->id, $later->id], $this->getJson('/api/service-schedules')->assertOk()->json('data.data.*.vehicle_id'));
        $this->assertSame([$overdue->id], $this->getJson('/api/service-schedules?due_before=2026-12-24')->assertOk()->json('data.data.*.vehicle_id'));
        $this->getJson('/api/service-schedules?due_before=soon')->assertStatus(422);
    }
}
