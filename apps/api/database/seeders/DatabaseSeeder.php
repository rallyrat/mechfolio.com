<?php

namespace Database\Seeders;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::query()->firstOrCreate(
            ['email' => 'developer@mechfolio.local'],
            [
                'name' => 'Developer',
                'password' => Hash::make('ChangeMeNow123!'),
                'role' => UserRole::Developer,
                'is_active' => true,
            ]
        );

        $this->call([
            GarageSettingsSeeder::class,
            ChecklistTemplateSeeder::class,
            DemoDataSeeder::class,
        ]);
    }
}
