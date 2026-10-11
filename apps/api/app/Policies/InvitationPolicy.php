<?php

namespace App\Policies;

use App\Models\Invitation;
use App\Models\User;

class InvitationPolicy
{
    public function manage(User $user, ?Invitation $invitation = null): bool
    {
        return $user->isDeveloper();
    }
}
