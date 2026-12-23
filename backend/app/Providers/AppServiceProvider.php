<?php

namespace App\Providers;

use Illuminate\Cache\RateLimiting\Limit;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\ServiceProvider;
use Illuminate\Support\Str;
use Illuminate\Auth\Notifications\ResetPassword;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    public function boot(): void
    {
        if (config('app.env') === 'production' || str_contains(config('app.url'), 'onrender.com')) {
            \URL::forceScheme('https');
        }

        // Forzamos la configuración de cookies para que funcione en Render + Vercel
        if (isset($_SERVER['HTTP_X_FORWARDED_PROTO']) && $_SERVER['HTTP_X_FORWARDED_PROTO'] === 'https') {
            config([
                'session.secure' => true,
                'session.same_site' => 'none',
            ]);
        }

        $tooMany = fn () => response()->json([
            'message' => 'Demasiados intentos. Espera un minuto y vuelve a probar.',
        ], 429);

        // Por cuenta, además de por IP: la IP llega en una cabecera que el
        // cliente puede falsificar.
        RateLimiter::for('login', function (Request $request) use ($tooMany) {
            $email = Str::lower((string) $request->string('email'));

            return [
                Limit::perMinute(10)->by("login|{$email}|{$request->ip()}")->response($tooMany),
                Limit::perMinute(60)->by("login|{$email}")->response($tooMany),
            ];
        });
        RateLimiter::for('register', fn (Request $request) => Limit::perMinute(10)
            ->by("register|{$request->ip()}")
            ->response($tooMany));

        // Recuperación de contraseña deshabilitada temporalmente
        // ResetPassword::createUrlUsing(function ($user, string $token) {
        //     return config('app.frontend_url') . '/reset-password?token=' . $token . '&email=' . $user->email;
        // });
    }
}
