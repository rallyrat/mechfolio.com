<?php

namespace Database\Factories;

use App\Models\Client;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Services\PlateNormalizer;
use Illuminate\Database\Eloquent\Factories\Factory;

/** @extends Factory<Vehicle> */
class VehicleFactory extends Factory
{
    protected $model = Vehicle::class;

    public function configure(): static
    {
        return $this->afterCreating(function (Vehicle $vehicle) {
            VehicleOwnership::query()->firstOrCreate(
                [
                    'vehicle_id' => $vehicle->id,
                    'client_id' => $vehicle->client_id,
                    'ended_at' => null,
                ],
                ['started_at' => now()],
            );
        });
    }

    public function definition(): array
    {
        $plate = strtoupper(fake()->bothify('???-###'));
        $normalizer = app(PlateNormalizer::class);

        return [
            'client_id' => Client::factory(),
            'plate_display' => $plate,
            'plate_normalized' => $normalizer->normalize($plate),
            'make' => fake()->randomElement(['Toyota', 'Volkswagen', 'Ford', 'BMW']),
            'model' => fake()->word(),
            'body_type' => fake()->randomElement(['Hatchback', 'Saloon', 'SUV']),
            'year' => (int) fake()->year(),
            'vin' => null,
            'odometer_value' => fake()->numberBetween(1000, 200000),
            'odometer_unit' => 'km',
            'version' => 1,
        ];
    }
}
