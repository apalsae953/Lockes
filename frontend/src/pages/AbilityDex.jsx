import { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import AbilityModal from '../components/AbilityModal';
import { Loading, LoadError } from '../components/Feedback';
import Pagination from '../components/Pagination';
import SearchInput from '../components/SearchInput';
import { useLoad } from '../hooks/useLoad';
import { fetchAbilityNames, loadAbilityNames } from '../services/abilityNames';
import { getJson, POKEAPI } from '../services/pokeApi';
import { plain } from '../services/pokemonNames';

const PAGE_SIZE = 20;
const LAST_REAL_ID = 9999; // desde 10001 son de Pokémon Conquest

async function getAbilities() {
  const { results } = await getJson(`${POKEAPI}/ability?limit=1000`);
  return results
    .map(({ name, url }) => ({ id: Number(url.split('/').at(-2)), name, url }))
    .filter(a => a.id <= LAST_REAL_ID)
    .sort((a, b) => a.id - b.id);
}

const enIngles = (name) => name.replace(/-/g, ' ');

export default function AbilityDex() {
  const lista = useLoad('habilidades', getAbilities);
  const [nombres, setNombres] = useState(loadAbilityNames);
  const [busqueda, setBusqueda] = useState('');
  const [paginaPedida, setPaginaPedida] = useState(0);
  const [seleccionada, setSeleccionada] = useState(null);

  useEffect(() => {
    if (!lista.data) return;
    let active = true;
    fetchAbilityNames(lista.data, { onProgress: setNombres, isActive: () => active });
    return () => { active = false; };
  }, [lista.data]);

  const nombreDe = (ability) => nombres[ability.name]?.es ?? enIngles(ability.name);
  const termino = plain(busqueda);
  const resultados = (lista.data ?? []).filter(a =>
    !termino || plain(nombreDe(a)).includes(termino) || enIngles(a.name).includes(termino));
  const sinNombre = (lista.data ?? []).filter(a => !nombres[a.name]).length;

  const totalPaginas = Math.max(1, Math.ceil(resultados.length / PAGE_SIZE));
  const pagina = Math.min(paginaPedida, totalPaginas - 1);
  const visibles = resultados.slice(pagina * PAGE_SIZE, (pagina + 1) * PAGE_SIZE);

  return (
    <div className="container" style={{ paddingBottom: '4rem', paddingTop: '2.5rem' }}>
      <div className="card glass" style={{ marginBottom: '1.25rem', padding: '1.25rem', background: 'var(--glass-bg)' }}>
        <h1 style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 1.5rem', color: 'var(--accent)', fontSize: '1.25rem' }}>
          <Sparkles size={20} /> Habilidex — Dex de Habilidades
        </h1>
        <div style={{ maxWidth: '500px' }}>
          <SearchInput label="Buscar habilidad" placeholder="Ej. Intimidación, Levitación..." value={busqueda} onChange={valor => { setBusqueda(valor); setPaginaPedida(0); }} />
          {termino && sinNombre > 0 && (
            <p style={{ margin: '0.75rem 0 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              Faltan {sinNombre} nombres en español por descargar: puede que aparezcan más resultados.
            </p>
          )}
        </div>
      </div>

      {lista.loading && <Loading label="Cargando habilidades…" />}
      {lista.error && <LoadError message="No se han podido cargar las habilidades. Comprueba tu conexión." onRetry={lista.retry} />}

      {lista.data && resultados.length === 0 && (
        <div className="glass" style={{ padding: '4rem 2rem', textAlign: 'center' }}>
          <h2 style={{ color: 'var(--text-muted)' }}>No se encontraron habilidades</h2>
          <p>Prueba con otro término de búsqueda.</p>
        </div>
      )}

      {visibles.length > 0 && (
        <>
          <p style={{ margin: '0 0 0.5rem', textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{resultados.length} {resultados.length === 1 ? 'habilidad encontrada' : 'habilidades encontradas'}</p>
          <div className="ability-grid">
            {visibles.map(ability => (
              <button key={ability.id} type="button" className="ability-card" onClick={() => setSeleccionada(ability)}>
                <span className="ability-card-icon"><Sparkles size={20} /></span>
                <span className="ability-card-name">{nombreDe(ability)}</span>
                <span className="ability-card-subname">{enIngles(ability.name)}</span>
                {nombres[ability.name]?.text && <span className="ability-card-text">{nombres[ability.name].text}</span>}
              </button>
            ))}
          </div>
          {totalPaginas > 1 && <Pagination page={pagina} pageCount={totalPaginas} onChange={setPaginaPedida} />}
        </>
      )}

      {seleccionada && <AbilityModal ability={{ ...seleccionada, esName: nombreDe(seleccionada) }} onClose={() => setSeleccionada(null)} />}
    </div>
  );
}
