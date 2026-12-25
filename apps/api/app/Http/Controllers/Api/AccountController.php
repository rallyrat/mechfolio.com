<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\StaffEmails;
use App\Support\ApiResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class AccountController extends Controller
{
    public function show(Request $request)
    {
        $user = $request->user();

        return ApiResponse::success([
            'id' => $user->id,
            'name' => $user->name,
            'email' => $user->email,
            'role' => $user->role->value,
            'is_active' => $user->is_active,
        ]);
    }

    public function update(Request $request, StaffEmails $emails)
    {
        $user = $request->user();
        $validated = $request->validate([
            'name' => ['sometimes', 'string', 'max:255'],
            'password' => ['sometimes', 'confirmed', 'min:12'],
            'current_password' => ['required_with:password', 'string'],
        ]);

        $oldName = $user->name;
        if (isset($validated['name'])) {
            $user->name = $validated['name'];
        }

        if (isset($validated['password'])) {
            if (! Hash::check($validated['current_password'], $user->password)) {
                throw ValidationException::withMessages(['current_password' => ['Current password is incorrect.']]);
            }
            $user->password = $validated['password'];
        }

        $user->save();

        if ($user->name !== $oldName) {
            $emails->nameChanged($user, $oldName);
        }
        if (isset($validated['password'])) {
            $emails->passwordChanged($user);
        }

        return ApiResponse::success(['updated' => true]);
    }
}
