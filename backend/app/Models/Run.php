<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Support\Collection;

#[Fillable(['name', 'game_id', 'game_name', 'vidas_max', 'vidas_actuales', 'extra_rules', 'encounters', 'team', 'custom_bosses', 'defeated_bosses'])]
class Run extends Model
{
    protected function casts(): array
    {
        return [
            'extra_rules' => 'array',
            'encounters' => 'array',
            'team' => 'array',
            'custom_bosses' => 'array',
            'defeated_bosses' => 'array',
        ];
    }

    protected $appends = ['captures_count', 'deaths_count'];

    /** Pokémon conseguidos: ni rutas vacías ni los que escaparon. */
    private function captures(): Collection
    {
        return collect($this->encounters ?? [])
            ->filter(fn ($encounter) => !empty($encounter['pokemon']) && ($encounter['status'] ?? null) !== 'No Atrapado');
    }

    public function getCapturesCountAttribute(): int
    {
        return $this->captures()->count();
    }

    public function getDeathsCountAttribute(): int
    {
        return $this->captures()->where('status', 'Muerto')->count();
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}

