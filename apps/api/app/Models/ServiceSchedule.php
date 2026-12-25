<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class ServiceSchedule extends Model
{
    use HasFactory;

    protected $fillable = [
        'vehicle_id', 'next_due_on', 'interval_months', 'last_service_job_id', 'override_reason', 'revision',
    ];

    protected function casts(): array
    {
        return ['next_due_on' => 'date'];
    }

    public function vehicle(): BelongsTo
    {
        return $this->belongsTo(Vehicle::class);
    }

    public function lastServiceJob(): BelongsTo
    {
        return $this->belongsTo(WorkJob::class, 'last_service_job_id');
    }

    public function reminderDeliveries(): HasMany
    {
        return $this->hasMany(ReminderDelivery::class);
    }

    public function latestReminder(): HasOne
    {
        return $this->hasOne(ReminderDelivery::class)->latestOfMany();
    }

    /** Services the garage can still act on: neither the vehicle nor its owner is archived. */
    public function scopeCurrent(Builder $query): void
    {
        $query->whereNotNull('next_due_on')
            ->whereHas('vehicle', fn ($v) => $v->active()->whereHas('client', fn ($c) => $c->active()));
    }

    public function scopeOverdue(Builder $query, string $today): void
    {
        $query->current()->whereDate('next_due_on', '<', $today);
    }
}
