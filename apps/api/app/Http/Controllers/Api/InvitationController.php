<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\InvitationMail;
use App\Models\Invitation;
use App\Services\InvitationService;
use App\Services\StaffEmails;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Throwable;

class InvitationController extends Controller
{
    public function __construct(private readonly InvitationService $invitations, private readonly StaffEmails $emails) {}

    public function index(Request $request)
    {
        if (! $request->user()?->isDeveloper()) {
            return ApiResponse::error('Developer access required.', status: 403);
        }

        $invitations = Invitation::query()
            ->orderByDesc('created_at')
            ->limit(100)
            ->get();

        return ApiResponse::success($invitations);
    }

    public function show(string $token)
    {
        $invitation = $this->invitations->findValidByToken($token);
        if ($invitation === null) {
            return ApiResponse::error('Invitation is invalid or expired.', status: 404);
        }

        return ApiResponse::success([
            'email' => $invitation->email,
            'name' => $invitation->name,
            'expires_at' => $invitation->expires_at->toIso8601String(),
        ]);
    }

    public function accept(Request $request)
    {
        $validated = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'confirmed', 'min:12'],
        ]);

        try {
            $user = $this->invitations->accept($validated['token'], $validated['password']);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        $this->emails->welcome($user);

        return ApiResponse::success([
            'user' => [
                'id' => $user->id,
                'email' => $user->email,
                'name' => $user->name,
            ],
        ], status: 201);
    }

    public function store(Request $request)
    {
        if (! $request->user()?->isDeveloper()) {
            return ApiResponse::error('Developer access required.', status: 403);
        }
        $validated = $request->validate([
            'email' => ['required', 'email', 'max:255'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        try {
            $result = $this->invitations->invite($request->user(), $validated['email'], $validated['name']);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }
        $this->sendInvitationMail($result['invitation'], $result['token']);

        return ApiResponse::success([
            'invitation' => $result['invitation'],
        ], status: 201);
    }

    public function resend(Invitation $invitation, Request $request)
    {
        if (! $request->user()?->isDeveloper()) {
            return ApiResponse::error('Developer access required.', status: 403);
        }
        try {
            $result = $this->invitations->resend($invitation, $request->user());
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        $this->sendInvitationMail($result['invitation'], $result['token']);

        return ApiResponse::success([
            'invitation' => $result['invitation'],
        ]);
    }

    /** The invitation is kept when the email fails: `sent_at` stays empty and it can be sent again. */
    private function sendInvitationMail(Invitation $invitation, string $plainToken): void
    {
        $base = rtrim((string) config('app.frontend_url', config('app.url')), '/');
        $acceptUrl = $base.'/accept-invitation?token='.urlencode($plainToken);
        try {
            Mail::to($invitation->email)->send(new InvitationMail($invitation, $plainToken, $acceptUrl));
        } catch (Throwable $e) {
            report($e);

            return;
        }
        $invitation->update(['sent_at' => now()]);
    }

    public function revoke(Invitation $invitation)
    {
        if (! request()->user()?->isDeveloper()) {
            return ApiResponse::error('Developer access required.', status: 403);
        }
        try {
            $this->invitations->revoke($invitation);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

        return ApiResponse::success(['revoked' => true]);
    }
}
