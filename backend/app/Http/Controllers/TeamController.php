<?php

namespace App\Http\Controllers;

use App\Models\Team;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

class TeamController extends Controller
{
    /**
     * Devuelve todos los equipos del usuario autenticado.
     */
    public function index()
    {
        $teams = Auth::user()->teams()->orderBy('id')->get();
        return response()->json($teams);
    }

    /**
     * Crea un nuevo equipo.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:40',
            'pokemon' => 'nullable|array',
            'folder' => 'nullable|string|max:50',
        ]);

        $team = Auth::user()->teams()->create($validated);

        return response()->json($team, 201);
    }

    /**
     * Actualiza un equipo existente.
     */
    public function update(Request $request, Team $team)
    {
        if ($team->user_id !== Auth::id()) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:40',
            'pokemon' => 'sometimes|nullable|array',
            'folder' => 'sometimes|nullable|string|max:50',
        ]);

        $team->update($validated);

        return response()->json($team);
    }

    /**
     * Elimina un equipo.
     */
    public function destroy(Team $team)
    {
        if ($team->user_id !== Auth::id()) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $team->delete();

        return response()->json(['message' => 'Equipo eliminado']);
    }

    /**
     * Sube a la cuenta los equipos creados como invitado (localStorage).
     * Se añaden a los que ya hubiera; los idénticos se saltan, para que repetir
     * la petición no los duplique. Devuelve todos los equipos de la cuenta.
     */
    public function sync(Request $request)
    {
        $validated = $request->validate([
            'teams' => 'required|array',
            'teams.*.name' => 'required|string|max:40',
            'teams.*.pokemon' => 'nullable|array',
            'teams.*.folder' => 'nullable|string|max:50',
        ]);

        $user = Auth::user();

        DB::transaction(function () use ($user, $validated) {
            $existing = $user->teams()->get();

            foreach ($validated['teams'] as $teamData) {
                $attributes = [
                    'name' => $teamData['name'],
                    'pokemon' => $teamData['pokemon'] ?? array_fill(0, 6, null),
                    'folder' => $teamData['folder'] ?? null,
                ];

                $match = $existing->search(fn (Team $team) => $team->only(['name', 'pokemon', 'folder']) == $attributes);

                if ($match !== false) {
                    $existing->forget($match); // cada equipo guardado solo cuenta una vez
                    continue;
                }

                $user->teams()->create($attributes);
            }
        });

        return response()->json([
            'message' => 'Equipos sincronizados correctamente',
            'teams' => $user->teams()->orderBy('id')->get(),
        ]);
    }
}
