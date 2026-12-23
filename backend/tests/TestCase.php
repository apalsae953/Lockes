<?php

namespace Tests;

use Illuminate\Foundation\Testing\TestCase as BaseTestCase;
use RuntimeException;

abstract class TestCase extends BaseTestCase
{
    /**
     * Seguro: el .env local puede apuntar a la base de datos de producción y
     * RefreshDatabase borra todas las tablas. Se comprueba antes de cada test
     * (los traits se ejecutan después de crear la aplicación).
     */
    public function createApplication()
    {
        $app = parent::createApplication();

        $connection = $app['config']->get('database.default');
        $database = $app['config']->get("database.connections.{$connection}.database");

        if ($connection !== 'sqlite' || $database !== ':memory:') {
            throw new RuntimeException("Los tests solo pueden usar SQLite en memoria, no [{$connection}].");
        }

        return $app;
    }
}
