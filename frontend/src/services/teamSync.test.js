import test from 'node:test';
import assert from 'node:assert/strict';
import { notSaved } from './teamSync.js';

const team = (name, id, item = null) => ({ name, folder: null, pokemon: [{ id, item: item && { name: item } }, null] });

test('lo que devuelve el servidor está guardado, aunque cambien el orden y otros campos', () => {
  const sent = [team('A', 1, 'leftovers'), team('B', 2)];
  const returned = [{ ...team('B', 2), id: 9 }, { id: 8, pokemon: [{ item: { effect: 'x', name: 'leftovers' }, id: 1 }, null], name: 'A' }];
  assert.deepEqual(notSaved(sent, returned), []);
});

test('un equipo que el servidor ignora no se da por guardado', () => {
  const sent = [team('A', 1), team('B', 2)];
  assert.deepEqual(notSaved(sent, [team('B', 2), team('Otro', 3)]), [sent[0]]);
  assert.deepEqual(notSaved(sent, undefined), sent);
  assert.deepEqual(notSaved([team('A', 1, 'leftovers')], [team('A', 1)]).length, 1);
});
