<?php

namespace App\Models;

use App\Enums\ServiceEmailPreference;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    use HasFactory;

    protected $fillable = [
        'first_name', 'surname', 'address', 'email', 'phone', 'notes',
        'service_email_preference', 'archived_at', 'version',
    ];

    protected function casts(): array
    {
        return [
            'service_email_preference' => ServiceEmailPreference::class,
            'archived_at' => 'datetime',
        ];
    }

    public function vehicles(): HasMany
    {
        return $this->hasMany(Vehicle::class);
    }

    public function ownerships(): HasMany
    {
        return $this->hasMany(VehicleOwnership::class);
    }

    public function workJobs(): HasMany
    {
        return $this->hasMany(WorkJob::class);
    }

    public function scopeActive($query)
    {
        return $query->whereNull('archived_at');
    }

    /** Why nothing new can be added for this client, or null. */
    public function reasonClosed(): ?string
    {
        return $this->archived_at === null
            ? null
            : "{$this->fullName()} is archived. A manager can restore them from their client page.";
    }

    public function fullName(): string
    {
        return trim($this->first_name.' '.$this->surname);
    }
}
