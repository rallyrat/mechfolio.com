<?php

namespace App\Enums;

enum ReminderDeliveryStatus: string
{
    case Pending = 'pending';
    case Claimed = 'claimed';
    case Accepted = 'accepted';
    case Failed = 'failed';
    case NeedsAttention = 'needs_attention';
    case Cancelled = 'cancelled';
}
