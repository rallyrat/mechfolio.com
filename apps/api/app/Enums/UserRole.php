<?php

namespace App\Enums;

enum UserRole: string
{
    case Developer = 'developer';
    case User = 'user';

    public function isDeveloper(): bool
    {
        return $this === self::Developer;
    }
}
