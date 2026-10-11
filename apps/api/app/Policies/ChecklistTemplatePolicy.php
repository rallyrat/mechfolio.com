<?php

namespace App\Policies;

use App\Models\ChecklistTemplate;
use App\Models\User;

class ChecklistTemplatePolicy
{
    public function create(User $user): bool
    {
        return $user->isDeveloper();
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function update(User $user, ChecklistTemplate $template): bool
    {
        return $user->isDeveloper();
    }
}
