<?php

return [

    'reminders_send_enabled' => filter_var(env('REMINDERS_SEND_ENABLED', false), FILTER_VALIDATE_BOOL),

    'garage_timezone' => env('GARAGE_TIMEZONE', 'Europe/Malta'),

    'file_upload_max_mb' => (int) env('FILE_UPLOAD_MAX_MB', 15),

    'invitation_expiry_days' => 7,

    'allowed_attachment_mimes' => [
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf',
    ],

];
