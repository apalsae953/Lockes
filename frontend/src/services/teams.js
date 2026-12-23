import { EFICACIA_DEFENSIVA } from '../constants/typeData';
import api from './api';
import { notSaved } from './teamSync';

const STORAGE_KEY = 'nuztracker_teams';
const TEAM_SIZE = 6;
// Límites de la API.
export const MAX_TEAM_NAME = 40;
export const MAX_FOLDER_NAME = 50;

export const normalizeTeam = (raw) => ({
  id: raw.id,
  name: raw.name ?? 'Equipo',
  folder: raw.folder || null,
  pokemon: Array.from({ length: TEAM_SIZE }, (_, slot) => raw.pokemon?.[slot] ?? null),
});

export const newTeam = (name) => normalizeTeam({ id: crypto.randomUUID?.() ?? `${Date.now()}`, name });

export function loadLocalTeams() {
  try {
    const teams = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(teams) ? teams.filter(Boolean).map(normalizeTeam) : [];
  } catch {
    return [];
  }
}

export const saveLocalTeams = (teams) => localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));

let uploading = null;

/**
 * Pasa a la cuenta los equipos creados como invitado. Del navegador solo se borran
 * los que el servidor devuelve ya guardados.
 */
export function uploadLocalTeams() {
  uploading ??= (async () => {
    const local = loadLocalTeams();
    if (local.length === 0) return;
    const teams = local.map(({ name, pokemon, folder }) => ({
      name: name.trim().slice(0, MAX_TEAM_NAME).trim() || 'Equipo',
      pokemon,
      folder: folder?.slice(0, MAX_FOLDER_NAME) ?? null,
    }));
    const { data } = await api.post('/api/teams/sync', { teams });
    const pending = notSaved(teams, data.teams);
    if (pending.length === 0) localStorage.removeItem(STORAGE_KEY);
    else saveLocalTeams(local.filter((_, i) => pending.includes(teams[i])));
  })().finally(() => { uploading = null; });
  return uploading;
}

/** Balance defensivo del equipo frente a cada tipo. */
export function calcTeamTypeChart(pokemonList) {
  const allTypes = Object.keys(EFICACIA_DEFENSIVA);
  const scores = {};
  allTypes.forEach(t => { scores[t] = 0; });

  pokemonList.forEach(poke => {
    if (!poke || !poke.types) return;
    const multipliers = {};
    allTypes.forEach(atkType => { multipliers[atkType] = 1; });

    poke.types.forEach(defType => {
      const data = EFICACIA_DEFENSIVA[defType];
      if (!data) return;
      data.weakness.forEach(t => { multipliers[t] *= 2; });
      data.resistance.forEach(t => { multipliers[t] *= 0.5; });
      data.immune.forEach(t => { multipliers[t] = 0; });
    });

    // Lo que suma cada Pokémon según el multiplicador que recibe:
    //   immune (0x)          → +1  (un pokémon que puede entrar libre)
    //   doble resistencia (¼) → +1  (resiste bien)
    //   resistencia (½)      → +1  (resiste)
    //   neutral (1x)         → 0
    //   debilidad (2x)       → -1  (vulnerable)
    //   doble debilidad (4x) → -2  (críticamente vulnerable)
    allTypes.forEach(atkType => {
      const m = multipliers[atkType];
      if (m === 0) scores[atkType] += 1;
      else if (m < 1) scores[atkType] += 1;
      else if (m >= 4) scores[atkType] -= 2;
      else if (m >= 2) scores[atkType] -= 1;
    });
  });

  const resistant = [];
  const weak = [];

  allTypes.forEach(type => {
    if (scores[type] > 0) resistant.push({ type, value: scores[type] });
    else if (scores[type] < 0) weak.push({ type, value: scores[type] });
  });

  resistant.sort((a, b) => b.value - a.value);
  weak.sort((a, b) => a.value - b.value);

  return { resistant, weak };
}

/** Media de cada estadística base, o null sin Pokémon. */
export function calcAverageStats(pokemonList) {
  const validPokemon = pokemonList.filter(p => p && p.stats);
  if (validPokemon.length === 0) return null;

  const totals = {};
  const statKeys = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];

  statKeys.forEach(key => { totals[key] = 0; });

  validPokemon.forEach(poke => {
    poke.stats.forEach(s => {
      if (totals[s.name] !== undefined) totals[s.name] += s.value;
    });
  });

  const averages = statKeys.map(key => ({
    name: key,
    value: Math.round(totals[key] / validPokemon.length)
  }));

  const total = averages.reduce((sum, s) => sum + s.value, 0);

  return { averages, total };
}
