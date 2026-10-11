<?php

namespace App\Enums;

enum ChecklistItemStatus: string
{
    case Pending = 'pending';
    case Completed = 'completed';
    case NotApplicable = 'not_applicable';
}
