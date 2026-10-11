<?php

namespace Database\Factories;

use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Models\Client;
use App\Models\Vehicle;
use App\Models\WorkJob;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<WorkJob> */
class WorkJobFactory extends Factory
{
    protected $model = WorkJob::class;

    public function definition(): array
    {
        return [
            'vehicle_id' => Vehicle::factory(),
            'client_id' => Client::factory(),
            'type' => JobType::Service,
            'performed_on' => fake()->date(),
            'mileage' => fake()->numberBetween(1000, 200000),
            'mileage_unit' => 'km',
            'status' => JobStatus::Draft,
            'resets_service_schedule' => true,
            'version' => 1,
        ];
    }
}
