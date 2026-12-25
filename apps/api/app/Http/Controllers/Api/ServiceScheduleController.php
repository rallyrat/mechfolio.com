<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ServiceSchedule;
use App\Models\Vehicle;
use App\Services\ReminderDispatchService;
use App\Services\ServiceScheduleService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class ServiceScheduleController extends Controller
{
    /** Vehicles by next service date, soonest first, whether or not the client can be emailed. */
    public function index(Request $request, ServiceScheduleService $schedules)
    {
        $this->authorize('viewAny', Vehicle::class);
        $validated = $request->validate([
            'due_before' => ['sometimes', 'date'],
            'overdue' => ['sometimes', 'boolean'],
        ]);

        $query = ServiceSchedule::query()
            ->current()
            ->with(['vehicle.client', 'latestReminder'])
            ->orderBy('next_due_on')
            ->orderBy('id');
        if (isset($validated['due_before'])) {
            $query->whereDate('next_due_on', '<', $validated['due_before']);
        }
        if ($request->boolean('overdue')) {
            $query->overdue($schedules->today());
        }

        return ApiResponse::success($query->paginate(25), ['sending_enabled' => ReminderDispatchService::sendingEnabled()]);
    }
}
