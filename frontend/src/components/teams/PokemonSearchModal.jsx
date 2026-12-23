import { useEffect, useState } from 'react';
import { formatPokemonName, getAllPokemonNames, getJson, POKEAPI } from '../../services/pokeApi';
import { matchesPokemon, plain } from '../../services/pokemonNames';
import { Loading, LoadError } from '../Feedback';
import Modal from '../Modal';
import SearchInput from '../SearchInput';
import TypeBadge from '../TypeBadge';

const MAX_RESULTS = 12;
const smallBadge = { fontSize: '0.65rem', padding: '0.15rem 0.5rem' };

async function searchPokemon(query) {
  const start = plain(query).replace(/\s+/g, '-');
  const matches = (await getAllPokemonNames())
    .filter(p => matchesPokemon(p, query))
    // Primero los que empiezan por lo escrito.
    .sort((a, b) => b.name.startsWith(start) - a.name.startsWith(start))
    .slice(0, MAX_RESULTS);

  return Promise.all(matches.map(async ({ id, dexId }) => {
    const data = await getJson(`${POKEAPI}/pokemon/${id}`);
    return {
      dexId,
      pokemon: {
        id: data.id,
        name: data.name,
        types: data.types.map(t => t.type.name),
        stats: data.stats.map(s => ({ name: s.stat.name, value: s.base_stat })),
        image: data.sprites.other['official-artwork'].front_default || data.sprites.front_default,
        sprite: data.sprites.front_default,
      },
    };
  }));
}

export default function PokemonSearchModal({ onSelect, onClose, existingIds }) {
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState({ status: 'loading', results: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!query.trim()) return;
    let active = true;
    const timer = setTimeout(async () => {
      setSearch({ status: 'loading', results: [] });
      try {
        const results = await searchPokemon(query);
        if (active) setSearch({ status: 'ready', results });
      } catch (error) {
        console.error('Error al buscar Pokémon:', error);
        if (active) setSearch({ status: 'error', results: [] });
      }
    }, 300);
    return () => { active = false; clearTimeout(timer); };
  }, [query, attempt]);

  return (
    <Modal title="Buscar Pokémon" maxWidth={520} onClose={onClose}>
      <SearchInput data-autofocus label="Nombre o número (ej: Pikachu, 25...)" value={query} onChange={setQuery} />
      {query.trim() && (
        <div className="team-search-results">
          {search.status === 'loading' && <Loading label="Buscando…" />}
          {search.status === 'error' && <LoadError message="No se ha podido buscar. Comprueba tu conexión." onRetry={() => setAttempt(n => n + 1)} />}
          {search.status === 'ready' && search.results.length === 0 && (
            <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No se encontraron Pokémon con esa búsqueda.</p>
          )}
          {search.results.map(({ dexId, pokemon }) => {
            const inTeam = existingIds.includes(pokemon.id);
            return (
              <button
                key={pokemon.id}
                type="button"
                className={`team-search-result-item ${inTeam ? 'disabled' : ''}`}
                disabled={inTeam}
                onClick={() => { onSelect(pokemon); onClose(); }}
              >
                <img src={pokemon.sprite || pokemon.image} alt="" style={{ width: '48px', height: '48px', objectFit: 'contain', imageRendering: 'pixelated' }} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <strong style={{ display: 'block', textTransform: 'capitalize', fontSize: '0.95rem' }}>{formatPokemonName(pokemon.name)}</strong>
                  <span style={{ display: 'flex', gap: '0.35rem', marginTop: '0.2rem', flexWrap: 'wrap' }}>
                    {pokemon.types.map(t => <TypeBadge key={t} type={t} style={smallBadge} />)}
                  </span>
                </span>
                <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 700 }}>#{String(dexId).padStart(3, '0')}</span>
                {inTeam && <span style={{ fontSize: '0.7rem', color: 'var(--primary)', fontWeight: 600 }}>Ya en equipo</span>}
              </button>
            );
          })}
        </div>
      )}
    </Modal>
  );
}
