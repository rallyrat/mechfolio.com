<?php

namespace App\Services;

use App\Enums\UserRole;
use App\Models\Invitation;
use App\Models\User;
use Illuminate\Support\Facades\Config;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use InvalidArgumentException;

final class InvitationService
{
    /**
     * Replaces any invitation this person still has open.
     *
     * @return array{invitation: Invitation, token: string}
     */
    public function invite(User $inviter, string $email, string $name): array
    {
        $email = User::normalizeEmail($email);
        $this->assertNoAccount($email);

        return DB::transaction(function () use ($inviter, $email, $name) {
            Invitation::query()
                ->where('email', $email)
                ->whereNull('accepted_at')
                ->whereNull('revoked_at')
                ->update(['revoked_at' => now()]);

            return $this->create($inviter, $email, $name);
        });
    }

    private function assertNoAccount(string $email): void
    {
        $account = User::query()->where('email', $email)->first();
        if ($account !== null) {
            throw new InvalidArgumentException($account->is_active
                ? 'This person already has an account.'
                : 'This person’s account is switched off. Reactivate them in Team instead.');
        }
    }

    private function create(User $inviter, string $email, string $name): array
    {
        $plainToken = Str::random(64);
        $invitation = Invitation::query()->create([
            'email' => $email,
            'name' => trim($name),
            'token_hash' => hash('sha256', $plainToken),
            'invited_by' => $inviter->id,
            'expires_at' => now()->addDays((int) Config::get('mechfolio.invitation_expiry_days', 7)),
        ]);

        return ['invitation' => $invitation, 'token' => $plainToken];
    }

    public function resend(Invitation $invitation, User $inviter): array
    {
        if ($invitation->accepted_at !== null) {
            throw new InvalidArgumentException('Invitation already accepted.');
        }

        return $this->invite($inviter, $invitation->email, $invitation->name);
    }

    public function revoke(Invitation $invitation): void
    {
        if ($invitation->accepted_at !== null) {
            throw new InvalidArgumentException('Invitation already accepted.');
        }

        $invitation->update(['revoked_at' => now()]);
    }

    public function findValidByToken(string $plainToken): ?Invitation
    {
        $hash = hash('sha256', $plainToken);

        $invitation = Invitation::query()
            ->where('token_hash', $hash)
            ->whereNull('accepted_at')
            ->whereNull('revoked_at')
            ->where('expires_at', '>', now())
            ->first();

        return $invitation;
    }

    public function accept(string $plainToken, string $password): User
    {
        return DB::transaction(function () use ($plainToken, $password) {
            $invitation = $this->findValidByToken($plainToken);
            if ($invitation === null) {
                throw new InvalidArgumentException('Invitation is invalid or expired.');
            }

            if (User::query()->where('email', $invitation->email)->exists()) {
                throw new InvalidArgumentException('An account already exists for this email.');
            }

            $user = User::query()->create([
                'name' => $invitation->name,
                'email' => $invitation->email,
                'password' => $password,
                'role' => UserRole::User,
                'is_active' => true,
            ]);

            $invitation->update(['accepted_at' => now()]);

            return $user;
        });
    }

    public function deactivate(User $user): void
    {
        $user->is_active = false;
        $user->save();
        $user->tokens()->delete();
    }

    public function reactivate(User $user): void
    {
        $user->is_active = true;
        $user->save();
    }

    public function hashToken(string $plainToken): string
    {
        return hash('sha256', $plainToken);
    }
}
