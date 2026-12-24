<?php

namespace Tests\Feature;

use App\Enums\UserRole;
use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class PasswordResetTest extends TestCase
{
    use RefreshDatabase;

    public function test_reset_email_links_to_the_web_app_and_the_link_works(): void
    {
        config(['app.frontend_url' => 'https://garage.example.com']);
        Notification::fake();
        $user = User::factory()->create([
            'email' => 'mechanic+one@example.com',
            'role' => UserRole::User,
            'is_active' => true,
        ]);

        $this->postJson('/api/auth/forgot-password', ['email' => $user->email])->assertOk();

        $url = null;
        Notification::assertSentTo($user, ResetPassword::class, function (ResetPassword $notification) use ($user, &$url) {
            $url = $notification->toMail($user)->actionUrl;

            return true;
        });

        $this->assertStringStartsWith('https://garage.example.com/reset-password?', $url);
        parse_str((string) parse_url($url, PHP_URL_QUERY), $query);
        $this->assertSame($user->email, $query['email']);

        $this->postJson('/api/auth/reset-password', [
            'token' => $query['token'],
            'email' => $query['email'],
            'password' => 'a-new-long-password',
            'password_confirmation' => 'a-new-long-password',
        ])->assertOk();

        $this->assertTrue(Hash::check('a-new-long-password', $user->refresh()->password));
    }

    public function test_reset_email_is_sent_without_error(): void
    {
        $user = User::factory()->create(['role' => UserRole::User, 'is_active' => true]);

        $this->postJson('/api/auth/forgot-password', ['email' => $user->email])->assertOk();
    }
}
