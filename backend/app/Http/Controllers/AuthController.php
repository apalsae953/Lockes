<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Laravel\Socialite\Contracts\User as GoogleUser;
use Laravel\Socialite\Facades\Socialite;

class AuthController extends Controller
{
    private const MESSAGES = [
        'name.required' => 'Escribe un nombre.',
        'name.max' => 'El nombre es demasiado largo.',
        'email.required' => 'Escribe tu email.',
        'email.email' => 'El email no es válido.',
        'email.max' => 'El email es demasiado largo.',
        'password.required' => 'Escribe tu contraseña.',
        'password.min' => 'La contraseña debe tener al menos 8 caracteres.',
    ];

    public function forgotPassword(Request $request)
    {
        $request->validate(['email' => 'required|email']);

        // Buscamos si el usuario existe antes para dar un mensaje claro
        $user = User::where('email', $request->email)->first();
        if (!$user) {
            return response()->json(['message' => 'No encontramos ningún entrenador con ese email.'], 404);
        }

        $status = Password::sendResetLink(
            $request->only('email')
        );

        return $status === Password::RESET_LINK_SENT
            ? response()->json(['message' => 'Enlace de restablecimiento enviado.'])
            : response()->json(['message' => 'No se pudo enviar el enlace.'], 400);
    }

    public function resetPassword(Request $request)
    {
        $request->validate([
            'token' => 'required',
            'email' => 'required|email',
            'password' => 'required|string|min:8',
            'password_confirmation' => 'required|same:password',
        ]);

        $status = Password::reset(
            $request->only('email', 'password', 'password_confirmation', 'token'),
            function ($user, $password) {
                $user->forceFill([
                    'password' => Hash::make($password)
                ])->setRememberToken(Str::random(60));

                $user->save();
            }
        );

        return $status === Password::PASSWORD_RESET
            ? response()->json(['message' => 'Contraseña restablecida correctamente.'])
            : response()->json(['message' => 'No se pudo restablecer la contraseña. El enlace podría haber caducado.'], 400);
    }

    public function register(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|email|max:255',
            'password' => 'required|string|min:8',
        ], self::MESSAGES);

        if ($this->findByEmail($validated['email'])) {
            throw ValidationException::withMessages(['email' => 'Ya existe una cuenta con ese email.']);
        }

        $user = User::create([
            'name' => $validated['name'],
            'email' => Str::lower($validated['email']),
            'password' => $validated['password'], // el modelo la cifra (cast "hashed")
        ]);

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token
        ], 201);
    }

    public function login(Request $request)
    {
        $credentials = $request->validate([
            'email' => 'required|string|email',
            'password' => 'required|string',
        ], self::MESSAGES);

        // Validación manual sin sesiones (compatible con Brave y cualquier navegador)
        $user = $this->findByEmail($credentials['email']);

        if (!$user || !Hash::check($credentials['password'], $user->password)) {
            return response()->json(['message' => 'Credenciales inválidas'], 401);
        }

        $token = $user->createToken('auth_token')->plainTextToken;

        return response()->json([
            'user' => $user,
            'token' => $token
        ]);
    }

    public function logout(Request $request)
    {
        // Borramos el token actual del usuario (auth basado en tokens)
        $request->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Sesión cerrada']);
    }

    public function me(Request $request)
    {
        return response()->json(['user' => $request->user()]);
    }

    // --- Google OAuth ---
    public function redirectToGoogle(Request $request)
    {
        $platform = $request->query('platform') === 'mobile' ? 'mobile' : 'web';

        return Socialite::driver('google')
            ->stateless()
            ->with(['state' => 'platform=' . $platform])
            ->redirect();
    }

    public function handleGoogleCallback(Request $request)
    {
        $base = $this->isMobileCallback($request)
            ? 'lockes://'
            : rtrim(config('app.frontend_url'), '/') . '/#/';

        try {
            $user = $this->userFromGoogle(Socialite::driver('google')->stateless()->user());
            $token = $user->createToken('auth_token')->plainTextToken;

            return redirect()->away($base . 'login-success?token=' . urlencode($token));
        } catch (\Throwable $e) {
            Log::error('Google Auth Error: ' . $e->getMessage());

            return redirect()->away($base . 'login?error=auth_failed');
        }
    }

    private function isMobileCallback(Request $request): bool
    {
        $state = $request->query('state');
        parse_str(is_string($state) ? $state : '', $params);

        return ($params['platform'] ?? 'web') === 'mobile';
    }

    /**
     * Busca (o crea) la cuenta del usuario de Google. El id de Google manda sobre
     * el email, que puede cambiar.
     */
    private function userFromGoogle(GoogleUser $googleUser): User
    {
        $user = User::where('google_id', $googleUser->getId())->first();

        if (!$user) {
            // Un email sin verificar no demuestra que la cuenta sea suya.
            if (($googleUser->getRaw()['email_verified'] ?? true) === false) {
                throw new \RuntimeException('El email de Google no está verificado.');
            }

            $user = $this->findByEmail($googleUser->getEmail());
        }

        if (!$user) {
            return User::create([
                'email' => Str::lower($googleUser->getEmail()),
                'name' => $googleUser->getName() ?: 'Entrenador',
                'google_id' => $googleUser->getId(),
                'avatar' => $googleUser->getAvatar(),
                'password' => Str::random(40),
            ]);
        }

        // El nombre no se toca: puede haberlo cambiado en su perfil.
        $user->update([
            'google_id' => $googleUser->getId(),
            'avatar' => $googleUser->getAvatar(),
        ]);

        return $user;
    }

    /**
     * Postgres distingue mayúsculas y hay cuentas antiguas guardadas con ellas:
     * primero la coincidencia exacta y, si no hay, sin distinguirlas.
     */
    private function findByEmail(string $email): ?User
    {
        return User::where('email', $email)->first()
            ?? User::whereRaw('lower(email) = ?', [Str::lower($email)])->first();
    }

    public function updateProfile(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
        ], self::MESSAGES);

        $user = $request->user();
        $user->update([
            'name' => $request->name,
        ]);

        return response()->json([
            'user' => $user,
            'message' => 'Perfil actualizado correctamente'
        ]);
    }
}
