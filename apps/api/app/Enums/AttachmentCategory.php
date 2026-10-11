<?php

namespace App\Enums;

enum AttachmentCategory: string
{
    case Logbook = 'logbook';
    case Licence = 'licence';
    case VehiclePhoto = 'vehicle_photo';
    case WorkPhoto = 'work_photo';
    case Other = 'other';
}
