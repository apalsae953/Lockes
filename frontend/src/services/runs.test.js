import test from 'node:test';
import assert from 'node:assert/strict';
import * as runs from './runs.js';

const store = {};
globalThis.localStorage = {
  getItem: (key) => store[key] ?? null,
  setItem: (key, value) => { store[key] = value; },
};

const run = (overrides = {}) => runs.normalizeRun({
  id: 1, name: 'Prueba', vidasMax: 3, vidasActuales: 3,
  encounters: [
    { id: 'a', pokemon: 'pidgey', status: 'Vivo' },
    { id: 'b', pokemon: 'rattata', status: 'Muerto' },
    { id: 'c', pokemon: 'zubat', status: 'No Atrapado' },
    { id: 'd', pokemon: '', status: 'Pendiente' },
  ],
  team: ['a', null, null, null, null, null],
  ...overrides,
});
const enc = (r, id) => r.encounters.find(e => e.id === id);

test('lee una partida de invitado antigua (reglasExtras, sin equipo ni jefes)', () => {
  const r = runs.normalizeRun({ id: '1700000000000', name: 'x', vidasMax: null, reglasExtras: ['Monolocke'], encounters: [{ id: 'a' }] });
  assert.deepEqual(r.extraRules, ['Monolocke']);
  assert.equal(r.team.length, 6);
  assert.deepEqual(r.defeatedBosses, []);
  assert.equal(r.vidasActuales, null);
});

test('lee una partida de la API con valores null', () => {
  const r = runs.normalizeRun({
    id: 7, name: 'x', game_id: 'kanto', game_name: 'Kanto', vidas_max: 5, vidas_actuales: 2,
    extra_rules: null, encounters: [{ id: 'a', pokemon: null, mote: null, status: 'Pendiente' }], team: null,
  });
  assert.equal(r.vidasActuales, 2);
  assert.equal(r.encounters[0].pokemon, '');
  assert.deepEqual(r.extraRules, []);
});

test('las capturas no cuentan las rutas vacías ni los que escaparon', () => {
  assert.equal(run().capturesCount, 2);
  assert.equal(run().deathsCount, 1);
});

test('morir resta una vida y saca del equipo; corregirlo devuelve la vida', () => {
  const dead = runs.updateEncounter(run(), 'a', { status: 'Muerto' });
  assert.equal(dead.vidasActuales, 2);
  assert.deepEqual(dead.team, [null, null, null, null, null, null]);
  assert.equal(runs.updateEncounter(dead, 'a', { status: 'Vivo' }).vidasActuales, 3);
});

test('las vidas no bajan de 0 ni pasan del máximo, y las ilimitadas no cambian', () => {
  assert.equal(runs.changeLives(run({ vidasActuales: 0 }), -1).vidasActuales, 0);
  assert.equal(runs.changeLives(run(), 1).vidasActuales, 3);
  assert.equal(runs.changeLives(run({ vidasMax: null }), -1).vidasActuales, null);
});

test('salir del campo de especie no revive a un muerto ni captura a uno escapado', () => {
  assert.equal(enc(runs.confirmSpecies(run(), 'b'), 'b').status, 'Muerto');
  assert.equal(enc(runs.confirmSpecies(run(), 'c'), 'c').status, 'No Atrapado');
  const written = runs.updateEncounter(run(), 'd', { pokemon: 'eevee' });
  assert.equal(enc(runs.confirmSpecies(written, 'd'), 'd').status, 'Vivo');
});

test('una imagen que llega tarde no pisa la especie nueva', () => {
  const r = run();
  assert.equal(runs.applySprites(r, 'a', 'otro', ['x.png']), r);
  const updated = runs.applySprites(r, 'a', 'pidgey', ['1.png', '2.png']);
  assert.equal(enc(updated, 'a').img, '1.png');
  assert.equal(enc(runs.nextSprite(updated, 'a'), 'a').img, '2.png');
});

test('ningún cambio modifica la partida original', () => {
  const r = run({ customBosses: [{ name: 'Rojo' }], defeatedBosses: ['Rojo'] });
  const before = structuredClone(r);
  runs.updateEncounter(r, 'a', { status: 'Muerto' });
  runs.deleteEncounter(r, 'a');
  runs.moveEncounter(r, 'a', 'd');
  runs.setTeamSlot(r, 1, 'a');
  runs.toggleBoss(r, 'Rojo');
  runs.saveBoss(r, 0, { name: 'Azul' });
  runs.deleteBoss(r, 0);
  assert.deepEqual(r, before);
});

test('borrar una captura la quita del equipo', () => {
  const r = runs.deleteEncounter(run(), 'a');
  assert.equal(r.encounters.length, 3);
  assert.equal(r.team[0], null);
});

test('reordena en las dos direcciones', () => {
  const order = (r) => r.encounters.map(e => e.id).join('');
  assert.equal(order(runs.moveEncounter(run(), 'a', 'c')), 'bcad');
  assert.equal(order(runs.moveEncounter(run(), 'd', 'b')), 'adbc');
});

test('un Pokémon no ocupa dos huecos del equipo', () => {
  assert.deepEqual(runs.setTeamSlot(run(), 2, 'a').team, [null, null, 'a', null, null, null]);
});

test('renombrar o borrar un jefe mantiene la lista de derrotados', () => {
  const r = run({ customBosses: [{ name: 'Rojo' }], defeatedBosses: ['Rojo'] });
  assert.deepEqual(runs.saveBoss(r, 0, { name: 'Azul' }).defeatedBosses, ['Azul']);
  assert.deepEqual(runs.deleteBoss(r, 0).defeatedBosses, []);
});

test('distingue los ids locales de los de la API', () => {
  assert.ok(runs.isLocalRunId('1700000000000'));
  assert.ok(runs.isLocalRunId(runs.newLocalRunId()));
  assert.ok(!runs.isLocalRunId('42'));
});

test('guarda, cambia y borra partidas locales', () => {
  runs.addLocalRun(run({ id: 'local-1' }));
  runs.addLocalRun(run({ id: 'local-2' }));
  runs.updateLocalRun({ ...runs.findLocalRun('local-1'), name: 'Otro' });
  assert.equal(runs.findLocalRun('local-1').name, 'Otro');
  runs.deleteLocalRun('local-1');
  assert.deepEqual(runs.loadLocalRuns().map(r => r.id), ['local-2']);
  store.lockeRuns = 'no es json';
  assert.deepEqual(runs.loadLocalRuns(), []);
});

test('un nombre vacío no se envía a la API', () => {
  assert.ok(!('name' in runs.toApiChanges(run({ name: '  ' }))));
  assert.equal(runs.toApiRun(run({ name: '' })).name, 'Mi Nuzlocke');
});
