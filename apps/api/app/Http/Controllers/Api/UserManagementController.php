<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\InvitationService;
use App\Support\ApiResponse;
use Illuminate\Http\Request;

class UserManagementController extends Controller
{
    public function __construct(private readonly InvitationService $invitations) {}

    public function index()
    {
        $this->authorize('manage', User::class);

        return ApiResponse::success(User::query()->orderBy('name')->get(['id', 'name', 'email', 'role', 'is_active', 'created_at']));
    }

    public function deactivate(User $user, Request $request)
    {
        $this->authorize('manage', User::class);
        if ($user->isDeveloper() && User::query()->where('role', 'developer')->where('is_active', true)->count() <= 1) {
            return ApiResponse::error('Cannot deactivate the last active developer.', status: 422);
        }

        $this->invitations->deactivate($user);

        return ApiResponse::success(['deactivated' => true]);
    }

    public function reactivate(User $user)
    {
        $this->authorize('manage', User::class);
        $this->invitations->reactivate($user);

        return ApiResponse::success([
            'user' => $user->fresh()->only(['id', 'name', 'email', 'role', 'is_active', 'created_at']),
        ]);
    }
}
