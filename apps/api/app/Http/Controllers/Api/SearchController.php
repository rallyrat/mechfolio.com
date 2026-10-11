<?php

namespace App\Http\Controllers\Api;

use App\Enums\JobStatus;
use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\RecentVehicleOpen;
use App\Models\ServiceSchedule;
use App\Models\Vehicle;
use App\Models\WorkJob;
use App\Services\PlateNormalizer;
use App\Support\ApiResponse;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Collection;

class SearchController extends Controller
{
    public function __construct(private readonly PlateNormalizer $plates) {}

    public function __invoke(Request $request)
    {
        $request->validate(['q' => ['nullable', 'string', 'max:255']]);
        $term = trim((string) $request->input('q', ''));

        if ($term === '') {
            $recent = RecentVehicleOpen::query()
                ->where('user_id', $request->user()->id)
                ->with(['vehicle.client', 'vehicle.serviceSchedule'])
                ->orderByDesc('opened_at')
                ->limit(20)
                ->get()
                ->pluck('vehicle')
                ->filter()
                ->values();

            return ApiResponse::success([
                'clients' => [],
                'vehicles' => [],
                'recent_vehicles' => $this->presentVehicles($recent),
            ]);
        }

        $plateNorm = $this->plates->normalize($term);

        $clients = Client::query()
            ->active()
            ->where(function ($q) use ($term) {
                $q->where('first_name', 'ilike', "%{$term}%")
                    ->orWhere('surname', 'ilike', "%{$term}%")
                    ->orWhereRaw("concat(first_name, ' ', surname) ilike ?", ["%{$term}%"])
                    ->orWhere('email', 'ilike', "%{$term}%")
                    ->orWhere('phone', 'ilike', "%{$term}%");
            })
            ->limit(15)
            ->get();

        $vehicles = Vehicle::query()
            ->active()
            ->with(['client', 'serviceSchedule'])
            ->where(function ($q) use ($term, $plateNorm) {
                $q->where('plate_normalized', 'ilike', "%{$plateNorm}%")
                    ->orWhere('plate_display', 'ilike', "%{$term}%")
                    ->orWhere('make', 'ilike', "%{$term}%")
                    ->orWhere('model', 'ilike', "%{$term}%")
                    ->orWhere('vin', 'ilike', "%{$term}%");
            })
            ->limit(15)
            ->get();

        return ApiResponse::success([
            'clients' => $clients,
            'vehicles' => $this->presentVehicles($vehicles),
            'recent_vehicles' => [],
            'looks_like_plate' => $this->plates->looksLikePlate($term),
            'suggested_plate' => $this->plates->display($term),
        ]);
    }

    /**
     * @param  Collection<int, Vehicle>  $vehicles
     * @return list<array<string, mixed>>
     */
    private function presentVehicles(Collection $vehicles): array
    {
        if ($vehicles->isEmpty()) {
            return [];
        }

        $ids = $vehicles->pluck('id')->all();
        $openJobs = WorkJob::query()
            ->whereIn('vehicle_id', $ids)
            ->whereIn('status', [JobStatus::Draft, JobStatus::InProgress])
            ->orderByRaw("case when status = 'in_progress' then 0 else 1 end")
            ->orderByDesc('updated_at')
            ->get()
            ->groupBy('vehicle_id');

        return $vehicles->map(function (Vehicle $vehicle) use ($openJobs) {
            /** @var Collection<int, WorkJob> $jobs */
            $jobs = $openJobs->get($vehicle->id, collect());
            $inProgress = $jobs->first(fn (WorkJob $job) => $job->status === JobStatus::InProgress);
            $payload = $vehicle->toArray();
            $payload['active_job'] = $inProgress ? [
                'id' => $inProgress->id,
                'status' => $inProgress->status->value,
                'type' => $inProgress->type->value,
            ] : null;
            $payload['open_job_count'] = $jobs->count();
            $payload['has_draft_job'] = $jobs->contains(fn (WorkJob $job) => $job->status === JobStatus::Draft);
            $payload['next_service_status'] = $this->nextServiceStatus($vehicle->serviceSchedule);
            $payload['next_service_label'] = $this->nextServiceLabel($vehicle->serviceSchedule, $payload['next_service_status']);

            return $payload;
        })->values()->all();
    }

    private function nextServiceStatus(?ServiceSchedule $schedule): string
    {
        if ($schedule === null || $schedule->next_due_on === null) {
            return 'none';
        }

        $due = Carbon::parse($schedule->next_due_on)->startOfDay();
        $today = now(config('mechfolio.garage_timezone', 'Europe/Malta'))->startOfDay();

        if ($due->lt($today)) {
            return 'overdue';
        }
        if ($due->lte($today->copy()->addDays(30))) {
            return 'due_soon';
        }

        return 'upcoming';
    }

    private function nextServiceLabel(?ServiceSchedule $schedule, string $status): ?string
    {
        if ($schedule === null || $schedule->next_due_on === null) {
            return null;
        }

        $date = Carbon::parse($schedule->next_due_on)->format('d/m/Y');

        return match ($status) {
            'overdue' => "Overdue · due {$date}",
            'due_soon' => "Due soon · {$date}",
            'upcoming' => "Next service {$date}",
            default => null,
        };
    }
}
