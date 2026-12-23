import test from 'node:test';
import assert from 'node:assert/strict';
import { createSaver } from './saver.js';

const tick = (ms = 0) => new Promise(resolve => setTimeout(resolve, ms));

test('agrupa los cambios seguidos y guarda solo el último', async () => {
  const saved = [];
  const saver = createSaver({ save: async (v) => saved.push(v), delay: 10 });
  saver.push(1); saver.push(2); saver.push(3);
  await tick(40);
  assert.deepEqual(saved, [3]);
  assert.equal(saver.unsaved(), null);
});

test('un guardado inmediato anula el que estaba en espera', async () => {
  const saved = [];
  const saver = createSaver({ save: async (v) => saved.push(v), delay: 10 });
  saver.push('viejo');
  saver.push('nuevo', { now: true });
  await tick(40);
  assert.deepEqual(saved, ['nuevo']);
});

test('nunca hay dos envíos a la vez y al final queda lo último', async () => {
  const saved = [];
  let active = 0;
  const saver = createSaver({
    save: async (v) => { assert.equal(++active, 1); await tick(10); active--; saved.push(v); },
  });
  saver.push(1, { now: true });
  saver.push(2, { now: true });
  saver.push(3, { now: true });
  await saver.flush();
  assert.deepEqual(saved, [1, 3]);
});

test('si falla, conserva el cambio, avisa y reintenta', async () => {
  const statuses = [];
  let failures = 1;
  const saved = [];
  const saver = createSaver({
    save: async (v) => { if (failures-- > 0) throw new Error('sin red'); saved.push(v); },
    onStatus: (s) => statuses.push(s), retryDelay: 10,
  });
  saver.push('dato', { now: true });
  await tick(5);
  assert.equal(saver.unsaved(), 'dato');
  await tick(40);
  assert.deepEqual(saved, ['dato']);
  assert.deepEqual(statuses, ['pending', 'saving', 'error', 'saving', 'saved']);
});

test('un rechazo del servidor (4xx) no se reintenta solo', async () => {
  let calls = 0;
  const saver = createSaver({
    save: async () => { calls++; throw Object.assign(new Error('422'), { response: { status: 422 } }); },
    retryDelay: 5,
  });
  saver.push('dato', { now: true });
  await tick(30);
  assert.equal(calls, 1);
  assert.equal(saver.unsaved(), 'dato');
});
