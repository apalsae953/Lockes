import test from 'node:test';
import assert from 'node:assert/strict';
import { formatPokemonName, matchesPokemon, findDexId } from './pokemonNames.js';

const p = (dexId, name) => ({ dexId, name });

test('formatea megas y formas', () => {
  assert.equal(formatPokemonName('charizard-mega-x'), 'Mega Charizard X');
  assert.equal(formatPokemonName('groudon-primal'), 'Primal Groudon');
  assert.equal(formatPokemonName('mr-mime'), 'mr mime');
});

test('encuentra por nombre, acentos, espacios y orden', () => {
  assert.ok(matchesPokemon(p(6, 'charizard-mega-x'), 'mega charizard'));
  assert.ok(matchesPokemon(p(122, 'mr-mime'), 'mr mime'));
  assert.ok(matchesPokemon(p(122, 'mr-mime'), 'mrmime'));
  assert.ok(matchesPokemon(p(669, 'flabebe'), 'Flabébé'));
  assert.ok(matchesPokemon(p(772, 'type-null'), 'type: null'));
  assert.ok(!matchesPokemon(p(25, 'pikachu'), 'raichu'));
});

test('un número busca por número nacional, no dentro del nombre', () => {
  assert.ok(matchesPokemon(p(25, 'pikachu'), '25'));
  assert.ok(matchesPokemon(p(25, 'pikachu'), '#025'));
  assert.ok(!matchesPokemon(p(233, 'porygon2'), '2'));
});

test('solo símbolos no coincide con todo', () => {
  assert.ok(!matchesPokemon(p(25, 'pikachu'), '¿?'));
});

test('cada forma toma el número de su Pokémon base', () => {
  const dex = { 'venusaur': 3, 'mr-mime': 122, 'tauros': 128, 'darmanitan-standard': 555, 'floette': 670, 'meowstic-male': 678, 'zygarde-50': 718, 'magearna': 801, 'tatsugiri-curly': 978 };
  const casos = {
    'venusaur-mega': 3,
    'mr-mime-galar': 122,
    'tauros-paldea-aqua-breed': 128,
    'darmanitan-galar-zen': 555,
    'floette-eternal': 670,
    'meowstic-female-mega': 678,
    'zygarde-mega': 718,
    'magearna-original-mega': 801,
    'tatsugiri-droopy-mega': 978,
  };
  for (const [name, id] of Object.entries(casos)) assert.equal(findDexId(name, dex), id, name);
  assert.equal(findDexId('desconocido-mega', dex), undefined);
});
