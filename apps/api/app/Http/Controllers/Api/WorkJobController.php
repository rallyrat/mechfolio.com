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
use App\Services\RecordSearch;
use App\Services\WorkJobWorkflowService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use InvalidArgumentException;

class WorkJobController extends Controller
{
    use ChecksVersion;

    public function __construct(
        private readonly WorkJobWorkflowService $workflow,
        private readonly RecordSearch $search,
        private readonly CreateOnce $once,
    ) {}

    public function index(Request $request)
    {
        $this->authorize('viewAny', WorkJob::class);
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
            'vehicle_id' => ['required', 'exists:vehicles,id'],
            'type' => ['required', 'in:service,repair,inspection,other'],
            'performed_on' => ['required', 'date'],
            'mileage' => ['nullable', 'integer', 'min:0'],
            'mileage_unit' => ['nullable', 'in:km,mi'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'reported_issue' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', 'in:draft,in_progress'],
            'resets_service_schedule' => ['sometimes', 'boolean'],
        ]);

        return $this->once->handle(
            $request,
            fn () => DB::transaction(fn () => $this->create($validated)),
            fn (WorkJob $job) => ApiResponse::success($job->load('checklistItems'), status: 201),
        );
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
        if ($workJob->status === JobStatus::Completed) {
            return ApiResponse::error('Completed jobs cannot be edited directly.', status: 422);
        }
        if ($response = $this->assertVersion($workJob, $request->integer('version') ?: null)) {
            return $response;
        }

        $validated = $request->validate([
            'type' => ['sometimes', 'in:service,repair,inspection,other'],
            'performed_on' => ['sometimes', 'date'],
            'mileage' => ['nullable', 'integer', 'min:0'],
            'mileage_unit' => ['nullable', 'in:km,mi'],
            'assigned_to' => ['nullable', 'exists:users,id'],
            'reported_issue' => ['nullable', 'string'],
            'notes' => ['nullable', 'string'],
            'status' => ['sometimes', 'in:draft,in_progress,cancelled'],
            'cancel_reason' => ['nullable', 'string'],
            'resets_service_schedule' => ['sometimes', 'boolean'],
            'version' => ['required', 'integer'],
        ]);

        unset($validated['version']);
        if (isset($validated['type'])) {
            $validated['type'] = JobType::from($validated['type']);
        }
        if (isset($validated['status'])) {
            $validated['status'] = JobStatus::from($validated['status']);
        }

        $typeBefore = $workJob->type;
        $workJob->fill($validated);
        $this->bumpVersion($workJob);
        DB::transaction(function () use ($workJob, $typeBefore, $validated) {
            if ($workJob->type !== $typeBefore) {
                $this->workflow->applyTypeChange($workJob, $validated['resets_service_schedule'] ?? null);
            }
            $workJob->save();
        });

        return ApiResponse::success($workJob->fresh()->load('checklistItems'));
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

        $status = ChecklistItemStatus::from($validated['status']);
        $item->status = $status;
        $item->notes = $validated['notes'] ?? null;
        if ($status === ChecklistItemStatus::Completed) {
            $item->completed_by = $request->user()->id;
            $item->completed_at = now();
        } else {
            $item->completed_by = null;
            $item->completed_at = null;
        }
        $item->save();

        return ApiResponse::success($item);
    }

    public function addPart(Request $request, WorkJob $workJob)
    {
        $this->authorize('update', $workJob);
        if ($workJob->status === JobStatus::Completed) {
            return ApiResponse::error('Completed jobs cannot be edited directly.', status: 422);
        }

        $validated = $request->validate([
            'description' => ['required', 'string', 'max:255'],
            'quantity' => ['required', 'numeric', 'min:0.01'],
        ]);

        $part = JobPart::query()->create([
            'work_job_id' => $workJob->id,
            'description' => $validated['description'],
            'quantity' => $validated['quantity'],
        ]);

        return ApiResponse::success($part, status: 201);
    }

    public function removePart(WorkJob $workJob, JobPart $part)
    {
        $this->authorize('update', $workJob);
        if ($part->work_job_id !== $workJob->id) {
            abort(404);
        }
        if ($workJob->status === JobStatus::Completed) {
            return ApiResponse::error('Completed jobs cannot be edited directly.', status: 422);
        }

        $part->delete();

        return ApiResponse::success(['deleted' => true]);
    }

    public function addChecklistItem(Request $request, WorkJob $workJob)
    {
        $this->authorize('update', $workJob);
        if ($workJob->status === JobStatus::Completed) {
            return ApiResponse::error('Completed jobs cannot be edited directly.', status: 422);
        }

        $validated = $request->validate([
            'label' => ['required', 'string', 'max:255'],
        ]);

        $position = ((int) $workJob->checklistItems()->max('position')) + 1;
        $item = JobChecklistItem::query()->create([
            'work_job_id' => $workJob->id,
            'label' => $validated['label'],
            'status' => ChecklistItemStatus::Pending,
            'position' => $position,
            'is_custom' => true,
        ]);

        return ApiResponse::success($item, status: 201);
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
            'mileage' => ['sometimes', 'integer', 'min:0'],
            'performed_on' => ['sometimes', 'date'],
            'notes' => ['nullable', 'string'],
        ]);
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
