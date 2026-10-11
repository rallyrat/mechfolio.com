<?php

namespace App\Http\Controllers\Api;

use App\Enums\AttachmentCategory;
use App\Http\Controllers\Controller;
use App\Models\Attachment;
use App\Models\Client;
use App\Models\Vehicle;
use App\Models\WorkJob;
use App\Services\AttachmentService;
use App\Support\ApiResponse;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use InvalidArgumentException;

class AttachmentController extends Controller
{
    public function __construct(private readonly AttachmentService $attachments) {}

    public function index(Request $request)
    {
        $validated = $request->validate([
            'attachable_type' => ['required', 'in:vehicle,work_job,client'],
            'attachable_id' => ['required', 'integer'],
        ]);

        $attachable = $this->resolveAttachable($validated['attachable_type'], (int) $validated['attachable_id']);
        $this->authorize('view', $attachable);

        $items = Attachment::query()
            ->where('attachable_type', $attachable->getMorphClass())
            ->where('attachable_id', $attachable->id)
            ->orderByDesc('created_at')
            ->get();

        return ApiResponse::success($items);
    }

    public function store(Request $request)
    {
        $this->authorize('create', Attachment::class);
        $validated = $request->validate([
            'attachable_type' => ['required', 'in:vehicle,work_job,client'],
            'attachable_id' => ['required', 'integer'],
            'category' => ['required', 'in:logbook,licence,vehicle_photo,work_photo,other'],
            'file' => ['required', 'file'],
            'caption' => ['nullable', 'string', 'max:255'],
        ]);

        $attachable = $this->resolveAttachable($validated['attachable_type'], (int) $validated['attachable_id']);

        try {
            $attachment = $this->attachments->store(
                $attachable,
                $request->file('file'),
                AttachmentCategory::from($validated['category']),
                $request->user(),
                $validated['caption'] ?? null,
            );
        } catch (InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        return ApiResponse::success($attachment, status: 201);
    }

    public function show(Attachment $attachment)
    {
        $this->authorize('view', $attachment);

        return ApiResponse::success($attachment);
    }

    public function download(Attachment $attachment)
    {
        $this->authorize('view', $attachment);

        return $this->attachments->download($attachment);
    }

    public function destroy(Attachment $attachment)
    {
        $this->authorize('delete', $attachment);
        \Illuminate\Support\Facades\Storage::disk($attachment->disk)->delete($attachment->path);
        $attachment->delete();

        return ApiResponse::success(['deleted' => true]);
    }

    private function resolveAttachable(string $type, int $id): Model
    {
        return match ($type) {
            'vehicle' => Vehicle::query()->findOrFail($id),
            'work_job' => WorkJob::query()->findOrFail($id),
            'client' => Client::query()->findOrFail($id),
            default => abort(422),
        };
    }
}
