<?php

namespace App\Policies;

use App\Models\User;
use App\Models\WorkJob;

class WorkJobPolicy
{
    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, WorkJob $workJob): bool
    {
        return true;
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, WorkJob $workJob): bool
    {
        return true;
    }

    public function complete(User $user, WorkJob $workJob): bool
    {
        return true;
    }

    public function amend(User $user, WorkJob $workJob): bool
    {
        return $user->isDeveloper();
    }
}
