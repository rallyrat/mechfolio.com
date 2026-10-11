<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class GarageSettings extends Model
{
    use HasFactory;

    protected $fillable = [
        'garage_name', 'address', 'phone', 'email', 'reminder_copy_enabled', 'reminder_copy_email',
        'default_service_interval_months', 'reminder_lead_days', 'odometer_unit', 'vin_override_enabled', 'version',
    ];

    protected function casts(): array
    {
        return [
            'reminder_copy_enabled' => 'boolean',
            'vin_override_enabled' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return static::query()->firstOrCreate([], [
            'garage_name' => 'Mechfolio Workshop',
            'default_service_interval_months' => 12,
            'reminder_lead_days' => 30,
            'odometer_unit' => 'km',
        ]);
    }
}
