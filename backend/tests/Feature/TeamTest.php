<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TeamTest extends TestCase
{
    use RefreshDatabase;

    private const EMPTY = [null, null, null, null, null, null];

    public function test_sync_adds_local_teams_even_if_the_account_already_has_some(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        $user->teams()->create(['name' => 'En la nube', 'pokemon' => self::EMPTY]);

        $response = $this->postJson('/api/teams/sync', ['teams' => [
            ['name' => 'Del invitado', 'pokemon' => [['id' => 25, 'name' => 'pikachu'], null, null, null, null, null]],
        ]])->assertSuccessful();

        $this->assertEqualsCanonicalizing(['En la nube', 'Del invitado'], array_column($response->json('teams'), 'name'));
        $this->assertSame(2, $user->teams()->count());
    }

    public function test_repeating_a_sync_does_not_duplicate_teams(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        $teams = ['teams' => [
            ['name' => 'Equipo 1', 'pokemon' => [['id' => 25, 'name' => 'pikachu'], null, null, null, null, null]],
            ['name' => 'Equipo 2', 'pokemon' => self::EMPTY, 'folder' => 'Kanto'],
        ]];

        $this->postJson('/api/teams/sync', $teams)->assertSuccessful();
        $this->postJson('/api/teams/sync', $teams)->assertSuccessful();

        $this->assertSame(2, $user->teams()->count());
    }

    public function test_a_failed_sync_saves_nothing(): void
    {
        Sanctum::actingAs($user = User::factory()->create());

        $this->postJson('/api/teams/sync', ['teams' => [
            ['name' => 'Bueno'], ['name' => str_repeat('a', 41)],
        ]])->assertUnprocessable();

        $this->assertSame(0, $user->teams()->count());
    }

    public function test_teams_are_listed_in_creation_order(): void
    {
        Sanctum::actingAs(User::factory()->create());
        foreach (['Uno', 'Dos', 'Tres'] as $name) {
            $this->postJson('/api/teams', ['name' => $name, 'pokemon' => self::EMPTY])->assertCreated();
        }

        $this->assertSame(['Uno', 'Dos', 'Tres'], array_column($this->getJson('/api/teams')->json(), 'name'));
    }

    public function test_other_users_cannot_touch_a_team(): void
    {
        $team = User::factory()->create()->teams()->create(['name' => 'Ajeno']);
        Sanctum::actingAs(User::factory()->create());

        $this->putJson("/api/teams/{$team->id}", ['name' => 'x'])->assertForbidden();
        $this->deleteJson("/api/teams/{$team->id}")->assertForbidden();
    }
}
