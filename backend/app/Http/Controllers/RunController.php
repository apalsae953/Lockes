<?php

namespace App\Http\Controllers;

use App\Models\Run;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class RunController extends Controller
{
    public function index()
    {
        // Solo las columnas que usa la lista. "encounters" hace falta para contar
        // capturas y bajas, pero no se envía al cliente porque pesa mucho.
        $runs = Auth::user()->runs()
            ->select('id', 'user_id', 'name', 'game_id', 'game_name', 'vidas_max', 'vidas_actuales', 'encounters', 'created_at')
            ->latest()
            ->get()
            ->makeHidden('encounters');

        return response()->json($runs);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'game_id' => 'required|string|max:255',
            'game_name' => 'required|string|max:255',
            'vidas_max' => 'nullable|integer|min:0|max:9999',
            'vidas_actuales' => 'nullable|integer|min:0|max:9999',
            'extra_rules' => 'nullable|array',
            'encounters' => 'nullable|array',
            'team' => 'nullable|array',
            'custom_bosses' => 'nullable|array',
            'defeated_bosses' => 'nullable|array',
        ]);

        $run = Auth::user()->runs()->create($validated);

        return response()->json($run, 201);
    }

    public function show(Run $run)
    {
        if ($run->user_id !== Auth::id()) {
            return response()->json(['message' => 'No autorizado'], 403);
        }
        return response()->json($run);
    }

    public function update(Request $request, Run $run)
    {
        if ($run->user_id !== Auth::id()) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $validated = $request->validate([
            'name' => 'sometimes|string|max:255',
            'vidas_actuales' => 'sometimes|nullable|integer|max:9999',
            'encounters' => 'sometimes|array',
            'team' => 'sometimes|array',
            'custom_bosses' => 'sometimes|array',
            'defeated_bosses' => 'sometimes|array',
        ]);

        // Partidas antiguas pueden traer vidas negativas: se corrigen en vez de
        // rechazar el guardado entero.
        if (isset($validated['vidas_actuales'])) {
            $validated['vidas_actuales'] = max(0, $validated['vidas_actuales']);
        }

        $run->update($validated);

        return response()->json($run);
    }

    public function destroy(Run $run)
    {
        if ($run->user_id !== Auth::id()) {
            return response()->json(['message' => 'No autorizado'], 403);
        }

        $run->delete();

        return response()->json(['message' => 'Partida eliminada']);
    }
}

