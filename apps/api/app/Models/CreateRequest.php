<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\MassPrunable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\MorphTo;

/** Which record a one-time request key created, so that the same request sent twice creates it once. */
class CreateRequest extends Model
{
    use MassPrunable;

    protected $fillable = ['user_id', 'key_hash', 'record_type', 'record_id'];

    public function record(): MorphTo
    {
        return $this->morphTo();
    }

    public function prunable(): Builder
    {
        return static::query()->where('created_at', '<', now()->subWeek());
    }
}
