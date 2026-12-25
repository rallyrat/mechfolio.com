<?php

use App\Http\Controllers\Api\AccountController;
use App\Http\Controllers\Api\AttachmentController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ChecklistTemplateController;
use App\Http\Controllers\Api\ClientController;
use App\Http\Controllers\Api\GarageSettingsController;
use App\Http\Controllers\Api\InvitationController;
use App\Http\Controllers\Api\ReminderController;
use App\Http\Controllers\Api\SearchController;
use App\Http\Controllers\Api\ServiceEmailOptOutController;
use App\Http\Controllers\Api\ServiceScheduleController;
use App\Http\Controllers\Api\UserManagementController;
use App\Http\Controllers\Api\VehicleController;
use App\Http\Controllers\Api\WorkJobController;
use Illuminate\Support\Facades\Route;
use Laravel\Sanctum\Http\Middleware\EnsureFrontendRequestsAreStateful;

// Anything else in the place of a record number is "not found", not a database error.
foreach (['client', 'vehicle', 'work_job', 'workJob', 'item', 'part', 'attachment', 'reminderDelivery', 'checklistTemplate', 'user', 'invitation'] as $record) {
    Route::pattern($record, '[0-9]{1,18}');
}

Route::prefix('auth')->group(function () {
    Route::post('login', [AuthController::class, 'login'])->middleware('throttle:login');
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware('throttle:forgot-password');
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware('throttle:reset-password');
});

Route::get('invitations/{token}', [InvitationController::class, 'show'])->middleware('throttle:invitation');
Route::post('invitations/accept', [InvitationController::class, 'accept'])->middleware('throttle:accept-invitation');

// Opened from an email, so there is no session: the signature in the link is the proof.
Route::prefix('service-emails/{client}/stop')
    ->middleware('throttle:stop-service-emails')
    ->withoutMiddleware(EnsureFrontendRequestsAreStateful::class)
    ->group(function () {
        Route::get('/', [ServiceEmailOptOutController::class, 'show'])->name('service-emails.stop');
        Route::post('/', [ServiceEmailOptOutController::class, 'store']);
    });

Route::middleware(['auth:sanctum', 'active'])->group(function () {
    Route::post('auth/logout', [AuthController::class, 'logout']);

    Route::get('account', [AccountController::class, 'show']);
    Route::patch('account', [AccountController::class, 'update']);

    Route::get('search', SearchController::class);

    Route::apiResource('clients', ClientController::class)->except(['destroy']);
    Route::post('clients/{client}/archive', [ClientController::class, 'archive']);
    Route::post('clients/{client}/restore', [ClientController::class, 'restore']);

    Route::apiResource('vehicles', VehicleController::class)->except(['destroy']);
    Route::get('vehicles/{vehicle}/job-files', [VehicleController::class, 'jobFiles']);
    Route::post('vehicles/{vehicle}/transfer', [VehicleController::class, 'transfer']);

    Route::apiResource('work-jobs', WorkJobController::class)->except(['destroy']);
    Route::patch('work-jobs/{workJob}/checklist-items/{item}', [WorkJobController::class, 'updateChecklistItem']);
    Route::post('work-jobs/{workJob}/checklist-items', [WorkJobController::class, 'addChecklistItem']);
    Route::post('work-jobs/{workJob}/parts', [WorkJobController::class, 'addPart']);
    Route::delete('work-jobs/{workJob}/parts/{part}', [WorkJobController::class, 'removePart']);
    Route::post('work-jobs/{workJob}/complete', [WorkJobController::class, 'complete']);
    Route::post('work-jobs/{workJob}/amend', [WorkJobController::class, 'amend']);

    Route::get('attachments', [AttachmentController::class, 'index']);
    Route::post('attachments', [AttachmentController::class, 'store']);
    Route::get('attachments/{attachment}', [AttachmentController::class, 'show']);
    Route::get('attachments/{attachment}/download', [AttachmentController::class, 'download']);
    Route::delete('attachments/{attachment}', [AttachmentController::class, 'destroy']);

    Route::get('reminders', [ReminderController::class, 'index']);
    Route::get('reminders/{reminderDelivery}/preview', [ReminderController::class, 'preview']);

    Route::post('reminders/{reminderDelivery}/send', [ReminderController::class, 'send'])->middleware('throttle:send-reminder');
    Route::post('reminders/{reminderDelivery}/dismiss', [ReminderController::class, 'dismiss']);

    Route::get('service-schedules', [ServiceScheduleController::class, 'index']);

    Route::get('garage-settings', [GarageSettingsController::class, 'show']);
    Route::patch('garage-settings', [GarageSettingsController::class, 'update']);

    Route::get('checklist-templates', [ChecklistTemplateController::class, 'index']);
    Route::post('checklist-templates', [ChecklistTemplateController::class, 'store']);
    Route::patch('checklist-templates/{checklistTemplate}', [ChecklistTemplateController::class, 'update']);

    Route::get('users', [UserManagementController::class, 'index']);
    Route::post('users/{user}/deactivate', [UserManagementController::class, 'deactivate']);
    Route::post('users/{user}/reactivate', [UserManagementController::class, 'reactivate']);

    Route::get('invitations', [InvitationController::class, 'index']);
    Route::post('invitations', [InvitationController::class, 'store']);
    Route::post('invitations/{invitation}/resend', [InvitationController::class, 'resend']);
    Route::post('invitations/{invitation}/revoke', [InvitationController::class, 'revoke']);
});
