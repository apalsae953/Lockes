<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class RunTest extends TestCase
{
    use RefreshDatabase;

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'name' => 'Mi Nuzlocke', 'game_id' => 'kanto', 'game_name' => 'Kanto',
            'vidas_max' => 5, 'vidas_actuales' => 5, 'extra_rules' => ['Monolocke'], 'encounters' => [],
        ], $overrides);
    }

    public function test_a_run_can_be_created_read_updated_and_deleted(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $id = $this->postJson('/api/runs', $this->payload([
            'team' => ['a1', null, null, null, null, null],
            'defeated_bosses' => ['Brock'],
        ]))->assertCreated()->json('id');

        $this->getJson("/api/runs/{$id}")->assertOk()
            ->assertJsonPath('defeated_bosses', ['Brock'])
            ->assertJsonPath('team.0', 'a1');

        $this->patchJson("/api/runs/{$id}", ['name' => 'Otro nombre', 'vidas_actuales' => 4])->assertOk();
        $this->getJson("/api/runs/{$id}")->assertJsonPath('name', 'Otro nombre')->assertJsonPath('vidas_actuales', 4);

        $this->deleteJson("/api/runs/{$id}")->assertOk();
        $this->getJson("/api/runs/{$id}")->assertNotFound();
    }

    public function test_the_list_counts_captures_and_deaths_without_sending_the_encounters(): void
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/runs', $this->payload(['encounters' => [
            ['id' => '1', 'pokemon' => 'pidgey', 'status' => 'Vivo'],
            ['id' => '2', 'pokemon' => 'rattata', 'status' => 'Muerto'],
            ['id' => '3', 'pokemon' => 'zubat', 'status' => 'No Atrapado'],
            ['id' => '4', 'pokemon' => '', 'status' => 'Pendiente'],
            ['id' => '5', 'pokemon' => null, 'status' => 'Pendiente'],
        ]]))->assertCreated();

        $response = $this->getJson('/api/runs')->assertOk()
            ->assertJsonPath('0.captures_count', 2)
            ->assertJsonPath('0.deaths_count', 1);
        $this->assertArrayNotHasKey('encounters', $response->json('0'));
    }

    public function test_other_users_cannot_touch_a_run(): void
    {
        $run = User::factory()->create()->runs()->create($this->payload());
        Sanctum::actingAs(User::factory()->create());

        $this->getJson("/api/runs/{$run->id}")->assertForbidden();
        $this->patchJson("/api/runs/{$run->id}", ['name' => 'x'])->assertForbidden();
        $this->deleteJson("/api/runs/{$run->id}")->assertForbidden();
        $this->getJson('/api/runs')->assertExactJson([]);
    }

    public function test_texts_too_long_for_the_database_are_rejected(): void
    {
        Sanctum::actingAs($user = User::factory()->create());
        $this->postJson('/api/runs', $this->payload(['name' => str_repeat('a', 256)]))->assertUnprocessable();

        $run = $user->runs()->create($this->payload());
        $this->patchJson("/api/runs/{$run->id}", ['name' => str_repeat('a', 256)])->assertUnprocessable();
    }

    public function test_lives_cannot_be_negative(): void
    {
        Sanctum::actingAs(User::factory()->create());
        $this->postJson('/api/runs', $this->payload(['vidas_max' => -3, 'vidas_actuales' => -3]))->assertUnprocessable();
    }
}
