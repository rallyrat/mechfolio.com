<?php

namespace App\Enums;

enum JobType: string
{
    case Service = 'service';
    case Repair = 'repair';
    case Inspection = 'inspection';
    case Other = 'other';
}
