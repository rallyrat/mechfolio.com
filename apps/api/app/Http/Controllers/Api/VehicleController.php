<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Http\Controllers\Controller;
use App\Models\RecentVehicleOpen;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Services\PlateNormalizer;
use App\Services\ReminderDispatchService;
use App\Services\VinValidator;
use App\Support\ApiResponse;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class VehicleController extends Controller
{
    use ChecksVersion;

    public function __construct(
        private readonly PlateNormalizer $plates,
        private readonly VinValidator $vinValidator,
        private readonly ReminderDispatchService $reminders,
    ) {}

    public function index(Request $request)
    {
        $this->authorize('viewAny', Vehicle::class);
        $query = Vehicle::query()->with('client')->orderBy('plate_normalized')->orderBy('id');
        if ($request->filled('client_id')) {
            $query->where('client_id', $request->integer('client_id'));
        }
        if (! $request->boolean('include_archived')) {
            $query->active();
        }

        return ApiResponse::success($query->paginate(25));
    }

    public function store(Request $request)
    {
        $this->authorize('create', Vehicle::class);
        $validated = $request->validate([
            'client_id' => ['required', 'exists:clients,id'],
            'plate' => ['required', 'string', 'max:32'],
            'make' => ['required', 'string', 'max:255'],
            'model' => ['required', 'string', 'max:255'],
            'body_type' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vin' => ['nullable', 'string', 'max:32'],
            'odometer_value' => ['sometimes', 'integer', 'min:0'],
            'odometer_unit' => ['sometimes', 'in:km,mi'],
            'notes' => ['nullable', 'string'],
        ]);

        $settings = \App\Models\GarageSettings::current();
        if ($validated['vin'] ?? null) {
            $vinOk = $this->vinValidator->isValid($validated['vin']);
            if (! $vinOk && ! $settings->vin_override_enabled) {
                return ApiResponse::error('VIN is invalid.', ['vin' => ['Invalid VIN check digit.']], status: 422);
            }
        }

        $normalized = $this->plates->normalize($validated['plate']);
        if ($this->activePlateExists($normalized)) {
            return ApiResponse::error(
                'A vehicle with this plate already exists.',
                ['plate' => ['This plate is already in use on an active vehicle.']],
                status: 422,
            );
        }

        try {
            $vehicle = DB::transaction(function () use ($validated, $normalized) {
                $vehicle = Vehicle::query()->create([
                    'client_id' => $validated['client_id'],
                    'plate_display' => $this->plates->display($validated['plate']),
                    'plate_normalized' => $normalized,
                    'make' => $validated['make'],
                    'model' => $validated['model'],
                    'body_type' => $validated['body_type'] ?? null,
                    'year' => $validated['year'] ?? null,
                    'vin' => isset($validated['vin']) ? strtoupper($validated['vin']) : null,
                    'odometer_value' => $validated['odometer_value'] ?? 0,
                    'odometer_unit' => $validated['odometer_unit'] ?? 'km',
                    'notes' => $validated['notes'] ?? null,
                ]);

                VehicleOwnership::query()->create([
                    'vehicle_id' => $vehicle->id,
                    'client_id' => $vehicle->client_id,
                    'started_at' => now(),
                ]);

                return $vehicle;
            });
        } catch (UniqueConstraintViolationException) {
            return ApiResponse::error(
                'A vehicle with this plate already exists.',
                ['plate' => ['This plate is already in use on an active vehicle.']],
                status: 422,
            );
        }

        return ApiResponse::success($vehicle->load('client'), status: 201);
    }

    public function show(Vehicle $vehicle, Request $request)
    {
        $this->authorize('view', $vehicle);
        if ($request->user()) {
            RecentVehicleOpen::query()->updateOrCreate(
                ['user_id' => $request->user()->id, 'vehicle_id' => $vehicle->id],
                ['opened_at' => now()]
            );
        }

        return ApiResponse::success($vehicle->load(['client', 'serviceSchedule', 'workJobs']));
    }

    public function update(Request $request, Vehicle $vehicle)
    {
        $this->authorize('update', $vehicle);
        if ($response = $this->assertVersion($vehicle, $request->integer('version') ?: null)) {
            return $response;
        }

        $validated = $request->validate([
            'plate' => ['sometimes', 'string', 'max:32'],
            'make' => ['sometimes', 'string', 'max:255'],
            'model' => ['sometimes', 'string', 'max:255'],
            'body_type' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vin' => ['nullable', 'string', 'max:32'],
            'odometer_value' => ['sometimes', 'integer', 'min:0'],
            'odometer_unit' => ['sometimes', 'in:km,mi'],
            'notes' => ['nullable', 'string'],
            'version' => ['required', 'integer'],
        ]);

        if (isset($validated['plate'])) {
            $normalized = $this->plates->normalize($validated['plate']);
            if ($this->activePlateExists($normalized, $vehicle->id)) {
                return ApiResponse::error(
                    'A vehicle with this plate already exists.',
                    ['plate' => ['This plate is already in use on an active vehicle.']],
                    status: 422,
                );
            }
            $vehicle->plate_display = $this->plates->display($validated['plate']);
            $vehicle->plate_normalized = $normalized;
            unset($validated['plate']);
        }

        unset($validated['version']);
        $vehicle->fill($validated);
        $this->bumpVersion($vehicle);

        try {
            $vehicle->save();
        } catch (UniqueConstraintViolationException) {
            return ApiResponse::error(
                'A vehicle with this plate already exists.',
                ['plate' => ['This plate is already in use on an active vehicle.']],
                status: 422,
            );
        }

        return ApiResponse::success($vehicle->fresh());
    }

    private function activePlateExists(string $normalized, ?int $exceptId = null): bool
    {
        $query = Vehicle::query()->active()->where('plate_normalized', $normalized);
        if ($exceptId !== null) {
            $query->where('id', '!=', $exceptId);
        }

        return $query->exists();
    }

    public function transfer(Request $request, Vehicle $vehicle)
    {
        $this->authorize('transfer', $vehicle);
        $validated = $request->validate([
            'client_id' => ['required', 'exists:clients,id'],
            'version' => ['required', 'integer'],
        ]);
        if ($response = $this->assertVersion($vehicle, $validated['version'])) {
            return $response;
        }

        DB::transaction(function () use ($vehicle, $validated) {
            VehicleOwnership::query()
                ->where('vehicle_id', $vehicle->id)
                ->whereNull('ended_at')
                ->update(['ended_at' => now()]);

            $vehicle->client_id = $validated['client_id'];
            $this->bumpVersion($vehicle);
            $vehicle->save();

            VehicleOwnership::query()->create([
                'vehicle_id' => $vehicle->id,
                'client_id' => $validated['client_id'],
                'started_at' => now(),
            ]);

            $this->reminders->syncVehicle($vehicle->id);
        });

        return ApiResponse::success($vehicle->fresh()->load('client'));
    }
}
