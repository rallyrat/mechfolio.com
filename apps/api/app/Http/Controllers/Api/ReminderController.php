<?php

namespace App\Http\Controllers\Api;

use App\Enums\ReminderDeliveryStatus;
use App\Http\Controllers\Controller;
use App\Models\ReminderDelivery;
use App\Models\ServiceSchedule;
use App\Services\AuditService;
use App\Services\ReminderDispatchService;
use App\Services\ServiceScheduleService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use InvalidArgumentException;

class ReminderController extends Controller
{
    public function __construct(
        private readonly ReminderDispatchService $reminders,
        private readonly AuditService $audit,
        private readonly ServiceScheduleService $schedules,
    ) {}

    public function index(Request $request)
    {
        $validated = $request->validate([
            'bucket' => ['sometimes', 'in:upcoming,needs_attention,closed'],
            'vehicle_id' => ['sometimes', 'integer'],
            'status' => ['nullable', 'string', 'max:32'],
        ]);
        $bucket = $validated['bucket'] ?? null;
        $today = $this->schedules->today();

        $query = ReminderDelivery::query()->with(['client', 'vehicle']);
        if ($bucket !== null) {
            $query->inBucket($bucket, $today);
        }
        if (isset($validated['vehicle_id'])) {
            $query->where('vehicle_id', $validated['vehicle_id']);
        }
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }
        // Soonest first for what is ahead; newest first for what is done.
        if ($bucket === 'upcoming' || $bucket === 'needs_attention') {
            $query->orderBy('due_on')->orderBy('id');
        } else {
            $query->orderByDesc('scheduled_send_on')->orderByDesc('id');
        }

        return ApiResponse::success($query->paginate(25), [
            'sending_enabled' => ReminderDispatchService::sendingEnabled(),
            'counts' => [
                'upcoming' => ReminderDelivery::query()->inBucket('upcoming', $today)->count(),
                'overdue' => ServiceSchedule::query()->overdue($today)->count(),
                'needs_attention' => ReminderDelivery::query()->inBucket('needs_attention', $today)->count(),
                'closed' => ReminderDelivery::query()->inBucket('closed', $today)->count(),
            ],
        ]);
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

    /** Send a reminder that failed or was held, now. */
    public function send(ReminderDelivery $reminderDelivery, Request $request)
    {
        try {
            $sent = $this->reminders->sendNow($reminderDelivery);
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }
        $this->audit->record($request->user(), 'reminder.sent_by_hand', $sent, after: $sent->only(['status', 'recipient_email']));
        if ($sent->status !== ReminderDeliveryStatus::Accepted) {
            return ApiResponse::error('The email couldn’t be sent. Check the client’s address, or call them.', status: 422);
        }

        return ApiResponse::success($sent);
    }

    /** Close a reminder that was handled another way. */
    public function dismiss(ReminderDelivery $reminderDelivery, Request $request)
    {
        $before = $reminderDelivery->only(['status', 'failure_reason']);
        try {
            $dismissed = $this->reminders->dismiss($reminderDelivery);
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }
        $this->audit->record($request->user(), 'reminder.dismissed', $dismissed, before: $before);

        return ApiResponse::success($dismissed);
    }
}
