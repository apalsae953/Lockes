<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;
use Illuminate\Http\Request;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->trustProxies(at: '*');
        $middleware->validateCsrfTokens(except: [
            'auth/google',
            'auth/google/callback',
            'api/*'
        ]);
        // Laravel no tiene pantalla de login propia: está en la web.
        $middleware->redirectGuestsTo(fn () => rtrim(config('app.frontend_url'), '/') . '/#/login');
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // La API responde siempre en JSON, aunque el cliente no mande "Accept".
        $exceptions->shouldRenderJsonWhen(
            fn (Request $request) => $request->is('api/*') || $request->expectsJson()
        );
    })->create();