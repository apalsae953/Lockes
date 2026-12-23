<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AppTest extends TestCase
{
    use RefreshDatabase;

    public function test_the_home_page_identifies_the_api(): void
    {
        $this->get('/')->assertOk()->assertJson(['app' => 'Lockes API']);
    }

    public function test_the_health_check_queries_the_database(): void
    {
        $this->getJson('/api/health')->assertOk()->assertJson(['status' => 'ok']);
    }

    public function test_debug_is_always_off_on_render(): void
    {
        putenv('RENDER=true');
        try {
            $config = require base_path('config/app.php');
        } finally {
            putenv('RENDER');
        }

        $this->assertFalse($config['debug']);
    }
}
