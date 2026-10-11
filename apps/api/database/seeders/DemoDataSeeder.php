<?php

namespace Database\Seeders;

use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Models\Client;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Models\WorkJob;
use Illuminate\Database\Seeder;

class DemoDataSeeder extends Seeder
{
    public function run(): void
    {
        $client = Client::query()->firstOrCreate(
            ['email' => 'maria.camilleri@example.com'],
            [
                'first_name' => 'Maria',
                'surname' => 'Camilleri',
                'phone' => '+356 7999 0001',
                'address' => '12 Triq il-Kbira, Mosta',
                'service_email_preference' => 'enabled',
            ],
        );

        $vehicle = Vehicle::query()->firstOrCreate(
            ['plate_normalized' => 'ABC123', 'archived_at' => null],
            [
                'client_id' => $client->id,
                'plate_display' => 'ABC-123',
                'make' => 'Toyota',
                'model' => 'Yaris',
                'body_type' => 'Hatchback',
                'year' => 2019,
                'odometer_value' => 45000,
                'odometer_unit' => 'km',
            ],
        );

        VehicleOwnership::query()->firstOrCreate(
            [
                'vehicle_id' => $vehicle->id,
                'client_id' => $client->id,
                'ended_at' => null,
            ],
            ['started_at' => now()->subYears(2)],
        );

        WorkJob::query()->firstOrCreate(
            [
                'vehicle_id' => $vehicle->id,
                'performed_on' => now()->subMonths(2)->toDateString(),
                'type' => JobType::Service,
            ],
            [
                'client_id' => $client->id,
                'mileage' => 44000,
                'mileage_unit' => 'km',
                'status' => JobStatus::Draft,
                'resets_service_schedule' => true,
                'reported_issue' => 'Annual service',
            ],
        );

        $secondClient = Client::query()->firstOrCreate(
            ['email' => 'joseph.borg@example.com'],
            [
                'first_name' => 'Joseph',
                'surname' => 'Borg',
                'phone' => '+356 7900 1122',
                'address' => '5 Triq San Pawl, Valletta',
            ],
        );

        Vehicle::query()->firstOrCreate(
            ['plate_normalized' => 'XYZ987', 'archived_at' => null],
            [
                'client_id' => $secondClient->id,
                'plate_display' => 'XYZ 987',
                'make' => 'Volkswagen',
                'model' => 'Golf',
                'body_type' => 'Hatchback',
                'year' => 2016,
                'odometer_value' => 98200,
                'odometer_unit' => 'km',
            ],
        );
    }
}
