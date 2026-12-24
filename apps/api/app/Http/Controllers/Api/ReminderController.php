<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ReminderDelivery;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class ReminderController extends Controller
{
    public function index(Request $request)
    {
        $query = ReminderDelivery::query()->with(['client', 'vehicle'])->orderByDesc('scheduled_send_on')->orderByDesc('id');
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }

        return ApiResponse::success($query->paginate(25));
    }

    public function preview(ReminderDelivery $reminderDelivery)
    {
        return ApiResponse::success([
            'recipient_email' => $reminderDelivery->recipient_email,
            'due_on' => $reminderDelivery->due_on,
            'scheduled_send_on' => $reminderDelivery->scheduled_send_on,
            'status' => $reminderDelivery->status,
            'vehicle_id' => $reminderDelivery->vehicle_id,
            'client_id' => $reminderDelivery->client_id,
        ]);
    }
}
