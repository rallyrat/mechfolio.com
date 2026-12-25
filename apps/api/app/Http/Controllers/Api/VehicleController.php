<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Enums\JobStatus;
use App\Http\Controllers\Controller;
use App\Models\Attachment;
use App\Models\Client;
use App\Models\RecentVehicleOpen;
use App\Models\Vehicle;
use App\Models\VehicleOwnership;
use App\Models\WorkJob;
use App\Services\AuditService;
use App\Services\CreateOnce;
use App\Services\DuplicateFinder;
use App\Services\MileageService;
use App\Services\PlateNormalizer;
use App\Services\ReminderDispatchService;
use App\Services\VinValidator;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\UniqueConstraintViolationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

class VehicleController extends Controller
{
    use ChecksVersion;

    /** Past jobs sent with a vehicle. Its page shows five. */
    private const PAST_JOBS = 5;

    /** At least one letter or digit: "-" is not a plate. */
    private const PLATE = 'regex:/[\p{L}\p{N}]/u';

    private const MESSAGES = [
        'plate.regex' => 'Enter the letters and numbers on the plate.',
        'odometer_value.max' => MileageService::TOO_HIGH,
    ];

    public function __construct(
        private readonly PlateNormalizer $plates,
        private readonly VinValidator $vins,
        private readonly ReminderDispatchService $reminders,
        private readonly DuplicateFinder $duplicates,
        private readonly CreateOnce $once,
        private readonly AuditService $audit,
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
            'client_id' => ['bail', 'required', 'integer', 'exists:clients,id', $this->openClient()],
            'plate' => ['required', 'string', 'max:32', self::PLATE],
            'make' => ['required', 'string', 'max:255'],
            'model' => ['required', 'string', 'max:255'],
            'body_type' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vin' => ['nullable', 'string', 'max:32'],
            'odometer_value' => ['sometimes', 'integer', 'min:0', 'max:'.MileageService::MAX_READING],
            'odometer_unit' => ['sometimes', 'in:km,mi'],
            'notes' => ['nullable', 'string'],
            'accept_duplicate' => ['sometimes', 'boolean'],
        ], self::MESSAGES);

        $validated['vin'] = $this->vins->normalize($validated['vin'] ?? null);
        if ($validated['vin'] !== null && ! $this->vins->isValid($validated['vin'])) {
            return $this->invalidVin();
        }

        return $this->once->handle(
            $request,
            fn () => $this->create($validated),
            fn (Vehicle $vehicle) => ApiResponse::success($vehicle->load('client'), $this->vinWarning($vehicle->vin), 201),
        );
    }

    /** A rule that refuses a client who is archived. */
    private function openClient(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $reason = Client::query()->find((int) $value)?->reasonClosed();
            if ($reason !== null) {
                $fail($reason);
            }
        };
    }

    /** @param  array<string, mixed>  $validated */
    private function create(array $validated): Vehicle|JsonResponse
    {
        $normalized = $this->plates->normalize($validated['plate']);
        if ($taken = $this->activeVehicleWith($normalized)) {
            return $this->plateTaken($taken);
        }
        if (! ($validated['accept_duplicate'] ?? false)) {
            $matches = $this->duplicates->vehiclesByVin($validated['vin']);
            if ($matches->isNotEmpty()) {
                return ApiResponse::possibleDuplicate(
                    $matches->count() === 1 ? 'There’s already a vehicle with this VIN.' : 'There are already vehicles with this VIN.',
                    $matches,
                );
            }
        }

        try {
            return DB::transaction(function () use ($validated, $normalized) {
                $vehicle = Vehicle::query()->create([
                    'client_id' => $validated['client_id'],
                    'plate_display' => $this->plates->display($validated['plate']),
                    'plate_normalized' => $normalized,
                    'make' => $validated['make'],
                    'model' => $validated['model'],
                    'body_type' => $validated['body_type'] ?? null,
                    'year' => $validated['year'] ?? null,
                    'vin' => $validated['vin'],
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
            return $this->plateTaken($this->activeVehicleWith($normalized));
        }
    }

    /** `matches` holds the vehicle that has the plate, so the form can link to it. */
    private function plateTaken(?Vehicle $vehicle): JsonResponse
    {
        return ApiResponse::error(
            'A vehicle with this plate already exists.',
            ['plate' => ['This plate is already in use on an active vehicle.']],
            code: 'plate_taken',
            status: 422,
            matches: $vehicle ? [$vehicle->only(['id', 'plate_display'])] : [],
        );
    }

    private function invalidVin(): JsonResponse
    {
        return ApiResponse::error(
            'This VIN isn’t complete.',
            ['vin' => ['A VIN has 17 letters and digits, and never the letters I, O or Q.']],
            status: 422,
        );
    }

    /** @return array{vin_warning?: string} */
    private function vinWarning(?string $vin): array
    {
        return $vin !== null && $this->vins->looksMistyped($vin)
            ? ['vin_warning' => 'Check the VIN: its check digit doesn’t match.']
            : [];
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

        $vehicle->load(['client', 'serviceSchedule']);
        $closed = [JobStatus::Completed, JobStatus::Cancelled];
        $newestFirst = fn (HasMany $jobs) => $jobs->with('parts')->orderByDesc('performed_on')->orderByDesc('id');
        // Every open job, but only the latest past ones: a fleet car can have hundreds. The rest is in the job list.
        $jobs = $newestFirst($vehicle->workJobs()->whereNotIn('status', $closed))->get()
            ->concat($newestFirst($vehicle->workJobs()->whereIn('status', $closed))->limit(self::PAST_JOBS)->get());
        // Rows show the summary; the job itself has the full text and parts.
        $jobs->each(fn (WorkJob $job) => $job->append('summary')->makeHidden(['parts', 'notes', 'reported_issue', 'cancel_reason']));
        $vehicle->setRelation('workJobs', $jobs);

        return ApiResponse::success([
            ...$vehicle->toArray(),
            'past_job_count' => $vehicle->workJobs()->whereIn('status', $closed)->count(),
            'ownerships' => $this->ownerships($vehicle),
        ]);
    }

    /**
     * Who had the car, the latest first. Names only: contact details stay on the client's own page.
     *
     * @return Collection<int, array<string, mixed>>
     */
    private function ownerships(Vehicle $vehicle): Collection
    {
        return $vehicle->ownerships()->with('client')->orderByDesc('started_at')->orderByDesc('id')->get()
            ->map(fn (VehicleOwnership $o) => [
                'id' => $o->id,
                'client' => $o->client?->only(['id', 'first_name', 'surname']),
                'started_at' => $o->started_at,
                'ended_at' => $o->ended_at,
            ])
            ->toBase();
    }

    /** Files added to any of this vehicle's jobs, the latest first, each with the job it belongs to. */
    public function jobFiles(Vehicle $vehicle): JsonResponse
    {
        $this->authorize('view', $vehicle);
        $page = Attachment::query()
            ->whereMorphedTo('attachable', WorkJob::class)
            ->whereIn('attachable_id', $vehicle->workJobs()->select('id'))
            ->with('attachable')
            ->orderByDesc('created_at')->orderByDesc('id')
            ->paginate(25);
        $page->through(fn (Attachment $file) => [
            ...$file->only(['id', 'attachable_type', 'attachable_id', 'category', 'original_name', 'mime', 'size', 'caption', 'created_at']),
            'job' => $file->attachable?->only(['id', 'type', 'performed_on']),
        ]);

        return ApiResponse::success($page);
    }

    public function update(Request $request, Vehicle $vehicle)
    {
        $this->authorize('update', $vehicle);
        if ($response = $this->assertVersion($vehicle, $request)) {
            return $response;
        }

        $validated = $request->validate([
            'plate' => ['sometimes', 'string', 'max:32', self::PLATE],
            'make' => ['sometimes', 'string', 'max:255'],
            'model' => ['sometimes', 'string', 'max:255'],
            'body_type' => ['nullable', 'string', 'max:255'],
            'year' => ['nullable', 'integer', 'min:1900', 'max:2100'],
            'vin' => ['nullable', 'string', 'max:32'],
            'odometer_value' => ['sometimes', 'integer', 'min:0', 'max:'.MileageService::MAX_READING],
            'odometer_unit' => ['sometimes', 'in:km,mi'],
            'notes' => ['nullable', 'string'],
        ], self::MESSAGES);

        if (isset($validated['plate'])) {
            $normalized = $this->plates->normalize($validated['plate']);
            if ($taken = $this->activeVehicleWith($normalized, $vehicle->id)) {
                return $this->plateTaken($taken);
            }
            $vehicle->plate_display = $this->plates->display($validated['plate']);
            $vehicle->plate_normalized = $normalized;
            unset($validated['plate']);
        }

        if (array_key_exists('vin', $validated)) {
            $validated['vin'] = $this->vins->normalize($validated['vin']);
            $changed = $validated['vin'] !== $this->vins->normalize($vehicle->vin);
            // A VIN saved before this rule must not stand in the way of other changes.
            if ($changed && $validated['vin'] !== null && ! $this->vins->isValid($validated['vin'])) {
                return $this->invalidVin();
            }
        }

        $vehicle->fill($validated);
        $vinWarning = $vehicle->isDirty('vin') ? $this->vinWarning($vehicle->vin) : [];
        $this->bumpVersion($vehicle);

        try {
            $vehicle->save();
        } catch (UniqueConstraintViolationException) {
            return $this->plateTaken($this->activeVehicleWith($vehicle->plate_normalized, $vehicle->id));
        }

        return ApiResponse::success($vehicle->fresh(), $vinWarning);
    }

    private function activeVehicleWith(string $normalized, ?int $exceptId = null): ?Vehicle
    {
        return Vehicle::query()->active()
            ->where('plate_normalized', $normalized)
            ->when($exceptId !== null, fn ($query) => $query->where('id', '!=', $exceptId))
            ->first();
    }

    public function transfer(Request $request, Vehicle $vehicle)
    {
        $this->authorize('transfer', $vehicle);
        $validated = $request->validate([
            'client_id' => ['bail', 'required', 'integer', 'exists:clients,id', $this->openClient()],
        ]);
        if ($response = $this->assertVersion($vehicle, $request)) {
            return $response;
        }

        DB::transaction(function () use ($vehicle, $validated, $request) {
            VehicleOwnership::query()
                ->where('vehicle_id', $vehicle->id)
                ->whereNull('ended_at')
                ->update(['ended_at' => now()]);

            $before = $vehicle->client_id;
            $vehicle->client_id = $validated['client_id'];
            $this->bumpVersion($vehicle);
            $vehicle->save();

            VehicleOwnership::query()->create([
                'vehicle_id' => $vehicle->id,
                'client_id' => $validated['client_id'],
                'started_at' => now(),
            ]);

            $this->reminders->syncVehicle($vehicle->id);
            $this->audit->record(
                $request->user(),
                'vehicle.transferred',
                $vehicle,
                before: ['client_id' => $before],
                after: ['client_id' => $vehicle->client_id],
            );
        });

        return ApiResponse::success($vehicle->fresh()->load('client'));
    }
}
