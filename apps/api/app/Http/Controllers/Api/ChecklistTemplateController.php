<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\ChecklistTemplate;
use App\Models\ChecklistTemplateItem;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ChecklistTemplateController extends Controller
{
    public function index()
    {
        $this->authorize('viewAny', ChecklistTemplate::class);

        return ApiResponse::success(ChecklistTemplate::query()->with('items')->get());
    }

    public function store(Request $request)
    {
        $this->authorize('create', ChecklistTemplate::class);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'items' => ['required', 'array', 'min:1'],
            'items.*.label' => ['required', 'string', 'max:255'],
            'items.*.is_required' => ['sometimes', 'boolean'],
        ]);

        $template = DB::transaction(function () use ($validated) {
            $template = ChecklistTemplate::query()->create([
                'name' => $validated['name'],
                'is_active' => true,
            ]);
            foreach ($validated['items'] as $index => $item) {
                ChecklistTemplateItem::query()->create([
                    'checklist_template_id' => $template->id,
                    'label' => $item['label'],
                    'position' => $index,
                    'is_required' => $item['is_required'] ?? true,
                ]);
            }

            return $template->load('items');
        });

        return ApiResponse::success($template, status: 201);
    }

    public function update(Request $request, ChecklistTemplate $checklistTemplate)
    {
        $this->authorize('update', $checklistTemplate);
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $deactivating = array_key_exists('is_active', $validated)
            && $validated['is_active'] === false
            && $checklistTemplate->is_active;
        if ($deactivating) {
            $otherActive = ChecklistTemplate::query()
                ->where('is_active', true)
                ->whereKeyNot($checklistTemplate->id)
                ->exists();
            if (! $otherActive) {
                return ApiResponse::error(
                    'Keep at least one active checklist template so new service jobs receive checklist items.',
                    status: 422,
                );
            }
        }

        $checklistTemplate->fill($validated);
        $checklistTemplate->version = (int) $checklistTemplate->version + 1;
        $checklistTemplate->save();

        return ApiResponse::success($checklistTemplate->fresh('items'));
    }
}
