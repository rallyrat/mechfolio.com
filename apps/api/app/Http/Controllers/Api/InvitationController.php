<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Mail\InvitationMail;
use App\Models\Invitation;
use App\Models\User;
use App\Services\InvitationService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\RateLimiter;

class InvitationController extends Controller
{
    public function __construct(private readonly InvitationService $invitations) {}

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
        $key = 'invite-accept:'.$request->ip();
        if (RateLimiter::tooManyAttempts($key, 10)) {
            return ApiResponse::error('Too many attempts.', status: 429);
        }
        RateLimiter::hit($key, 60);

        $validated = $request->validate([
            'token' => ['required', 'string'],
            'password' => ['required', 'confirmed', 'min:12'],
        ]);

        try {
            $user = $this->invitations->accept($validated['token'], $validated['password']);
        } catch (\InvalidArgumentException $e) {
            return ApiResponse::error($e->getMessage(), status: 422);
        }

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
            'email' => ['required', 'email'],
            'name' => ['required', 'string', 'max:255'],
        ]);

        if (User::query()->where('email', mb_strtolower(trim($validated['email'])))->where('is_active', true)->exists()) {
            return ApiResponse::error('An active account already exists for this email.', status: 422);
        }

        Invitation::query()
            ->where('email', mb_strtolower(trim($validated['email'])))
            ->whereNull('accepted_at')
            ->whereNull('revoked_at')
            ->update(['revoked_at' => now()]);

        $result = $this->invitations->create($request->user(), $validated['email'], $validated['name']);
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

    private function sendInvitationMail(Invitation $invitation, string $plainToken): void
    {
        $base = rtrim((string) config('app.frontend_url', config('app.url')), '/');
        $acceptUrl = $base.'/accept-invitation?token='.urlencode($plainToken);
        Mail::to($invitation->email)->send(new InvitationMail($invitation, $plainToken, $acceptUrl));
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
