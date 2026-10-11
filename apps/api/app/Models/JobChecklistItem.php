<?php

namespace App\Models;

use App\Enums\ChecklistItemStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobChecklistItem extends Model
{
    use HasFactory;

    protected $fillable = [
        'work_job_id', 'label', 'status', 'notes', 'completed_by', 'completed_at', 'position', 'is_custom',
    ];

    protected function casts(): array
    {
        return [
            'status' => ChecklistItemStatus::class,
            'completed_at' => 'datetime',
            'is_custom' => 'boolean',
        ];
    }

    public function workJob(): BelongsTo
    {
        return $this->belongsTo(WorkJob::class);
    }

    public function completedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'completed_by');
    }
}
