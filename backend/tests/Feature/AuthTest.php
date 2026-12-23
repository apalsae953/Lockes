<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Laravel\Sanctum\Sanctum;
use Laravel\Socialite\Facades\Socialite;
use Laravel\Socialite\Two\User as GoogleUser;
use Mockery;
use Tests\TestCase;

class AuthTest extends TestCase
{
    use RefreshDatabase;

    private function fakeGoogleUser(array $overrides = []): void
    {
        $data = array_merge([
            'id' => 'google-123',
            'name' => 'Ash',
            'email' => 'ash@example.com',
            'avatar' => 'https://example.com/ash.png',
            'email_verified' => true,
        ], $overrides);

        $googleUser = (new GoogleUser)->setRaw($data)->map([
            'id' => $data['id'],
            'name' => $data['name'],
            'email' => $data['email'],
            'avatar' => $data['avatar'],
        ]);

        $provider = Mockery::mock();
        $provider->shouldReceive('stateless')->andReturnSelf();
        $provider->shouldReceive('user')->andReturn($googleUser);
        Socialite::shouldReceive('driver')->with('google')->andReturn($provider);
    }

    public function test_register_creates_the_user_with_a_lowercase_email(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Ash', 'email' => 'Ash@Example.com', 'password' => 'pikachu-25',
        ])->assertCreated()->assertJsonStructure(['user' => ['id', 'name', 'email'], 'token']);

        $user = User::sole();
        $this->assertSame('ash@example.com', $user->email);
        $this->assertTrue(Hash::check('pikachu-25', $user->password));
    }

    public function test_register_rejects_an_email_that_only_differs_in_case(): void
    {
        User::factory()->create(['email' => 'Ash@Example.com']);

        $this->postJson('/api/register', [
            'name' => 'Otro', 'email' => 'ash@example.com', 'password' => 'pikachu-25',
        ])->assertUnprocessable()->assertJsonPath('message', 'Ya existe una cuenta con ese email.');
    }

    public function test_register_errors_are_in_spanish(): void
    {
        $this->postJson('/api/register', [
            'name' => 'Ash', 'email' => 'ash@example.com', 'password' => 'corta',
        ])->assertUnprocessable()->assertJsonPath('message', 'La contraseña debe tener al menos 8 caracteres.');
    }

    public function test_login_ignores_the_case_of_the_email(): void
    {
        User::factory()->create(['email' => 'Ash@Example.com', 'password' => 'pikachu-25']);

        $this->postJson('/api/login', ['email' => 'ash@example.com', 'password' => 'pikachu-25'])
            ->assertOk()->assertJsonStructure(['user', 'token']);
    }

    public function test_login_rejects_a_wrong_password(): void
    {
        User::factory()->create(['email' => 'ash@example.com']);

        $this->postJson('/api/login', ['email' => 'ash@example.com', 'password' => 'mala'])->assertUnauthorized();
    }

    public function test_login_is_rate_limited_per_email(): void
    {
        User::factory()->create(['email' => 'ash@example.com', 'password' => 'pikachu-25']);

        for ($i = 0; $i < 10; $i++) {
            $this->postJson('/api/login', ['email' => 'ash@example.com', 'password' => 'mala'])->assertUnauthorized();
        }

        $this->postJson('/api/login', ['email' => 'ash@example.com', 'password' => 'mala'])
            ->assertTooManyRequests()
            ->assertJsonPath('message', 'Demasiados intentos. Espera un minuto y vuelve a probar.');

        // El límite de una cuenta no bloquea a las demás, aunque compartan proxy.
        $this->postJson('/api/login', ['email' => 'misty@example.com', 'password' => 'mala'])->assertUnauthorized();
    }

    public function test_protected_routes_answer_401_json_even_without_accept_header(): void
    {
        $this->get('/api/runs')->assertUnauthorized()->assertJsonStructure(['message']);
    }

    public function test_logout_revokes_the_token(): void
    {
        $user = User::factory()->create();
        $token = $user->createToken('auth_token')->plainTextToken;

        $this->withToken($token)->postJson('/api/logout')->assertOk();
        $this->assertSame(0, $user->tokens()->count());
    }

    public function test_profile_name_can_be_updated(): void
    {
        Sanctum::actingAs($user = User::factory()->create());

        $this->putJson('/api/profile', ['name' => 'Rojo'])->assertOk()->assertJsonPath('user.name', 'Rojo');
        $this->assertSame('Rojo', $user->fresh()->name);
    }

    public function test_google_login_creates_a_user_and_returns_to_the_app(): void
    {
        config(['app.frontend_url' => 'https://web.test']);
        $this->fakeGoogleUser();

        $response = $this->get('/auth/google/callback?state=platform%3Dweb');

        $this->assertStringStartsWith('https://web.test/#/login-success?token=', $response->headers->get('Location'));
        $this->assertSame('google-123', User::sole()->google_id);
    }

    public function test_google_login_finds_the_user_by_google_id_when_the_email_changed(): void
    {
        $user = User::factory()->create(['email' => 'viejo@example.com', 'google_id' => 'google-123']);
        $this->fakeGoogleUser(['email' => 'nuevo@example.com']);

        $this->get('/auth/google/callback?state=platform%3Dweb')->assertRedirect();

        $this->assertSame(1, User::count());
        $this->assertSame(1, $user->tokens()->count());
    }

    public function test_google_login_links_an_existing_account_without_changing_its_name(): void
    {
        $user = User::factory()->create(['email' => 'Ash@Example.com', 'name' => 'Mi apodo']);
        $this->fakeGoogleUser();

        $this->get('/auth/google/callback?state=platform%3Dmobile')
            ->assertRedirectContains('lockes://login-success?token=');

        $user->refresh();
        $this->assertSame(1, User::count());
        $this->assertSame('google-123', $user->google_id);
        $this->assertSame('Mi apodo', $user->name);
    }

    public function test_google_login_rejects_an_unverified_email(): void
    {
        config(['app.frontend_url' => 'https://web.test']);
        User::factory()->create(['email' => 'ash@example.com']);
        $this->fakeGoogleUser(['email_verified' => false]);

        $this->get('/auth/google/callback?state=platform%3Dweb')
            ->assertRedirect('https://web.test/#/login?error=auth_failed');
        $this->assertNull(User::sole()->google_id);
    }

    public function test_google_failure_returns_to_a_route_that_exists(): void
    {
        config(['app.frontend_url' => 'https://web.test']);
        Socialite::shouldReceive('driver')->andThrow(new \RuntimeException('fallo'));

        $this->get('/auth/google/callback')->assertRedirect('https://web.test/#/login?error=auth_failed');
        $this->get('/auth/google/callback?state=platform%3Dmobile')->assertRedirect('lockes://login?error=auth_failed');
    }

    public function test_google_requests_verify_tls_certificates(): void
    {
        $this->assertStringNotContainsString(
            "'verify' => false",
            file_get_contents(app_path('Http/Controllers/AuthController.php')),
        );
    }
}
