<?php

namespace App\Models;

use App\Enums\JobStatus;
use App\Enums\JobType;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class WorkJob extends Model
{
    use HasFactory;

    protected $table = 'work_jobs';

    protected $fillable = [
        'vehicle_id', 'client_id', 'type', 'performed_on', 'mileage', 'mileage_unit', 'assigned_to',
        'reported_issue', 'notes', 'status', 'cancel_reason', 'resets_service_schedule', 'completed_at', 'version',
    ];

    protected function casts(): array
    {
        return [
            'type' => JobType::class,
            'status' => JobStatus::class,
            'performed_on' => 'date',
            'resets_service_schedule' => 'boolean',
            'completed_at' => 'datetime',
        ];
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function assignee(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_to');
    }

    public function checklistItems(): HasMany
    {
        return $this->hasMany(JobChecklistItem::class)->orderBy('position');
    }

    public function parts(): HasMany
    {
        return $this->hasMany(JobPart::class);
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(Attachment::class, 'attachable');
    }
}
