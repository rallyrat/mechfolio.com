<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Auth\LoginRequest;
use App\Models\User;
use App\Services\StaffEmails;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Illuminate\Validation\ValidationException;
use Laravel\Sanctum\PersonalAccessToken;

class AuthController extends Controller
{
    public function login(LoginRequest $request)
    {
        if (! Auth::attempt($request->only('email', 'password'), $request->boolean('remember'))) {
            throw ValidationException::withMessages(['email' => ['These credentials do not match our records.']]);
        }

        $user = $request->user();

        if (! $request->filled('device_name') && $request->hasSession()) {
            $request->session()->regenerate();
        }

        if (! $user->is_active) {
            Auth::logout();

            return ApiResponse::error('Account is deactivated.', status: 403);
        }

        $payload = ['user' => $this->userPayload($user)];
        if ($request->filled('device_name')) {
            $token = $user->createToken($request->input('device_name'));
            $payload['token'] = $token->plainTextToken;
        }

        return ApiResponse::success($payload);
    }

    public function logout(Request $request)
    {
        $token = $request->user()?->currentAccessToken();
        // Cookie/SPA auth uses Sanctum's TransientToken, which cannot be deleted.
        if ($token instanceof PersonalAccessToken) {
            $token->delete();
        }

        Auth::guard('web')->logout();

        if ($request->hasSession()) {
            $request->session()->invalidate();
            $request->session()->regenerateToken();
        }

        return ApiResponse::success(['message' => 'Logged out']);
    }

    public function forgotPassword(Request $request)
    {
        $validated = $request->validate(['email' => ['required', 'email']]);

        Password::sendResetLink(['email' => User::normalizeEmail($validated['email'])]);

        return ApiResponse::success(['message' => 'If that email exists, a reset link has been sent.']);
    }

    public function resetPassword(Request $request, StaffEmails $emails)
    {
        $request->validate([
            'token' => ['required', 'string'],
            'email' => ['required', 'email'],
            'password' => ['required', 'confirmed', 'min:12'],
        ]);

        $status = Password::reset(
            [
                ...$request->only('password', 'password_confirmation', 'token'),
                'email' => User::normalizeEmail($request->string('email')),
            ],
            function ($user, $password) use ($emails) {
                $user->forceFill(['password' => $password])->save();
                $user->tokens()->delete();
                $emails->passwordChanged($user);
            }
        );

        if ($status !== Password::PASSWORD_RESET) {
            throw ValidationException::withMessages(['email' => [__($status)]]);
        }

        return ApiResponse::success(['message' => 'Password reset successful.']);
    }

    private function userPayload($user): array
    {
        return [
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'is_active' => $user->is_active,
        ];
    }
}
