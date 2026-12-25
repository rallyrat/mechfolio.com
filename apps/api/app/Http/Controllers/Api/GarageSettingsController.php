<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Http\Controllers\Controller;
use App\Models\GarageSettings;
use App\Services\ReminderDispatchService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class GarageSettingsController extends Controller
{
    use ChecksVersion;

    public function __construct(private readonly ReminderDispatchService $reminders) {}

    public function show()
    {
        $settings = GarageSettings::current();
        $this->authorize('view', $settings);

        return $this->respond($settings);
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
        DB::transaction(function () use ($settings) {
            $noticeChanged = $settings->isDirty('reminder_lead_days');
            $settings->save();
            if ($noticeChanged) {
                $this->reminders->reschedulePending((int) $settings->reminder_lead_days);
            }
        });

        return $this->respond($settings->fresh());
    }

    /** Sending is switched on in the server's configuration, not here, but the app has to say so. */
    private function respond(GarageSettings $settings)
    {
        return ApiResponse::success($settings->toArray() + [
            'reminders_send_enabled' => ReminderDispatchService::sendingEnabled(),
        ]);
    }
}
