<?php

namespace Tests\Feature;

use App\Enums\ChecklistItemStatus;
use App\Enums\ReminderDeliveryStatus;
use App\Models\Client;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Database\Seeders\ChecklistTemplateSeeder;
use Database\Seeders\GarageSettingsSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class JobTypeAndPagingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed([GarageSettingsSeeder::class, ChecklistTemplateSeeder::class]);
        $this->actingAs(User::factory()->create(), 'sanctum');
    }

    private function createJob(string $type): WorkJob
    {
        $id = $this->postJson('/api/work-jobs', [
            'vehicle_id' => Vehicle::factory()->create()->id,
            'type' => $type,
            'performed_on' => now()->toDateString(),
        ])->assertCreated()->json('data.id');

        return WorkJob::query()->findOrFail($id);
    }

    private function changeType(WorkJob $job, string $type): WorkJob
    {
        $this->patchJson("/api/work-jobs/{$job->id}", ['type' => $type, 'version' => $job->fresh()->version])->assertOk();

        return $job->fresh();
    }

    public static function otherTypes(): array
    {
        return [['repair'], ['inspection'], ['other']];
    }

    public function test_service_starts_with_the_template(): void
    {
        $job = $this->createJob('service');

        $this->assertGreaterThan(0, $job->checklistItems()->count());
        $this->assertTrue($job->resets_service_schedule);
    }

    #[DataProvider('otherTypes')]
    public function test_other_types_start_empty_and_can_be_completed(string $type): void
    {
        $job = $this->createJob($type);
        $this->assertSame(0, $job->checklistItems()->count());
        $this->assertFalse($job->resets_service_schedule);

        $this->postJson("/api/work-jobs/{$job->id}/checklist-items", ['label' => 'Replace wiper'])->assertCreated();
        $item = $job->checklistItems()->firstOrFail();
        $this->patchJson("/api/work-jobs/{$job->id}/checklist-items/{$item->id}", ['status' => 'completed'])->assertOk();
        $this->postJson("/api/work-jobs/{$job->id}/complete")->assertOk();
    }

    public function test_changing_to_service_adds_the_template_after_custom_tasks(): void
    {
        $job = $this->createJob('repair');
        $this->postJson("/api/work-jobs/{$job->id}/checklist-items", ['label' => 'Replace wiper'])->assertCreated();

        $job = $this->changeType($job, 'service');

        $this->assertSame('Replace wiper', $job->checklistItems()->first()->label);
        $this->assertGreaterThan(0, $job->checklistItems()->where('is_custom', false)->count());
        $this->assertTrue($job->resets_service_schedule);
    }

    public function test_leaving_service_keeps_recorded_work_and_going_back_restores_the_rest(): void
    {
        $job = $this->createJob('service');
        $all = $job->checklistItems()->count();
        [$done, $noted] = $job->checklistItems()->take(2)->get()->all();
        $done->update(['status' => ChecklistItemStatus::Completed]);
        $noted->update(['notes' => 'Ordered the part']);
        $this->postJson("/api/work-jobs/{$job->id}/checklist-items", ['label' => 'Replace wiper'])->assertCreated();

        $job = $this->changeType($job, 'repair');
        $this->assertEqualsCanonicalizing([$done->label, $noted->label, 'Replace wiper'], $job->checklistItems()->pluck('label')->all());
        $this->assertFalse($job->resets_service_schedule);

        $job = $this->changeType($job, 'service');
        $this->assertSame($all + 1, $job->checklistItems()->count());
        $this->assertSame(ChecklistItemStatus::Completed, $done->fresh()->status);
    }

    public function test_edits_that_keep_the_type_leave_the_checklist_alone(): void
    {
        // A repair from before the rule changed still carries the service tasks.
        $job = $this->createJob('service');
        $job->forceFill(['type' => 'repair'])->save();
        $count = $job->checklistItems()->count();

        $this->patchJson("/api/work-jobs/{$job->id}", ['type' => 'repair', 'notes' => 'Checked', 'version' => $job->fresh()->version])->assertOk();

        $this->assertSame($count, $job->checklistItems()->count());
    }

    public function test_a_type_change_can_set_the_schedule_choice_itself(): void
    {
        $job = $this->createJob('repair');
        $this->patchJson("/api/work-jobs/{$job->id}", [
            'type' => 'service', 'resets_service_schedule' => false, 'version' => $job->fresh()->version,
        ])->assertOk();

        $this->assertFalse($job->fresh()->resets_service_schedule);
    }

    public function test_pages_never_repeat_or_skip_records_that_sort_equally(): void
    {
        $client = Client::factory()->create();
        $today = now()->toDateString();
        Client::factory()->count(34)->create(['surname' => 'Borg', 'first_name' => 'Sam']);
        $vehicles = Vehicle::factory()->count(35)->create(['client_id' => $client->id]);
        foreach ($vehicles as $vehicle) {
            WorkJob::factory()->create(['vehicle_id' => $vehicle->id, 'client_id' => $client->id, 'performed_on' => $today]);
            $schedule = ServiceSchedule::query()->create([
                'vehicle_id' => $vehicle->id, 'next_due_on' => $today, 'interval_months' => 12, 'revision' => 1,
            ]);
            ReminderDelivery::query()->create([
                'service_schedule_id' => $schedule->id, 'schedule_revision' => 1, 'vehicle_id' => $vehicle->id,
                'client_id' => $client->id, 'recipient_email' => 'client@workshop.invalid', 'due_on' => $today,
                'scheduled_send_on' => $today, 'status' => ReminderDeliveryStatus::Pending,
            ]);
        }
        // Rewriting rows moves them in the table, which is what upsets an unstable order.
        WorkJob::query()->whereIn('id', WorkJob::query()->limit(12)->pluck('id'))->update(['notes' => 'moved']);

        foreach (['clients', 'vehicles', 'work-jobs', 'reminders'] as $list) {
            $first = $this->getJson("/api/{$list}?page=1")->assertOk();
            $ids = array_merge(array_column($first->json('data.data'), 'id'), array_column($this->getJson("/api/{$list}?page=2")->json('data.data'), 'id'));
            $this->assertSame(35, $first->json('data.total'), $list);
            $this->assertCount(35, array_unique($ids), $list);
        }

        $jobIds = array_column($this->getJson('/api/work-jobs?page=1')->json('data.data'), 'id');
        $sorted = $jobIds;
        rsort($sorted);
        $this->assertSame($sorted, $jobIds, 'Jobs on the same day are listed newest first.');
        $plates = array_column($this->getJson('/api/vehicles?page=1')->json('data.data'), 'plate_normalized');
        $sorted = $plates;
        sort($sorted);
        $this->assertSame($sorted, $plates, 'Vehicles are listed by plate.');
    }
}
