import { Fragment, useState } from 'react';
import { Award, Info, Shield, Sparkles, X, Zap } from 'lucide-react';
import { calculateEffectiveness } from '../constants/typeData';
import { useBackdrop, useDialog } from '../hooks/useDialog';
import { useLoad } from '../hooks/useLoad';
import { useUi } from '../hooks/useUi';
import { cleanText, getAbilityName, getEvolutionChain, getJson, getPokemonCard, getPokemonSpecies, withAlpha } from '../services/pokeApi';
import { Loading, LoadError } from './Feedback';
import Modal from './Modal';
import ModalPager from './ModalPager';
import TypeBadge from './TypeBadge';

const STAT_NAMES = {
  'hp': 'PS',
  'attack': 'Ataque',
  'defense': 'Defensa',
  'special-attack': 'Atq. Esp',
  'special-defense': 'Def. Esp',
  'speed': 'Velocidad',
};

async function loadAbility(url) {
  const data = await getJson(url);
  const inLanguage = (language) => data.flavor_text_entries.findLast(e => e.language.name === language);
  const entry = inLanguage('es') ?? inLanguage('en');
  return { name: getAbilityName(data), text: entry ? cleanText(entry.flavor_text) : 'Sin descripción disponible.' };
}

function Titulo({ icon: Icon, color, children }) {
  return <h3 className="modal-section-title" style={{ color }}><Icon size={18} /> {children}</h3>;
}

function Datos({ pokemon, color }) {
  const descripcion = useLoad(`${pokemon.id}`, () => getPokemonSpecies(pokemon.id));
  return (
    <>
      <Titulo icon={Info} color={color}>Entrada de la Pokédex</Titulo>
      <p style={{ fontSize: '1.1rem', lineHeight: 1.6, color: 'var(--text-main)', fontStyle: 'italic', margin: '0 0 2rem' }}>
        {descripcion.loading && 'Consultando la Pokédex…'}
        {descripcion.data && `"${descripcion.data}"`}
        {descripcion.error && <>No se ha podido cargar. <button type="button" className="link-button" onClick={descripcion.retry}>Reintentar</button></>}
      </p>

      <Titulo icon={Zap}>Estadísticas Base</Titulo>
      <div className="stats-container">
        {pokemon.stats.map(({ name, value }) => (
          <div key={name} className="stat-row">
            <span className="stat-name">{STAT_NAMES[name] ?? name}</span>
            <span className="stat-value">{value}</span>
            <div className="stat-bar-bg">
              <div className="stat-bar" style={{ width: `${Math.min((value / 255) * 100, 100)}%`, backgroundColor: color, boxShadow: `0 0 10px ${color}` }} />
            </div>
          </div>
        ))}
        <div className="stat-row">
          <span className="stat-name">Total</span>
          <span className="stat-value">{pokemon.stats.reduce((total, { value }) => total + value, 0)}</span>
        </div>
      </div>
    </>
  );
}

function GrupoTipos({ titulo, color, children }) {
  return (
    <div>
      <h4 style={{ color, margin: '0 0 1rem', borderLeft: `3px solid ${color}`, paddingLeft: '0.8rem' }}>{titulo}</h4>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>{children}</div>
    </div>
  );
}

function Tipos({ pokemon, color }) {
  const { superWeakness, weakness, superResistance, resistance, immune } = calculateEffectiveness(pokemon.types);
  return (
    <>
      <Titulo icon={Shield} color={color}>Debilidades y Resistencias</Titulo>
      <div style={{ display: 'grid', gap: '2rem' }}>
        <GrupoTipos titulo="DÉBIL CONTRA (Recibe x2 o x4)" color="var(--primary)">
          {superWeakness.map(t => <TypeBadge key={t} type={t}><span className="type-mult strong">x4</span></TypeBadge>)}
          {weakness.map(t => <TypeBadge key={t} type={t} />)}
          {superWeakness.length + weakness.length === 0 && <span style={{ color: 'var(--text-muted)' }}>Sin debilidades destacables</span>}
        </GrupoTipos>
        <GrupoTipos titulo="RESISTENTE CONTRA (Recibe x0.5 o x0.25)" color="var(--accent)">
          {superResistance.map(t => <TypeBadge key={t} type={t}><span className="type-mult">x0.25</span></TypeBadge>)}
          {resistance.map(t => <TypeBadge key={t} type={t} />)}
          {superResistance.length + resistance.length === 0 && <span style={{ color: 'var(--text-muted)' }}>Sin resistencias</span>}
        </GrupoTipos>
        {immune.length > 0 && (
          <GrupoTipos titulo="INMUNE A (Recibe x0)" color="var(--text-muted)">
            {immune.map(t => <TypeBadge key={t} type={t} />)}
          </GrupoTipos>
        )}
      </div>
    </>
  );
}

function Evoluciones({ pokemon, color, onSelect }) {
  const cadena = useLoad(`${pokemon.id}`, () => getEvolutionChain(pokemon.id));

  // Las evoluciones ramificadas (Eevee) se agrupan debajo de su preevolución.
  const renderNode = (node, depth) => {
    const actual = node.id === `${pokemon.id}`;
    return (
      <Fragment key={node.id}>
        <button
          type="button"
          className="evo-item"
          aria-current={actual ? 'true' : undefined}
          onClick={() => { if (!actual) onSelect(node.id); }}
          style={{
            marginLeft: `${depth * 20}px`,
            background: actual ? withAlpha(color, 10) : undefined,
            border: actual ? `2px solid ${color}` : undefined,
          }}
        >
          <img src={node.image} alt="" loading="lazy" onError={e => { e.currentTarget.style.visibility = 'hidden'; }} />
          <span style={{ flex: 1, minWidth: 0 }}>
            <strong style={{ fontSize: '1.1rem', textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              {node.name} {actual && <Award size={16} color={color} />}
            </strong>
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>#{node.dexId.padStart(3, '0')}</span>
          </span>
          {node.trigger && (
            <span className="evo-trigger">
              <strong style={{ color: 'var(--primary)' }}>{node.trigger}</strong>
              <span style={{ fontSize: '0.75rem' }}>{node.level}</span>
            </span>
          )}
        </button>
        {cadena.data.filter(e => e.evolvesFromId === node.id).map(child => renderNode(child, depth + 1))}
      </Fragment>
    );
  };

  return (
    <>
      <Titulo icon={Award} color={color}>Línea Evolutiva</Titulo>
      {cadena.loading && <Loading label="Buscando evoluciones…" />}
      {cadena.error && <LoadError message="No se ha podido cargar la línea evolutiva." onRetry={cadena.retry} />}
      {cadena.data && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {cadena.data.filter(e => !e.evolvesFromId).map(root => renderNode(root, 0))}
          {cadena.data.length <= 1 && <p style={{ textAlign: 'center', padding: '1rem', margin: 0, color: 'var(--text-muted)', fontStyle: 'italic' }}>Este Pokémon no evoluciona.</p>}
        </div>
      )}
    </>
  );
}

function Habilidad({ ability, color }) {
  const [abierta, setAbierta] = useState(false);
  const { data, error, retry } = useLoad(ability.url, () => loadAbility(ability.url));
  const nombre = data?.name ?? ability.name.replace(/-/g, ' ');
  return (
    <>
      <button type="button" className="ability-pill" onClick={() => setAbierta(true)} title="Ver descripción">
        <Sparkles size={11} color={color} />
        {nombre}
        {ability.isHidden && <span style={{ fontSize: '0.6rem', opacity: 0.7 }} title="Habilidad oculta">◆</span>}
        <Info size={12} color={color} />
      </button>
      {abierta && (
        <Modal title={nombre} maxWidth={380} onClose={() => setAbierta(false)}>
          {ability.isHidden && <p style={{ margin: '0 0 0.75rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>◆ Habilidad oculta</p>}
          <p style={{ margin: 0, color: 'var(--text-main)', lineHeight: 1.65, fontStyle: 'italic' }}>
            {data?.text ?? (error ? 'No se ha podido cargar la descripción. ' : 'Cargando…')}
            {error && <button type="button" className="link-button" onClick={retry}>Reintentar</button>}
          </p>
        </Modal>
      )}
    </>
  );
}

const PAGINAS = [
  { label: 'Datos', Contenido: Datos },
  { label: 'Debilidades y resistencias', Contenido: Tipos },
  { label: 'Línea evolutiva', Contenido: Evoluciones },
];

export default function PokemonModal({ pokemon: inicial, onClose }) {
  const { toast } = useUi();
  const [pokemon, setPokemon] = useState(inicial);
  const [pagina, setPagina] = useState(0);
  const [cambiando, setCambiando] = useState(false);
  const ref = useDialog(onClose);
  const backdrop = useBackdrop(onClose);
  const color = `var(--type-${pokemon.types[0]})`;
  const { Contenido } = PAGINAS[pagina];

  // Mientras carga, una capa tapa la ficha y no se puede pedir otro.
  const verPokemon = async (id) => {
    setCambiando(true);
    try {
      setPokemon(await getPokemonCard(id));
      setPagina(0);
    } catch (error) {
      console.error('Error al cargar la evolución:', error);
      toast('No se ha podido cargar ese Pokémon. Comprueba tu conexión.', 'error');
    } finally {
      setCambiando(false);
    }
  };

  return (
    <div className="modal-overlay" {...backdrop}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={pokemon.name} className="modal-content glass pokemon-modal-wrapper" style={{ border: `1px solid ${color}`, height: '650px' }}>
        {cambiando && <div className="modal-busy"><Loading /></div>}
        <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar"><X size={24} /></button>

        <div className="modal-left pokemon-modal-left" style={{ background: `radial-gradient(circle at center, ${color} 0%, transparent 80%)`, position: 'relative', padding: '2rem', flex: '0 0 350px' }}>
          <div className="pokemon-id" style={{ position: 'absolute', top: '1.5rem', left: '1.5rem', right: 'auto', opacity: 0.6, fontWeight: 900 }}>#{pokemon.dexNumber}</div>
          <img src={pokemon.image} alt="" style={{ width: '100%', maxWidth: '280px', filter: 'drop-shadow(0 15px 30px rgba(0,0,0,0.6))', zIndex: 2, position: 'relative' }} />
          <div className="pokemon-modal-info">
            <h2 className="pokemon-modal-name" style={{ fontSize: '2.5rem', textTransform: 'capitalize', marginTop: '1.5rem', textAlign: 'center' }}>{pokemon.name}</h2>
            <div className="types-container" style={{ marginTop: '1rem', justifyContent: 'center' }}>
              {pokemon.types.map(type => <TypeBadge key={type} type={type} style={{ fontSize: '0.9rem', padding: '0.4rem 1rem', fontWeight: 'bold' }} />)}
            </div>
            <div className="ability-pills">
              {pokemon.abilities.map((ability, index) => <Habilidad key={`${index}-${ability.name}`} ability={ability} color={color} />)}
            </div>
          </div>
        </div>

        <div className="modal-right pokemon-modal-right" style={{ padding: '2.5rem', flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
          <div className="modal-scroll">
            <div key={`${pokemon.id}-${pagina}`} className="modal-page"><Contenido pokemon={pokemon} color={color} onSelect={verPokemon} /></div>
          </div>
          <ModalPager page={pagina} labels={PAGINAS.map(p => p.label)} color={color} onChange={setPagina} />
        </div>
      </div>
    </div>
  );
}
