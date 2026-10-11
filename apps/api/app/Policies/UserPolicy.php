<?php

namespace App\Policies;

use App\Models\User;

class UserPolicy
{
    public function manage(User $user, mixed $model = null): bool
    {
        return $user->isDeveloper();
    }
}
