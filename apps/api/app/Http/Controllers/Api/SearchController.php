<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Client;
use App\Models\RecentVehicleOpen;
use App\Models\Vehicle;
use App\Services\PlateNormalizer;
use App\Services\RecordSearch;
use App\Services\VehicleSummaries;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class SearchController extends Controller
{
    private const LIMIT = 15;

    public function __construct(
        private readonly PlateNormalizer $plates,
        private readonly RecordSearch $search,
        private readonly VehicleSummaries $summaries,
    ) {}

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
                'recent_vehicles' => $this->summaries->present($recent),
            ]);
        }

        // One more than is shown tells whether there are others.
        $clients = $this->search->clients(Client::query()->active(), $term)
            ->orderBy('surname')->orderBy('first_name')->orderBy('id')
            ->limit(self::LIMIT + 1)
            ->get();

        $plate = $this->plates->normalize($term);
        $vehicles = $this->search->vehicles(Vehicle::query()->active(), $term)
            ->with(['client', 'serviceSchedule'])
            // The plate exactly as typed first, then plates that start with it.
            ->orderByRaw('case when plate_normalized = ? then 0 when starts_with(plate_normalized, ?) then 1 else 2 end', [$plate, $plate])
            ->orderBy('plate_normalized')->orderBy('id')
            ->limit(self::LIMIT + 1)
            ->get();

        return ApiResponse::success([
            'clients' => $clients->take(self::LIMIT)->values(),
            'clients_has_more' => $clients->count() > self::LIMIT,
            'vehicles' => $this->summaries->present($vehicles->take(self::LIMIT)->values()),
            'vehicles_has_more' => $vehicles->count() > self::LIMIT,
            'recent_vehicles' => [],
            'looks_like_plate' => $this->plates->looksLikePlate($term),
            'suggested_plate' => $this->plates->display($term),
        ]);
    }
}
