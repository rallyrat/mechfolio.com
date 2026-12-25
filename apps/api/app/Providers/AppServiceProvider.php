<?php

namespace App\Providers;

use App\Models\User;
use Illuminate\Auth\Notifications\ResetPassword;
use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Symfony\Component\HttpFoundation\Response;

class AppServiceProvider extends ServiceProvider
{
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        RateLimiter::for('api', function (Request $request) {
            return Limit::perMinute(120)->by($request->user()?->id ?: $request->ip());
        });
        $this->limitPublicEndpoints();

        // The reset form lives in the web app, so there is no password.reset route to link to.
        ResetPassword::createUrlUsing(function (User $user, string $token) {
            $base = rtrim((string) config('app.frontend_url', config('app.url')), '/');

            return $base.'/reset-password?'.http_build_query(['token' => $token, 'email' => $user->email]);
        });

        ResetPassword::toMailUsing(function (User $user, string $token) {
            $url = call_user_func(ResetPassword::$createUrlCallback, $user, $token);

            return (new MailMessage)
                ->subject('Reset your Mechfolio password')
                ->action('Choose a new password', $url)
                ->view(['mail.reset-password', 'mail.text'], [
                    'template' => 'mail.reset-password',
                    'name' => $user->name,
                    'minutes' => (int) config('auth.passwords.'.config('auth.defaults.passwords').'.expire'),
                ]);
        });
    }

    /**
     * One counter per endpoint, so wrong passwords never use up the attempts for "Forgot password".
     * A whole garage shares one internet address, so people are counted by email as well.
     */
    private function limitPublicEndpoints(): void
    {
        $person = function (Request $request): string {
            $email = $request->input('email');

            return User::normalizeEmail(is_string($email) ? $email : '').'|'.$request->ip();
        };

        // Only failures count: nobody is locked out by signing in.
        $failed = fn (Response $response) => $response->getStatusCode() === 422;
        RateLimiter::for('login', fn (Request $request) => [
            Limit::perMinute(10)->by('person:'.$person($request))->after($failed),
            Limit::perMinute(30)->by('address:'.$request->ip())->after($failed),
        ]);
        RateLimiter::for('forgot-password', fn (Request $request) => [
            Limit::perMinute(5)->by('person:'.$person($request)),
            Limit::perMinute(20)->by('address:'.$request->ip()),
        ]);
        RateLimiter::for('reset-password', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
        RateLimiter::for('invitation', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));
        RateLimiter::for('accept-invitation', fn (Request $request) => Limit::perMinute(10)->by($request->ip()));
        RateLimiter::for('stop-service-emails', fn (Request $request) => Limit::perMinute(20)->by($request->ip()));
        RateLimiter::for('send-reminder', fn (Request $request) => Limit::perMinute(20)->by($request->user()?->id ?: $request->ip()));
    }
}
