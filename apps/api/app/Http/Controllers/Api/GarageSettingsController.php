<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Http\Controllers\Controller;
use App\Models\GarageSettings;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class GarageSettingsController extends Controller
{
    use ChecksVersion;

    public function show()
    {
        $settings = GarageSettings::current();
        $this->authorize('view', $settings);

        return ApiResponse::success($settings);
    }

    public function update(Request $request)
    {
        $settings = GarageSettings::current();
        $this->authorize('update', $settings);
        if ($response = $this->assertVersion($settings, $request->integer('version') ?: null)) {
            return $response;
        }

        $validated = $request->validate([
            'garage_name' => ['sometimes', 'string', 'max:255'],
            'address' => ['nullable', 'string'],
            'phone' => ['nullable', 'string', 'max:64'],
            'email' => ['nullable', 'email'],
            'reminder_copy_enabled' => ['sometimes', 'boolean'],
            'reminder_copy_email' => ['nullable', 'email'],
            'default_service_interval_months' => ['sometimes', 'integer', 'min:1', 'max:60'],
            'reminder_lead_days' => ['sometimes', 'integer', 'min:0', 'max:180'],
            'odometer_unit' => ['sometimes', 'in:km,mi'],
            'vin_override_enabled' => ['sometimes', 'boolean'],
            'version' => ['required', 'integer'],
        ]);

        unset($validated['version']);
        $settings->fill($validated);
        $this->bumpVersion($settings);
        $settings->save();

        return ApiResponse::success($settings->fresh());
    }
}
