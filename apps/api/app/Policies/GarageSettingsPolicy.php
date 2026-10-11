<?php

namespace App\Policies;

use App\Models\GarageSettings;
use App\Models\User;

class GarageSettingsPolicy
{
    public function view(User $user, GarageSettings $settings): bool
    {
        return true;
    }

    public function update(User $user, GarageSettings $settings): bool
    {
        return $user->isDeveloper();
    }
}
