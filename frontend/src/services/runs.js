// Una partida puede venir de la API (snake_case), de localStorage o de versiones
// antiguas de la web. Aquí se pasa todo a un único formato y se define cada
// cambio como una función pura: recibe una partida y devuelve otra.

const STORAGE_KEY = 'lockeRuns';
const TEAM_SIZE = 6;

export const STATUSES = ['Pendiente', 'Vivo', 'Muerto', 'No Atrapado'];

export const newId = () => Math.random().toString(36).slice(2, 11);

const emptyTeam = () => Array(TEAM_SIZE).fill(null);
const list = (value) => (Array.isArray(value) ? value : []);

// ── Formato ──

export function newEncounter(lugar = '') {
  return { id: newId(), lugar, pokemon: '', img: null, mote: '', status: 'Pendiente' };
}

// Laravel guarda los textos vacíos como null.
const normalizeEncounter = (enc) => ({
  ...enc,
  id: String(enc.id ?? newId()),
  lugar: enc.lugar ?? '',
  pokemon: enc.pokemon ?? '',
  mote: enc.mote ?? '',
  img: enc.img ?? null,
  status: enc.status || 'Pendiente',
});

const isCapture = (enc) => Boolean(enc.pokemon?.trim()) && enc.status !== 'No Atrapado';

export const countCaptures = (encounters) => encounters.filter(isCapture).length;
export const countDeaths = (encounters) => encounters.filter(e => isCapture(e) && e.status === 'Muerto').length;

export function normalizeRun(raw) {
  const encounters = list(raw.encounters).filter(Boolean).map(normalizeEncounter);
  const ids = new Set(encounters.map(e => e.id));
  const vidasMax = raw.vidasMax ?? raw.vidas_max ?? null;
  const vidas = raw.vidasActuales ?? raw.vidas_actuales ?? vidasMax;

  const team = emptyTeam();
  list(raw.team).slice(0, TEAM_SIZE).forEach((encId, slot) => {
    if (encId !== null && ids.has(String(encId))) team[slot] = String(encId);
  });

  return {
    id: raw.id,
    name: raw.name ?? '',
    gameId: raw.gameId ?? raw.game_id ?? 'custom',
    game: raw.game ?? raw.game_name ?? 'Fan Game',
    vidasMax,
    vidasActuales: vidasMax === null ? null : Math.max(0, vidas),
    extraRules: list(raw.extraRules ?? raw.extra_rules ?? raw.reglasExtras),
    encounters,
    team,
    customBosses: list(raw.customBosses ?? raw.custom_bosses),
    defeatedBosses: list(raw.defeatedBosses ?? raw.defeated_bosses),
    capturesCount: raw.captures_count ?? countCaptures(encounters),
    deathsCount: raw.deaths_count ?? countDeaths(encounters),
  };
}

/** Lo que cambia durante la partida. Un nombre vacío no se envía: la API lo rechaza. */
export function toApiChanges(run) {
  const name = run.name.trim();
  return {
    ...(name && { name }),
    vidas_actuales: run.vidasActuales,
    encounters: run.encounters,
    team: run.team,
    custom_bosses: run.customBosses,
    defeated_bosses: run.defeatedBosses,
  };
}

export function toApiRun(run) {
  return {
    ...toApiChanges(run),
    name: run.name.trim().slice(0, 255) || 'Mi Nuzlocke',
    game_id: run.gameId,
    game_name: run.game,
    vidas_max: run.vidasMax,
    extra_rules: run.extraRules,
  };
}

// ── Partidas de invitado (localStorage) ──

// Las antiguas usaban Date.now(); los ids de la API son números cortos.
export const isLocalRunId = (id) => /^(local-|\d{12,}$)/.test(String(id));
export const newLocalRunId = () => `local-${newId()}`;

export function loadLocalRuns() {
  try {
    return list(JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')).filter(Boolean).map(normalizeRun);
  } catch {
    return [];
  }
}

const saveLocalRuns = (runs) => localStorage.setItem(STORAGE_KEY, JSON.stringify(runs));

export const findLocalRun = (id) => loadLocalRuns().find(run => String(run.id) === String(id)) ?? null;
export const addLocalRun = (run) => saveLocalRuns([run, ...loadLocalRuns()]);
export const updateLocalRun = (run) => saveLocalRuns(loadLocalRuns().map(r => (r.id === run.id ? run : r)));
export const deleteLocalRun = (id) => saveLocalRuns(loadLocalRuns().filter(run => run.id !== id));

// ── Cambios ──

export function changeLives(run, delta) {
  if (run.vidasMax === null) return run;
  const vidasActuales = Math.min(run.vidasMax, Math.max(0, run.vidasActuales + delta));
  return vidasActuales === run.vidasActuales ? run : { ...run, vidasActuales };
}

const withoutTeamMember = (run, encId) =>
  run.team.includes(encId) ? { ...run, team: run.team.map(id => (id === encId ? null : id)) } : run;

/**
 * Cambia campos de una captura. Pasar a "Muerto" resta una vida; corregirlo la
 * devuelve. Solo los vivos pueden seguir en el equipo.
 */
export function updateEncounter(run, encId, changes) {
  const current = run.encounters.find(e => e.id === encId);
  if (!current) return run;

  const updated = { ...current, ...changes };
  let next = { ...run, encounters: run.encounters.map(e => (e.id === encId ? updated : e)) };

  if (updated.status !== current.status) {
    if (updated.status === 'Muerto') next = changeLives(next, -1);
    if (current.status === 'Muerto') next = changeLives(next, 1);
    if (updated.status !== 'Vivo') next = withoutTeamMember(next, encId);
  }
  return next;
}

/** Al terminar de escribir la especie: solo cambia el estado de las pendientes. */
export function confirmSpecies(run, encId) {
  const enc = run.encounters.find(e => e.id === encId);
  if (!enc) return run;
  if (!enc.pokemon.trim()) {
    return updateEncounter(run, encId, {
      img: null, imgForms: undefined, imgFormIndex: undefined,
      status: enc.status === 'Vivo' ? 'Pendiente' : enc.status,
    });
  }
  return enc.status === 'Pendiente' ? updateEncounter(run, encId, { status: 'Vivo' }) : run;
}

/** Aplica las imágenes encontradas, salvo que la especie haya cambiado mientras. */
export function applySprites(run, encId, pokemon, forms) {
  const enc = run.encounters.find(e => e.id === encId);
  if (!enc || enc.pokemon.trim() !== pokemon.trim()) return run;
  return updateEncounter(run, encId, {
    img: forms[0] ?? null,
    imgForms: forms.length > 1 ? forms : undefined,
    imgFormIndex: 0,
  });
}

export function nextSprite(run, encId) {
  const enc = run.encounters.find(e => e.id === encId);
  if (!enc?.imgForms || enc.imgForms.length < 2) return run;
  const imgFormIndex = ((enc.imgFormIndex || 0) + 1) % enc.imgForms.length;
  return updateEncounter(run, encId, { imgFormIndex, img: enc.imgForms[imgFormIndex] });
}

export const addEncounter = (run, encounter) => ({ ...run, encounters: [...run.encounters, encounter] });

export const deleteEncounter = (run, encId) => ({
  ...withoutTeamMember(run, encId),
  encounters: run.encounters.filter(e => e.id !== encId),
});

/** Coloca una captura en la posición que ocupa otra. */
export function moveEncounter(run, encId, targetId) {
  const from = run.encounters.findIndex(e => e.id === encId);
  const to = run.encounters.findIndex(e => e.id === targetId);
  if (from < 0 || to < 0 || from === to) return run;
  const encounters = [...run.encounters];
  const [moved] = encounters.splice(from, 1);
  encounters.splice(to, 0, moved);
  return { ...run, encounters };
}

/** Un Pokémon ocupa un solo hueco: si ya estaba en otro, se intercambian. */
export function setTeamSlot(run, slot, encId) {
  const team = [...run.team];
  const previousSlot = encId === null ? -1 : team.indexOf(encId);
  if (previousSlot >= 0) team[previousSlot] = team[slot];
  team[slot] = encId;
  return { ...run, team };
}

export function toggleBoss(run, name) {
  const defeatedBosses = run.defeatedBosses.includes(name)
    ? run.defeatedBosses.filter(n => n !== name)
    : [...run.defeatedBosses, name];
  return { ...run, defeatedBosses };
}

/** Crea un jefe (index null) o edita uno. Los derrotados se guardan por nombre. */
export function saveBoss(run, index, boss) {
  if (index === null) return { ...run, customBosses: [...run.customBosses, boss] };
  const oldName = run.customBosses[index].name;
  return {
    ...run,
    customBosses: run.customBosses.map((b, i) => (i === index ? boss : b)),
    defeatedBosses: run.defeatedBosses.map(name => (name === oldName ? boss.name : name)),
  };
}

export function deleteBoss(run, index) {
  const { name } = run.customBosses[index];
  return {
    ...run,
    customBosses: run.customBosses.filter((_, i) => i !== index),
    defeatedBosses: run.defeatedBosses.filter(n => n !== name),
  };
}
