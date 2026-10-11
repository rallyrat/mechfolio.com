<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\Relations\MorphMany;

class Vehicle extends Model
{
    use HasFactory;

    protected $fillable = [
        'client_id', 'plate_display', 'plate_normalized', 'make', 'model', 'body_type', 'year', 'vin',
        'odometer_value', 'odometer_unit', 'notes', 'archived_at', 'version',
    ];

    protected function casts(): array
    {
        return [
            'archived_at' => 'datetime',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function ownerships(): HasMany
    {
        return $this->hasMany(VehicleOwnership::class);
    }

    public function workJobs(): HasMany
    {
        return $this->hasMany(WorkJob::class);
    }

    public function serviceSchedule(): HasOne
    {
        return $this->hasOne(ServiceSchedule::class);
    }

    public function attachments(): MorphMany
    {
        return $this->morphMany(Attachment::class, 'attachable');
    }

    public function scopeActive($query)
    {
        return $query->whereNull('archived_at');
    }
}
