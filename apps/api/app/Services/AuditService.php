<?php

namespace App\Services;

use App\Models\AuditEvent;
use App\Models\User;
use Illuminate\Database\Eloquent\Model;

final class AuditService
{
    public function record(
        ?User $actor,
        string $action,
        Model $subject,
        ?string $reason = null,
        ?array $before = null,
        ?array $after = null,
    ): AuditEvent {
        return AuditEvent::query()->create([
            'actor_id' => $actor?->id,
            'action' => $action,
            'subject_type' => $subject->getMorphClass(),
            'subject_id' => $subject->getKey(),
            'reason' => $reason,
            'before_json' => $before,
            'after_json' => $after,
        ]);
    }
}
