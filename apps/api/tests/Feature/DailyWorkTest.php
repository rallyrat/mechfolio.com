<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\CreateRequest;
use App\Models\JobPart;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DailyWorkTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-24 09:00:00');
        $this->user = User::factory()->create(['name' => 'Ella Mechanic']);
        $this->actingAs($this->user, 'sanctum');
    }

    private function carDue(string $date, array $reminder = [], array $client = []): Vehicle
    {
        $vehicle = Vehicle::factory()->create(['client_id' => Client::factory()->create($client)->id]);
        $schedule = ServiceSchedule::query()->create(['vehicle_id' => $vehicle->id, 'interval_months' => 12, 'next_due_on' => $date, 'revision' => 1]);
        if ($reminder) {
            ReminderDelivery::query()->create($reminder + [
                'service_schedule_id' => $schedule->id, 'schedule_revision' => 1, 'vehicle_id' => $vehicle->id, 'client_id' => $vehicle->client_id,
                'recipient_email' => 'someone@example.com', 'due_on' => $date, 'scheduled_send_on' => $date,
            ]);
        }

        return $vehicle;
    }

    private function newClient(array $with = [], ?string $key = null)
    {
        return $this->postJson('/api/clients', $with + ['first_name' => 'Ann', 'surname' => 'Vella', 'phone' => '7912 3456'], $key ? ['Idempotency-Key' => $key] : []);
    }

    private function newVehicle(string $plate, ?string $vin, array $with = [], ?string $key = null)
    {
        return $this->postJson('/api/vehicles', $with + [
            'client_id' => Client::factory()->create()->id, 'plate' => $plate, 'make' => 'VW', 'model' => 'Golf', 'vin' => $vin,
        ], $key ? ['Idempotency-Key' => $key] : []);
    }

    // Reminders

    public function test_reminder_lists_are_counted_and_sorted_over_all_pages(): void
    {
        foreach (range(1, 60) as $i) {
            $this->carDue(now()->addDays(61 - $i)->toDateString(), ['status' => 'pending']);
        }
        foreach (range(1, 30) as $i) {
            $this->carDue(now()->addDays(100 - $i)->toDateString(), ['status' => $i % 2 ? 'needs_attention' : 'failed']);
        }
        $this->carDue('2027-03-01', ['status' => 'failed', 'next_attempt_at' => now()->addHour()]);
        $this->carDue('2027-03-02', ['status' => 'accepted']);
        $this->carDue('2027-03-03', ['status' => 'cancelled']);
        $this->carDue('2026-12-20', ['status' => 'needs_attention']);

        $counts = ['upcoming' => 61, 'overdue' => 1, 'needs_attention' => 30, 'closed' => 2];
        $upcoming = $this->getJson('/api/reminders?bucket=upcoming')->assertOk()->assertJsonPath('meta.counts', $counts)->assertJsonPath('data.total', 61);
        $this->assertStringStartsWith('2026-12-25', $upcoming->json('data.data.0.due_on'));
        $attention = $this->getJson('/api/reminders?bucket=needs_attention')->assertJsonPath('data.total', 30);
        $this->assertStringStartsWith(now()->addDays(70)->toDateString(), $attention->json('data.data.0.due_on'));
        $this->getJson('/api/reminders?bucket=closed')->assertJsonPath('data.total', 2);
        $this->getJson('/api/reminders?bucket=everything')->assertStatus(422);
    }

    public function test_every_vehicle_past_its_service_date_is_overdue_whatever_became_of_the_email(): void
    {
        $expected = [];
        foreach (['pending', 'needs_attention', 'failed', 'accepted', 'cancelled'] as $i => $status) {
            $expected[] = $this->carDue("2026-12-1{$i}", ['status' => $status])->id;
        }
        $expected[] = $this->carDue('2026-12-23', client: ['email' => null])->id;
        $this->carDue('2026-12-24', ['status' => 'pending']);
        $this->carDue('2026-12-01', client: ['archived_at' => now()]);

        $list = $this->getJson('/api/service-schedules?overdue=1')->assertOk()->assertJsonPath('data.total', 6);
        $this->assertSame($expected, $list->json('data.data.*.vehicle_id'));
        $list->assertJsonPath('data.data.3.latest_reminder.status', 'accepted')->assertJsonPath('data.data.5.latest_reminder', null);
        $this->getJson('/api/reminders?bucket=upcoming')->assertJsonPath('data.total', 1)->assertJsonPath('meta.counts.overdue', 6)->assertJsonPath('meta.counts.needs_attention', 0);
    }

    public function test_a_vehicle_page_gets_its_own_reminders(): void
    {
        foreach (range(1, 30) as $i) {
            $this->carDue('2027-06-01', ['status' => 'pending']);
        }
        $mine = $this->carDue('2027-01-01', ['status' => 'pending']);

        $this->getJson("/api/reminders?vehicle_id={$mine->id}")->assertJsonPath('data.total', 1)->assertJsonPath('data.data.0.vehicle_id', $mine->id);
    }

    // Jobs and clients

    public function test_a_job_can_start_in_progress(): void
    {
        $body = ['vehicle_id' => Vehicle::factory()->create()->id, 'type' => 'service', 'performed_on' => '2026-12-24'];

        $this->postJson('/api/work-jobs', $body + ['status' => 'in_progress'])->assertCreated()->assertJsonPath('data.status', 'in_progress');
        $this->postJson('/api/work-jobs', $body)->assertCreated()->assertJsonPath('data.status', 'draft');
        foreach (['completed', 'cancelled'] as $status) {
            $this->postJson('/api/work-jobs', $body + ['status' => $status])->assertStatus(422);
        }
    }

    public function test_past_jobs_say_what_was_done_without_sending_everything(): void
    {
        $vehicle = Vehicle::factory()->create();
        $job = fn (array $with) => WorkJob::factory()->create($with + ['vehicle_id' => $vehicle->id, 'client_id' => $vehicle->client_id, 'status' => 'completed']);
        $repair = $job(['performed_on' => '2026-05-01', 'reported_issue' => "Brakes squeal\nWorse when cold", 'notes' => 'Long story']);
        foreach (['Front pads' => 1, 'Brake disc' => 2, 'Clips' => 4, 'Grease' => 0.5, 'Bolt' => 1] as $part => $quantity) {
            JobPart::query()->create(['work_job_id' => $repair->id, 'description' => $part, 'quantity' => $quantity]);
        }
        $service = $job(['performed_on' => '2026-04-01', 'notes' => "\nOil and filters.\nNext time: belts."]);
        $bare = $job(['performed_on' => '2026-03-01']);

        $expected = [$repair->id => 'Brakes squeal · Front pads, 2 × Brake disc, 4 × Clips and 2 more', $service->id => 'Oil and filters.', $bare->id => null];
        $shown = $this->getJson("/api/vehicles/{$vehicle->id}")->assertOk()->assertJsonMissingPath('data.work_jobs.0.notes')->json('data.work_jobs');
        $this->assertEquals($expected, array_column($shown, 'summary', 'id'));
        $listed = $this->getJson("/api/work-jobs?vehicle_id={$vehicle->id}")->assertJsonMissingPath('data.data.0.parts')->json('data.data');
        $this->assertSame($expected, array_column($listed, 'summary', 'id'));
    }

    public function test_a_client_page_shows_when_each_vehicle_is_due(): void
    {
        $late = $this->carDue('2026-12-01');
        $new = Vehicle::factory()->create(['client_id' => $late->client_id]);

        $vehicles = collect($this->getJson("/api/clients/{$late->client_id}")->assertOk()->json('data.vehicles'))->keyBy('id');
        $this->assertSame('overdue', $vehicles[$late->id]['next_service_status']);
        $this->assertStringStartsWith('2026-12-01', $vehicles[$late->id]['service_schedule']['next_due_on']);
        $this->assertSame('none', $vehicles[$new->id]['next_service_status']);
    }

    public function test_a_finished_job_says_why_tasks_were_left(): void
    {
        $vehicle = Vehicle::factory()->create(['odometer_value' => 100]);
        $job = $this->postJson('/api/work-jobs', ['vehicle_id' => $vehicle->id, 'type' => 'repair', 'performed_on' => '2026-12-24', 'mileage' => 100, 'mileage_unit' => 'km'])->json('data.id');
        $this->postJson("/api/work-jobs/{$job}/checklist-items", ['label' => 'Brakes'])->assertCreated();
        $this->getJson("/api/work-jobs/{$job}")->assertJsonPath('data.checklist_acknowledgement', null);
        $this->postJson("/api/work-jobs/{$job}/complete", ['acknowledge_unresolved' => true, 'acknowledge_reason' => 'Waiting for parts'])->assertOk();

        $this->getJson("/api/work-jobs/{$job}")->assertOk()
            ->assertJsonPath('data.checklist_acknowledgement.reason', 'Waiting for parts')
            ->assertJsonPath('data.checklist_acknowledgement.by', 'Ella Mechanic')
            ->assertJsonPath('data.vehicle.id', $vehicle->id);
    }

    // VINs

    public function test_the_same_vin_rule_applies_when_adding_and_editing(): void
    {
        $id = $this->newVehicle('VIN 001', 'wvwzzz1kz aw000001')->assertCreated()->assertJsonMissingPath('meta')->assertJsonPath('data.vin', 'WVWZZZ1KZAW000001')->json('data.id');

        foreach (['ABC', 'WVWZZZ1KZAW00000I', 'WVWZZZ1KZAW0000011'] as $bad) {
            $this->newVehicle('VIN 002', $bad)->assertStatus(422)->assertJsonValidationErrors('vin');
            $this->patchJson("/api/vehicles/{$id}", ['vin' => $bad, 'version' => 1])->assertStatus(422)->assertJsonValidationErrors('vin');
        }
        $this->patchJson("/api/vehicles/{$id}", ['vin' => null, 'version' => 1])->assertOk()->assertJsonPath('data.vin', null);
    }

    public function test_a_wrong_check_digit_only_warns_and_only_where_makers_must_use_it(): void
    {
        $id = $this->newVehicle('VIN 001', '1HGCM82633A004353')->assertCreated()->assertJsonPath('meta.vin_warning', 'Check the VIN: its check digit doesn’t match.')->json('data.id');
        $this->patchJson("/api/vehicles/{$id}", ['vin' => '1HGCM82633A004352', 'version' => 1])->assertOk()->assertJsonMissingPath('meta');
        $this->patchJson("/api/vehicles/{$id}", ['vin' => '1HGCM82633A004353', 'version' => 2])->assertOk()->assertJsonPath('meta.vin_warning', 'Check the VIN: its check digit doesn’t match.');
    }

    public function test_an_old_vin_does_not_block_other_edits(): void
    {
        $vehicle = Vehicle::factory()->create(['vin' => 'ABC', 'version' => 1]);

        $this->patchJson("/api/vehicles/{$vehicle->id}", ['vin' => 'abc', 'make' => 'Kia', 'version' => 1])->assertOk()->assertJsonPath('data.make', 'Kia');
    }

    // Duplicates and repeated requests

    public function test_a_client_with_known_contact_details_is_pointed_out_but_can_be_saved(): void
    {
        $first = $this->newClient(['email' => 'Ann@example.com'])->assertCreated()->json('data.id');

        foreach ([['phone' => '+356 79123456'], ['phone' => '0035679123456'], ['phone' => '79123456'], ['phone' => null, 'email' => 'ann@EXAMPLE.com']] as $same) {
            $this->newClient($same)->assertStatus(422)->assertJsonPath('code', 'possible_duplicate')->assertJsonPath('matches.0.id', $first)->assertJsonCount(1, 'matches');
        }
        $this->assertSame(1, Client::query()->count());
        $this->newClient(['phone' => '7912 3457'])->assertCreated();
        $this->newClient(['accept_duplicate' => true])->assertCreated();
    }

    public function test_a_vin_that_is_already_saved_is_pointed_out_but_can_be_saved(): void
    {
        $first = $this->newVehicle('VIN 001', '1HGCM82633A004352')->assertCreated()->json('data.id');

        $this->newVehicle('VIN 002', '1hgcm82633a004352')->assertStatus(422)->assertJsonPath('code', 'possible_duplicate')
            ->assertJsonPath('matches.0.id', $first)->assertJsonPath('message', 'There’s already a vehicle with this VIN.');
        $this->newVehicle('VIN 002', '1HGCM82633A004352', ['accept_duplicate' => true])->assertCreated();
        $this->newVehicle('VIN 003', null)->assertCreated();
        $this->newVehicle('VIN 004', null)->assertCreated();
    }

    public function test_the_same_request_sent_twice_creates_one_record(): void
    {
        $id = $this->newClient(key: 'form-1')->assertCreated()->json('data.id');
        $this->newClient(key: 'form-1')->assertCreated()->assertJsonPath('data.id', $id);
        $this->assertSame(1, Client::query()->count());

        $owner = ['client_id' => $id];
        $car = $this->newVehicle('KEY 001', null, $owner, 'form-1')->assertCreated()->json('data.id');
        $this->newVehicle('KEY 001', null, $owner, 'form-1')->assertCreated()->assertJsonPath('data.id', $car)->assertJsonPath('data.client.id', $id);
        $this->newVehicle('KEY 001', null, $owner, 'form-2')->assertStatus(422)->assertJsonValidationErrors('plate');

        $job = fn (string $key) => $this->postJson('/api/work-jobs', ['vehicle_id' => $car, 'type' => 'service', 'performed_on' => '2026-12-24'], ['Idempotency-Key' => $key])->assertCreated()->json('data.id');
        $this->assertSame($job('a'), $job('a'));
        $this->assertNotSame($job('a'), $job('b'));

        $this->actingAs(User::factory()->create(), 'sanctum');
        $this->newClient(['accept_duplicate' => true], 'form-1')->assertCreated();
        $this->assertNotSame($id, Client::query()->max('id'));
    }

    public function test_a_refused_request_can_be_corrected_and_old_keys_are_cleaned_up(): void
    {
        $this->newClient();
        $this->newClient(key: 'form')->assertStatus(422);
        $this->newClient(['accept_duplicate' => true], 'form')->assertCreated();
        $this->assertSame(1, CreateRequest::query()->count());

        $this->travel(8)->days();
        $this->artisan('model:prune', ['--model' => [CreateRequest::class]])->assertSuccessful();
        $this->assertSame(0, CreateRequest::query()->count());
    }
}
