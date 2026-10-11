<?php

namespace Database\Seeders;

use App\Models\GarageSettings;
use Illuminate\Database\Seeder;

class GarageSettingsSeeder extends Seeder
{
    public function run(): void
    {
        GarageSettings::query()->firstOrCreate([], [
            'garage_name' => 'Mechfolio Workshop',
            'address' => '123 Industrial Estate, Malta',
            'phone' => '+356 2000 0000',
            'email' => 'workshop@mechfolio.local',
            'default_service_interval_months' => 12,
            'reminder_lead_days' => 30,
            'odometer_unit' => 'km',
        ]);
    }
}
