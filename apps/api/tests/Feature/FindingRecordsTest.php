<?php

namespace Tests\Feature;

use App\Models\Client;
use App\Models\User;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Illuminate\Foundation\Testing\RefreshDatabase;
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class FindingRecordsTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->actingAs(User::factory()->create(), 'sanctum');
    }

    private function client(string $first, string $surname, ?string $phone = null): Client
    {
        return Client::factory()->create(['first_name' => $first, 'surname' => $surname, 'phone' => $phone, 'email' => fake()->unique()->numerify('c######@example.com')]);
    }

    private function car(Client $owner, string $plate, string $make = 'Toyota', string $model = 'Yaris'): Vehicle
    {
        return Vehicle::factory()->create([
            'client_id' => $owner->id, 'plate_display' => $plate, 'plate_normalized' => str_replace(' ', '', $plate), 'make' => $make, 'model' => $model, 'vin' => null,
        ]);
    }

    private function found(string $q): array
    {
        $data = $this->getJson('/api/search?q='.urlencode($q))->assertOk()->json('data');

        return [array_column($data['clients'], 'surname'), array_column($data['vehicles'], 'plate_display')];
    }

    public static function waysToTypeAClient(): array
    {
        return [
            'full name' => ['Maya Borg', 'Borg'],
            'surname first' => ['Borg Maya', 'Borg'],
            'part of each' => ['bor may', 'Borg'],
            'without the accents' => ['gorg zammit', 'Żammit'],
            'with the accents' => ['ĠORĠ ŻAMMIT', 'Żammit'],
            'with letters that have no plain form' => ['Ħażna', 'Ħażna'],
            'the plain letter instead' => ['hazna', 'Ħażna'],
            'straight apostrophe' => ["D'Amato", 'D’Amato'],
            'curly apostrophe' => ['d’amato', 'D’Amato'],
            'no apostrophe' => ['damato', 'D’Amato'],
            'national number' => ['07700900000', 'Borg'],
            'international number' => ['+447700900000', 'Borg'],
            'number with spaces' => ['7700 900 000', 'Borg'],
            'country code on a number saved without one' => ['+356 7912 3456', 'Żammit'],
            '00 instead of +' => ['0035679123456', 'Żammit'],
        ];
    }

    #[DataProvider('waysToTypeAClient')]
    public function test_a_client_is_found_however_they_are_typed(string $typed, string $surname): void
    {
        $this->client('Maya', 'Borg', '+44 7700 900000');
        $this->client('Ġorġ', 'Żammit', '7912 3456');
        $this->client('Clara', 'D’Amato', '2100 0001');
        $this->client('Rita', 'Ħażna', '2100 0002');

        $this->assertSame([$surname], $this->found($typed)[0]);
    }

    public function test_searching_an_owner_lists_their_vehicles(): void
    {
        $maya = $this->client('Maya', 'Borg', '+356 7912 3456');
        $this->car($maya, 'AAA 001');
        $this->car($maya, 'AAA 002', 'Ford', 'Fiesta');
        $this->car($this->client('Karl', 'Vella', '2100 0003'), 'AAA 003');

        foreach (['Maya Borg', 'borg', '79123456'] as $typed) {
            $this->assertSame(['AAA 001', 'AAA 002'], $this->found($typed)[1], $typed);
        }
        $this->assertSame(['AAA 002'], $this->found('Borg Fiesta')[1]);
    }

    public function test_make_and_model_are_found_together_and_the_exact_plate_comes_first(): void
    {
        $owner = $this->client('Karl', 'Vella');
        $this->car($owner, 'AAB 123');
        $this->car($owner, 'B 123', 'Ford', 'Fiesta');

        $this->assertSame(['AAB 123'], $this->found('Toyota Yaris')[1]);
        $this->assertSame(['AAB 123'], $this->found('yaris toy')[1]);
        $this->assertSame(['B 123', 'AAB 123'], $this->found('b-123')[1]);
        $this->assertSame([], $this->found('Toyota Fiesta')[1]);
    }

    public function test_search_symbols_are_not_wildcards(): void
    {
        $this->car($this->client('Marie', 'Marie-Calleja', '2100 0001'), 'AAA 001');

        foreach (['%', '_', '-', '\\', '%%', 'A%1', "'"] as $typed) {
            $this->assertSame([[], []], $this->found($typed), $typed);
        }
        $this->assertSame(['Marie-Calleja'], $this->found('Marie-Calleja')[0]);
    }

    public function test_search_says_when_there_are_more_than_it_shows(): void
    {
        foreach (range(1, 15) as $i) {
            $this->car($this->client('Same', 'Name', "2100 00{$i}"), sprintf('AAA %03d', $i));
        }
        $this->getJson('/api/search?q=AAA')->assertJsonCount(15, 'data.vehicles')->assertJsonPath('data.vehicles_has_more', false);
        $this->getJson('/api/search?q=Name')->assertJsonCount(15, 'data.clients')->assertJsonPath('data.clients_has_more', false);

        $this->car($this->client('Same', 'Name'), 'AAA 016');
        $this->getJson('/api/search?q=AAA')->assertJsonCount(15, 'data.vehicles')->assertJsonPath('data.vehicles_has_more', true);
        $this->getJson('/api/search?q=Name')->assertJsonCount(15, 'data.clients')->assertJsonPath('data.clients_has_more', true);
    }

    public function test_archived_records_stay_out_of_search(): void
    {
        $client = $this->client('Maya', 'Borg', '79123456');
        $client->forceFill(['archived_at' => now()])->save();

        $this->assertSame([], $this->found('79123456')[0]);
    }

    public function test_jobs_are_found_by_full_name_plate_and_vehicle(): void
    {
        $car = $this->car($this->client('Ġorġ', 'Żammit'), 'AAA 001');
        WorkJob::factory()->create(['vehicle_id' => $car->id, 'client_id' => $car->client_id]);
        WorkJob::factory()->create();

        foreach (['Gorg Zammit', 'zammit gorg', 'aaa001', 'AAA 001', 'Toyota Yaris Zammit'] as $typed) {
            $this->getJson('/api/work-jobs?q='.urlencode($typed))->assertJsonPath('data.total', 1);
        }
        $this->getJson('/api/work-jobs?q=%25')->assertJsonPath('data.total', 0);
        $this->getJson('/api/work-jobs?status=completed&q=zammit')->assertJsonPath('data.total', 0);
    }
}
