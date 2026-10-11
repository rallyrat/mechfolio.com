<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class JobPart extends Model
{
    use HasFactory;

    protected $fillable = ['work_job_id', 'description', 'quantity'];

    public function workJob(): BelongsTo
    {
        return $this->belongsTo(WorkJob::class);
    }
}
