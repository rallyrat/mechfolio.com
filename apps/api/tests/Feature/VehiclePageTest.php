<?php

namespace Tests\Feature;

use App\Models\Attachment;
use App\Models\Client;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Models\WorkJob;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class VehiclePageTest extends TestCase
{
    use RefreshDatabase;

    private User $user;

    protected function setUp(): void
    {
        parent::setUp();
        $this->travelTo('2026-12-24 09:00:00');
        $this->user = User::factory()->create(['is_active' => true]);
        $this->actingAs($this->user, 'sanctum');
    }

    private function job(Vehicle $vehicle, array $with = []): WorkJob
    {
        return WorkJob::factory()->create($with + ['vehicle_id' => $vehicle->id, 'client_id' => $vehicle->client_id, 'status' => 'completed']);
    }

    private function fileOn(Vehicle|WorkJob $record, string $name): Attachment
    {
        return Attachment::query()->create([
            'attachable_type' => $record->getMorphClass(), 'attachable_id' => $record->id, 'category' => 'work_photo',
            'disk' => 'private', 'path' => "x/{$name}", 'original_name' => $name, 'mime' => 'image/png', 'size' => 10, 'uploaded_by' => $this->user->id,
        ]);
    }

    public function test_a_vehicle_with_many_jobs_sends_every_open_job_and_only_the_latest_past_ones(): void
    {
        $vehicle = Vehicle::factory()->create();
        $draft = $this->job($vehicle, ['status' => 'draft', 'performed_on' => '2020-01-01']);
        $running = $this->job($vehicle, ['status' => 'in_progress', 'performed_on' => '2020-01-02']);
        for ($i = 1; $i <= 60; $i++) {
            $past[] = $this->job($vehicle, [
                'performed_on' => now()->subDays(100 - $i)->toDateString(),
                'status' => $i % 10 ? 'completed' : 'cancelled',
                'reported_issue' => str_repeat('Long story. ', 400),
                'notes' => str_repeat('More. ', 400),
            ])->id;
        }

        $response = $this->getJson("/api/vehicles/{$vehicle->id}")->assertOk()->assertJsonPath('data.past_job_count', 60);
        $this->assertSame(
            [$running->id, $draft->id, ...array_slice(array_reverse($past), 0, 5)],
            array_column($response->json('data.work_jobs'), 'id'),
        );
        $this->assertStringStartsWith('Long story.', $response->json('data.work_jobs.2.summary'));
        $response->assertJsonMissingPath('data.work_jobs.2.reported_issue');
        $this->assertLessThan(20 * 1024, strlen($response->getContent()));
    }

    public function test_a_transferred_vehicle_names_its_owners_without_their_contact_details(): void
    {
        $vehicle = Vehicle::factory()->create();
        $first = $vehicle->client;
        VehicleOwnership::query()->where('vehicle_id', $vehicle->id)->update(['started_at' => '2024-03-01 10:00:00']);
        $second = Client::factory()->create();
        $this->postJson("/api/vehicles/{$vehicle->id}/transfer", ['client_id' => $second->id, 'version' => 1])->assertOk();

        $owners = $this->getJson("/api/vehicles/{$vehicle->id}")->assertOk()->json('data.ownerships');
        $this->assertSame([$second->id, $first->id], array_column(array_column($owners, 'client'), 'id'));
        $this->assertSame(['id', 'first_name', 'surname'], array_keys($owners[1]['client']));
        $this->assertNull($owners[0]['ended_at']);
        $this->assertStringStartsWith('2024-03-01', $owners[1]['started_at']);
        $this->assertStringStartsWith('2026-12-24', $owners[1]['ended_at']);
    }

    public function test_a_plate_in_use_leads_to_the_vehicle_that_has_it(): void
    {
        $taken = Vehicle::factory()->create(['plate_display' => 'TST 101', 'plate_normalized' => 'TST101']);
        $other = Vehicle::factory()->create();
        $expected = [['id' => $taken->id, 'plate_display' => 'TST 101']];

        $this->postJson('/api/vehicles', ['client_id' => $other->client_id, 'plate' => 'tst-101', 'make' => 'Fiat', 'model' => 'Panda'])
            ->assertStatus(422)
            ->assertJsonPath('code', 'plate_taken')
            ->assertJsonPath('matches', $expected)
            ->assertJsonValidationErrors('plate');
        $this->patchJson("/api/vehicles/{$other->id}", ['plate' => 'TST101', 'version' => 1])
            ->assertStatus(422)
            ->assertJsonPath('matches', $expected);
    }

    public function test_files_on_a_vehicles_jobs_are_listed_with_their_job(): void
    {
        $vehicle = Vehicle::factory()->create();
        $job = $this->job($vehicle, ['type' => 'repair', 'performed_on' => '2026-05-01']);
        $older = $this->fileOn($job, 'before.png');
        $newer = $this->fileOn($this->job($vehicle), 'after.png');
        $this->fileOn($vehicle, 'logbook.png');
        $this->fileOn($this->job(Vehicle::factory()->create()), 'other-car.png');

        $response = $this->getJson("/api/vehicles/{$vehicle->id}/job-files")->assertOk()->assertJsonPath('data.total', 2);
        $this->assertSame([$newer->id, $older->id], array_column($response->json('data.data'), 'id'));
        $response->assertJsonPath('data.data.1.job.id', $job->id)
            ->assertJsonPath('data.data.1.job.type', 'repair')
            ->assertJsonMissingPath('data.data.1.path');
        $this->getJson('/api/vehicles/abc/job-files')->assertNotFound();
    }

    public function test_job_files_need_a_sign_in(): void
    {
        $vehicle = Vehicle::factory()->create();
        $this->app['auth']->forgetGuards();
        $this->getJson("/api/vehicles/{$vehicle->id}/job-files")->assertUnauthorized();
    }
}
