<?php

use App\Models\CreateRequest;
use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

$timezone = config('mechfolio.garage_timezone', 'Europe/Malta');

Schedule::command('mechfolio:dispatch-reminders')->hourly()->timezone($timezone)->withoutOverlapping(60);

// A safety net: reminders are corrected as records change, and this repairs anything that was missed.
Schedule::command('mechfolio:sync-reminders')->dailyAt('03:20')->timezone($timezone)->withoutOverlapping(60);

Schedule::command('model:prune', ['--model' => [CreateRequest::class]])->dailyAt('03:40')->timezone($timezone);
