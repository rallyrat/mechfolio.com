<?php

namespace App\Models;

use App\Enums\ReminderDeliveryStatus;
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
