<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceSchedule;
use App\Models\Vehicle;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class ServiceScheduleController extends Controller
{
    /** Vehicles by next service date, soonest first, whether or not the client can be emailed. */
    public function index(Request $request)
    {
        $this->authorize('viewAny', Vehicle::class);
        $validated = $request->validate(['due_before' => ['sometimes', 'date']]);

        $query = ServiceSchedule::query()
            ->with('vehicle.client')
            ->whereNotNull('next_due_on')
            ->whereHas('vehicle', fn ($v) => $v->active()->whereHas('client', fn ($c) => $c->whereNull('archived_at')))
            ->orderBy('next_due_on')
            ->orderBy('id');
        if (isset($validated['due_before'])) {
            $query->whereDate('next_due_on', '<', $validated['due_before']);
        }

        return ApiResponse::success($query->paginate(25));
    }
}
