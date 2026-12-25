<?php

namespace App\Models;

use App\Enums\JobStatus;
use App\Enums\JobType;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\MorphMany;
use Illuminate\Database\Eloquent\Relations\MorphOne;
use Illuminate\Support\Str;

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

    /** The reason given for leaving tasks open. It lives in the audit log, where it cannot be edited. */
    public function checklistAcknowledgement(): MorphOne
    {
        return $this->morphOne(AuditEvent::class, 'subject')
            ->where('action', 'work_job.checklist_acknowledged')
            ->latest('id');
    }

    /** What the job was about, in one line: the issue and the parts, or else the start of the notes. */
    protected function summary(): Attribute
    {
        return Attribute::get(function (): ?string {
            $line = fn (?string $text) => trim(strtok(trim((string) $text), "\r\n") ?: '');
            $parts = $this->parts->map(fn (JobPart $p) => ((float) $p->quantity === 1.0 ? '' : (float) $p->quantity.' × ').$p->description);
            $more = $parts->count() - 3;
            $summary = collect([$line($this->reported_issue), $parts->take(3)->join(', ').($more > 0 ? " and {$more} more" : '')])
                ->filter()
                ->join(' · ');

            return Str::limit($summary ?: $line($this->notes), 160, '…') ?: null;
        });
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(Attachment::class, 'attachable');
    }
}
