import { useMemo, useState } from 'react';
import { Filter } from 'lucide-react';
import { Loading, LoadError } from '../components/Feedback';
import Pagination from '../components/Pagination';
import PokemonCard from '../components/PokemonCard';
import PokemonModal from '../components/PokemonModal';
import SearchInput from '../components/SearchInput';
import { TYPE_ES } from '../constants/typeData';
import { useDebounced } from '../hooks/useDebounced';
import { useLoad } from '../hooks/useLoad';
import { getAllPokemonNames, getPokemonByType, getPokemonCard } from '../services/pokeApi';
import { isMegaForm, isRegionalForm, matchesPokemon } from '../services/pokemonNames';

const PAGE_SIZE = 20;
const between = (min, max) => ({ dexId }) => dexId >= min && dexId <= max;

const REGIONS = [
  { name: 'Cualquiera', includes: () => true },
  { name: 'Formas Regionales', includes: p => isRegionalForm(p.name) },
  { name: 'Megas y Primigenios', includes: p => isMegaForm(p.name) },
  { name: 'Kanto (Gen 1)', includes: between(1, 151) },
  { name: 'Johto (Gen 2)', includes: between(152, 251) },
  { name: 'Hoenn (Gen 3)', includes: between(252, 386) },
  { name: 'Sinnoh (Gen 4)', includes: between(387, 493) },
  { name: 'Teselia/Unova (Gen 5)', includes: between(494, 649) },
  { name: 'Kalos (Gen 6)', includes: between(650, 721) },
  { name: 'Alola (Gen 7)', includes: between(722, 809) },
  { name: 'Galar (Gen 8)', includes: between(810, 898) },
  { name: 'Hisui (Gen 8)', includes: between(899, 905) },
  { name: 'Paldea (Gen 9)', includes: between(906, 1025) },
];

const FILTROS = { busqueda: '', region: REGIONS[0].name, tipo1: '', tipo2: '', orden: 'asc' };

/** Las fichas de una página. Si falla alguna suelta se enseñan las demás. */
async function loadCards(entries) {
  const results = await Promise.allSettled(entries.map(p => getPokemonCard(p.id)));
  const cards = results.filter(r => r.status === 'fulfilled').map(r => r.value);
  if (cards.length === 0) throw results[0].reason;
  return { cards, missing: entries.length - cards.length };
}

function Selector({ label, value, onChange, children }) {
  return (
    <label>
      <span className="form-label">{label}</span>
      <select className="input" value={value} onChange={e => onChange(e.target.value)} style={{ cursor: 'pointer' }}>{children}</select>
    </label>
  );
}

const opcionesTipo = Object.entries(TYPE_ES).map(([id, name]) => <option key={id} value={id}>{name}</option>);

export default function Pokedex() {
  const [filtros, setFiltros] = useState(FILTROS);
  const [pagina, setPagina] = useState(0);
  const [seleccionado, setSeleccionado] = useState(null);
  const busqueda = useDebounced(filtros.busqueda);
  const { region, tipo1, tipo2, orden } = filtros;

  const filtrar = (campo) => (valor) => {
    setFiltros({ ...filtros, [campo]: valor });
    setPagina(0);
  };

  const lista = useLoad('nombres', getAllPokemonNames);
  const deTipo1 = useLoad(tipo1 || null, () => getPokemonByType(tipo1));
  const deTipo2 = useLoad(tipo2 || null, () => getPokemonByType(tipo2));

  const resultados = useMemo(() => {
    if (!lista.data || (tipo1 && !deTipo1.data) || (tipo2 && !deTipo2.data)) return null;
    const { includes } = REGIONS.find(r => r.name === region);
    const sentido = orden === 'asc' ? 1 : -1;
    return lista.data
      .filter(p => includes(p)
        && (!tipo1 || deTipo1.data.has(p.name))
        && (!tipo2 || deTipo2.data.has(p.name))
        && (!busqueda.trim() || matchesPokemon(p, busqueda)))
      // Con el mismo número, la forma base (id más bajo) va primero.
      .sort((a, b) => (a.dexId - b.dexId) * sentido || a.id - b.id);
  }, [lista.data, deTipo1.data, deTipo2.data, region, tipo1, tipo2, orden, busqueda]);

  const visibles = resultados?.slice(pagina * PAGE_SIZE, (pagina + 1) * PAGE_SIZE) ?? [];
  const fichas = useLoad(visibles.map(p => p.id).join() || null, () => loadCards(visibles));

  const cargas = [lista, deTipo1, deTipo2, fichas];
  const fallidas = cargas.filter(c => c.error);
  const cargando = cargas.some(c => c.loading);

  return (
    <div className="container" style={{ paddingBottom: '4rem', paddingTop: '2.5rem' }}>
      <h1 className="sr-only">Pokédex</h1>
      <div className="card glass" style={{ marginBottom: '1.25rem', padding: '1.25rem', background: 'var(--glass-bg)' }}>
        <h2 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 1.5rem', color: 'var(--accent)', fontSize: '1.25rem' }}>
          <Filter size={20} /> Filtros de Búsqueda
        </h2>
        <div className="pokedex-filters" style={{ display: 'grid', gridTemplateColumns: 'minmax(200px, 2fr) repeat(4, minmax(150px, 1fr))', gap: '1.5rem', alignItems: 'end' }}>
          <div className="pokedex-filters-search">
            <span className="form-label" aria-hidden="true">Pokémon o número</span>
            <SearchInput label="Pokémon o número" placeholder="Ej. Pikachu, 150..." value={filtros.busqueda} onChange={filtrar('busqueda')} />
          </div>
          <Selector label="Región Principal" value={region} onChange={filtrar('region')}>
            {REGIONS.map(r => <option key={r.name}>{r.name}</option>)}
          </Selector>
          <Selector label="Tipo 1" value={tipo1} onChange={filtrar('tipo1')}><option value="">Cualquiera</option>{opcionesTipo}</Selector>
          <Selector label="Tipo 2" value={tipo2} onChange={filtrar('tipo2')}><option value="">Cualquiera</option>{opcionesTipo}</Selector>
          <Selector label="Ordenación" value={orden} onChange={filtrar('orden')}>
            <option value="asc">Número (Asc)</option>
            <option value="desc">Número (Desc)</option>
          </Selector>
        </div>
      </div>

      {fallidas.length > 0 ? (
        <LoadError message="No se ha podido cargar la Pokédex. Comprueba tu conexión." onRetry={() => fallidas.forEach(c => c.retry())} />
      ) : (
        <>
          {resultados?.length > 0 && (
            <p style={{ margin: '0 0 0.5rem', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              {resultados.length} {resultados.length === 1 ? 'resultado' : 'resultados'} | Total de Pokédex: <strong>1025</strong>
            </p>
          )}

          {cargando && <Loading label="Cargando Pokémon…" />}

          {resultados?.length === 0 && (
            <div className="glass" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
              <h2 style={{ color: 'var(--text-muted)' }}>No apareció nada</h2>
              <p>No existe ningún Pokémon con esta combinación de filtros.</p>
              <button type="button" className="btn btn-outline" onClick={() => { setFiltros(FILTROS); setPagina(0); }}>Quitar filtros</button>
            </div>
          )}

          {fichas.data && (
            <>
              <div className="pokedex-grid">
                {fichas.data.cards.map(pokemon => <PokemonCard key={pokemon.id} pokemon={pokemon} onOpen={setSeleccionado} />)}
              </div>
              {fichas.data.missing > 0 && (
                <p style={{ textAlign: 'center', color: 'var(--text-muted)' }}>
                  {fichas.data.missing === 1 ? 'Falta 1 Pokémon que no se ha podido cargar.' : `Faltan ${fichas.data.missing} Pokémon que no se han podido cargar.`}{' '}
                  <button type="button" className="link-button" onClick={fichas.retry}>Reintentar</button>
                </p>
              )}
            </>
          )}

          {resultados?.length > PAGE_SIZE && (
            <Pagination page={pagina} pageCount={Math.ceil(resultados.length / PAGE_SIZE)} onChange={setPagina} />
          )}
        </>
      )}

      {seleccionado && <PokemonModal pokemon={seleccionado} onClose={() => setSeleccionado(null)} />}
    </div>
  );
}
