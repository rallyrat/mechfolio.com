<?php

namespace App\Models;

use App\Enums\ReminderDeliveryStatus;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReminderDelivery extends Model
{
    use HasFactory;

    protected $fillable = [
        'service_schedule_id', 'vehicle_id', 'client_id', 'recipient_email', 'due_on', 'scheduled_send_on',
        'status', 'claimed_at', 'sent_at', 'failure_reason', 'schedule_revision',
        'attempts', 'next_attempt_at', 'dismissed_at',
    ];

    protected function casts(): array
    {
        return [
            'due_on' => 'date',
            'scheduled_send_on' => 'date',
            'status' => ReminderDeliveryStatus::class,
            'claimed_at' => 'datetime',
            'sent_at' => 'datetime',
            'next_attempt_at' => 'datetime',
            'dismissed_at' => 'datetime',
        ];
    }

    /**
     * The lists on the Reminders page. Once a service is overdue the vehicle itself is listed, whatever
     * happened to the email, so its open reminder is left out here.
     *
     * @param  'upcoming'|'needs_attention'|'closed'  $bucket
     */
    public function scopeInBucket(Builder $query, string $bucket, string $today): void
    {
        if ($bucket === 'closed') {
            $query->whereIn('status', [ReminderDeliveryStatus::Accepted, ReminderDeliveryStatus::Cancelled]);

            return;
        }

        $failed = ReminderDeliveryStatus::Failed;
        $query->whereDoesntHave('serviceSchedule', fn ($s) => $s->overdue($today));
        if ($bucket === 'upcoming') {
            // A failed email that will be tried again needs nobody yet.
            $query->where(fn ($q) => $q
                ->whereIn('status', [ReminderDeliveryStatus::Pending, ReminderDeliveryStatus::Claimed])
                ->orWhere(fn ($f) => $f->where('status', $failed)->whereNotNull('next_attempt_at')));
        } else {
            $query->where(fn ($q) => $q
                ->where('status', ReminderDeliveryStatus::NeedsAttention)
                ->orWhere(fn ($f) => $f->where('status', $failed)->whereNull('next_attempt_at')));
        }
    }

    public function serviceSchedule(): BelongsTo
    {
        return $this->belongsTo(ServiceSchedule::class);
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }
}
