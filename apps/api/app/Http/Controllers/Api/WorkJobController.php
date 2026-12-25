<?php

namespace App\Http\Controllers\Api;

use App\Concerns\ChecksVersion;
use App\Enums\ChecklistItemStatus;
use App\Enums\JobStatus;
use App\Enums\JobType;
use App\Http\Controllers\Controller;
use App\Models\JobChecklistItem;
use App\Models\JobPart;
use App\Models\Vehicle;
use App\Models\WorkJob;
use App\Services\CreateOnce;
use App\Services\MileageService;
use App\Services\RecordSearch;
use App\Services\WorkJobWorkflowService;
use App\Support\ApiResponse;
use Closure;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class WorkJobController extends Controller
{
    use ChecksVersion;

    private const MAX_QUANTITY = 99999;

    private const MESSAGES = ['mileage.max' => MileageService::TOO_HIGH];

    public function __construct(
        private readonly WorkJobWorkflowService $workflow,
        private readonly RecordSearch $search,
        private readonly CreateOnce $once,
    ) {}

    public function index(Request $request)
    {
        $this->authorize('viewAny', WorkJob::class);
        $request->validate([
            'vehicle_id' => ['nullable', 'integer'],
            'assigned_to' => ['nullable', 'integer'],
            'status' => ['nullable', 'in:draft,in_progress,completed,cancelled'],
            'q' => ['nullable', 'string', 'max:255'],
        ]);
        $query = WorkJob::query()->with(['vehicle', 'client', 'parts'])->orderByDesc('performed_on')->orderByDesc('id');
        if ($request->filled('vehicle_id')) {
            $query->where('vehicle_id', $request->integer('vehicle_id'));
        }
        if ($request->filled('status')) {
            $query->where('status', $request->input('status'));
        }
        if ($request->filled('assigned_to')) {
            $query->where('assigned_to', $request->integer('assigned_to'));
        }
        if ($request->filled('q')) {
            $this->search->jobs($query, trim((string) $request->input('q')));
        }

        $page = $query->paginate(25);
        $page->getCollection()->each(fn (WorkJob $job) => $job->append('summary')->makeHidden('parts'));

        return ApiResponse::success($page);
    }

    public function store(Request $request)
    {
        $this->authorize('create', WorkJob::class);
        $validated = $request->validate([
            'vehicle_id' => ['bail', 'required', 'integer', 'exists:vehicles,id', $this->vehicleOfOpenClient()],
            'type' => ['required', 'in:service,repair,inspection,other'],
            'performed_on' => ['required', 'date'],
            'mileage' => ['nullable', 'integer', 'min:0', 'max:'.MileageService::MAX_READING],
            'mileage_unit' => ['nullable', 'in:km,mi'],
            'assigned_to' => ['bail', 'nullable', 'integer', 'exists:users,id'],
            'reported_issue' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', 'in:draft,in_progress'],
            'resets_service_schedule' => ['sometimes', 'boolean'],
        ], self::MESSAGES);

        return $this->once->handle(
            $request,
            fn () => DB::transaction(fn () => $this->create($validated)),
            fn (WorkJob $job) => ApiResponse::success($job->load('checklistItems'), status: 201),
        );
    }

    /** A rule that refuses new work for a client who is archived. */
    private function vehicleOfOpenClient(): Closure
    {
        return function (string $attribute, mixed $value, Closure $fail) {
            $reason = Vehicle::query()->with('client')->find((int) $value)?->client?->reasonClosed();
            if ($reason !== null) {
                $fail($reason);
            }
        };
    }

    /** @param  array<string, mixed>  $validated */
    private function create(array $validated): WorkJob
    {
        $vehicle = Vehicle::query()->findOrFail($validated['vehicle_id']);
        $job = WorkJob::query()->create([
            ...$validated,
            'client_id' => $vehicle->client_id,
            'type' => JobType::from($validated['type']),
            'status' => JobStatus::from($validated['status'] ?? JobStatus::Draft->value),
            'resets_service_schedule' => $validated['resets_service_schedule'] ?? ($validated['type'] === 'service'),
        ]);

        if ($job->type === JobType::Service) {
            $this->workflow->seedChecklistFromTemplate($job);
        }

        return $job;
    }

    public function show(WorkJob $workJob)
    {
        $this->authorize('view', $workJob);

        $workJob->load(['checklistItems', 'parts', 'vehicle', 'client', 'checklistAcknowledgement.actor']);
        $acknowledged = $workJob->checklistAcknowledgement;

        return ApiResponse::success([
            ...$workJob->makeHidden('checklistAcknowledgement')->toArray(),
            // Why tasks were left open when the job was completed.
            'checklist_acknowledgement' => $acknowledged ? [
                'reason' => $acknowledged->reason,
                'by' => $acknowledged->actor?->name,
                'at' => $acknowledged->created_at,
            ] : null,
        ]);
    }

    public function update(Request $request, WorkJob $workJob)
    {
        $this->authorize('update', $workJob);
        $validated = $request->validate([
            'type' => ['sometimes', 'in:service,repair,inspection,other'],
            'performed_on' => ['sometimes', 'date'],
            'mileage' => ['nullable', 'integer', 'min:0', 'max:'.MileageService::MAX_READING],
            'mileage_unit' => ['nullable', 'in:km,mi'],
            'assigned_to' => ['bail', 'nullable', 'integer', 'exists:users,id'],
            'reported_issue' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', 'in:draft,in_progress,cancelled'],
            'cancel_reason' => ['nullable', 'string'],
            'resets_service_schedule' => ['sometimes', 'boolean'],
        ], self::MESSAGES);

        if (isset($validated['type'])) {
            $validated['type'] = JobType::from($validated['type']);
        }
        if (isset($validated['status'])) {
            $validated['status'] = JobStatus::from($validated['status']);
        }

        return $this->changeOpenJob($workJob, function () use ($request, $workJob, $validated) {
            if ($response = $this->assertVersion($workJob, $request)) {
                return $response;
            }

            $typeBefore = $workJob->type;
            $workJob->fill($validated);
            $this->bumpVersion($workJob);
            if ($workJob->type !== $typeBefore) {
                $this->workflow->applyTypeChange($workJob, $validated['resets_service_schedule'] ?? null);
            }
            $workJob->save();

            return ApiResponse::success($workJob->fresh()->load('checklistItems'));
        });
    }

    /**
     * Every direct change to a job, its checklist or its parts goes through here. A completed job is
     * changed by amending it and a cancelled one stays as it is. The lock is the one that completing
     * takes, so nothing slips in while a job is being completed.
     *
     * @param  Closure(): JsonResponse  $change
     */
    private function changeOpenJob(WorkJob $workJob, Closure $change): JsonResponse
    {
        return DB::transaction(function () use ($workJob, $change) {
            WorkJob::query()->whereKey($workJob->id)->lockForUpdate()->firstOrFail();
            $workJob->refresh();

            return match ($workJob->status) {
                JobStatus::Completed => ApiResponse::error('Completed jobs cannot be edited directly.', status: 422),
                JobStatus::Cancelled => ApiResponse::error('This job was cancelled and can’t be changed. Start a new job instead.', status: 422),
                default => $change(),
            };
        });
    }

    public function updateChecklistItem(Request $request, WorkJob $workJob, JobChecklistItem $item)
    {
        $this->authorize('update', $workJob);
        if ($item->work_job_id !== $workJob->id) {
            abort(404);
        }

        $validated = $request->validate([
            'status' => ['required', 'in:pending,completed,not_applicable'],
            'notes' => ['nullable', 'string'],
        ]);

        return $this->changeOpenJob($workJob, function () use ($request, $item, $validated) {
            $status = ChecklistItemStatus::from($validated['status']);
            $done = $status === ChecklistItemStatus::Completed;
            $item->status = $status;
            $item->notes = $validated['notes'] ?? null;
            $item->completed_by = $done ? $request->user()->id : null;
            $item->completed_at = $done ? now() : null;
            $item->save();

            return ApiResponse::success($item);
        });
    }

    public function addPart(Request $request, WorkJob $workJob)
    {
        $this->authorize('update', $workJob);
        $validated = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'numeric', 'min:0.01', 'max:'.self::MAX_QUANTITY],
        ], ['quantity.max' => 'Enter an amount up to 99,999.']);

        return $this->changeOpenJob($workJob, fn () => ApiResponse::success(JobPart::query()->create([
            'work_job_id' => $workJob->id,
            'description' => $validated['description'],
            'quantity' => $validated['quantity'],
        ]), status: 201));
    }

    public function removePart(WorkJob $workJob, JobPart $part)
    {
        $this->authorize('update', $workJob);
        if ($part->work_job_id !== $workJob->id) {
            abort(404);
        }

        return $this->changeOpenJob($workJob, function () use ($part) {
            $part->delete();

            return ApiResponse::success(['deleted' => true]);
        });
    }

    public function addChecklistItem(Request $request, WorkJob $workJob)
    {
        $this->authorize('update', $workJob);
        $validated = $request->validate([
            'label' => ['required', 'string', 'max:255'],
        ]);

        return $this->changeOpenJob($workJob, fn () => ApiResponse::success(JobChecklistItem::query()->create([
            'work_job_id' => $workJob->id,
            'label' => $validated['label'],
            'status' => ChecklistItemStatus::Pending,
            'position' => ((int) $workJob->checklistItems()->max('position')) + 1,
            'is_custom' => true,
        ]), status: 201));
    }

    public function complete(Request $request, WorkJob $workJob)
    {
        $this->authorize('complete', $workJob);
        $validated = $request->validate([
            'acknowledge_unresolved' => ['sometimes', 'boolean'],
            'acknowledge_reason' => ['nullable', 'string', 'max:1000'],
            'resets_service_schedule' => ['sometimes', 'boolean'],
            'mileage_correction_reason' => ['nullable', 'string', 'max:1000'],
        ]);

        try {
            $job = $this->workflow->complete($workJob, $request->user(), $validated);
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        return ApiResponse::success($job);
    }

    public function amend(Request $request, WorkJob $workJob)
    {
        $this->authorize('amend', $workJob);
        $validated = $request->validate([
            'reason' => ['required', 'string', 'min:3'],
            'mileage' => ['sometimes', 'integer', 'min:0', 'max:'.MileageService::MAX_READING],
            'performed_on' => ['sometimes', 'date'],
            'notes' => ['nullable', 'string'],
        ], self::MESSAGES);
        $reason = $validated['reason'];
        unset($validated['reason']);

        try {
            $job = $this->workflow->developerAmend($workJob, $request->user(), $validated, $reason);
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        return ApiResponse::success($job);
    }
}
