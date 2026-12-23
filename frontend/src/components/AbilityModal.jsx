import { useState } from 'react';
import { Info, Sparkles, Users, X } from 'lucide-react';
import { useBackdrop, useDialog } from '../hooks/useDialog';
import { useLoad } from '../hooks/useLoad';
import { cleanText, formatPokemonName, getAbilityName, getJson } from '../services/pokeApi';
import { Loading, LoadError } from './Feedback';
import ModalPager from './ModalPager';

const COLOR = 'var(--primary)';
const caja = { background: 'var(--bg-input)', padding: '1.25rem', borderRadius: '12px', border: '1px solid var(--glass-border)' };
const rotulo = { fontSize: '0.75rem', fontWeight: 700, marginBottom: '0.6rem', textTransform: 'uppercase', letterSpacing: '0.5px' };

async function loadDetails(url) {
  const data = await getJson(url);
  const inLanguage = (entries, language) => entries.filter(e => e.language.name === language);
  // Una descripción por juego, de la más reciente a la más antigua y sin repetir.
  const flavors = (language) => [...new Set(inLanguage(data.flavor_text_entries, language).map(e => cleanText(e.flavor_text)))].reverse();
  const descripciones = flavors('es');
  const [efectoEs] = inLanguage(data.effect_entries, 'es');
  const [efectoEn] = inLanguage(data.effect_entries, 'en');

  return {
    nombre: getAbilityName(data),
    descripcion: descripciones[0] ?? flavors('en')[0] ?? 'Sin descripción disponible.',
    descripciones,
    efecto: efectoEs ?? efectoEn,
    efectoEnIngles: !efectoEs && Boolean(efectoEn),
    generacion: data.generation?.name.replace('generation-', '').toUpperCase(),
    pokemon: data.pokemon
      .map(({ pokemon, is_hidden: isHidden }) => ({ id: Number(pokemon.url.split('/').at(-2)), name: pokemon.name, isHidden }))
      .filter(p => !p.name.includes('-totem'))
      .sort((a, b) => a.id - b.id),
  };
}

function Titulo({ icon: Icon, children }) {
  return <h3 className="modal-section-title" style={{ color: COLOR }}><Icon size={18} /> {children}</h3>;
}

function ListaPokemon({ titulo, color, pokemon }) {
  if (pokemon.length === 0) return null;
  return (
    <>
      <div style={{ ...rotulo, color }}>{titulo} ({pokemon.length})</div>
      <div className="ability-pokemon-grid">
        {pokemon.map(({ id, name }) => (
          <div key={id} className="ability-pokemon-chip">
            <img
              src={`https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/${id}.png`}
              alt=""
              loading="lazy"
              onError={e => { e.currentTarget.style.visibility = 'hidden'; }}
            />
            <span>{formatPokemonName(name)}</span>
          </div>
        ))}
      </div>
    </>
  );
}

function Contenido({ pagina, detalles }) {
  if (pagina === 0) {
    return (
      <>
        <Titulo icon={Info}>Descripción</Titulo>
        <p style={{ ...caja, fontSize: '1.1rem', lineHeight: 1.7, color: 'var(--text-main)', fontStyle: 'italic', margin: '0 0 2rem' }}>"{detalles.descripcion}"</p>
        {detalles.generacion && (
          <span style={{ background: 'var(--info-bg)', color: 'var(--accent)', padding: '0.3rem 0.8rem', borderRadius: '8px', fontWeight: 600, fontSize: '0.85rem' }}>
            Generación {detalles.generacion}
          </span>
        )}
      </>
    );
  }
  if (pagina === 1) {
    return (
      <>
        <Titulo icon={Sparkles}>Efecto Detallado</Titulo>
        <div style={{ ...caja, marginBottom: '1.5rem' }}>
          <div style={{ ...rotulo, color: 'var(--accent)' }}>Efecto en combate{detalles.efectoEnIngles && ' (solo disponible en inglés)'}</div>
          {detalles.efecto?.short_effect && <p style={{ margin: '0 0 0.8rem', color: 'var(--text-main)', lineHeight: 1.6, fontSize: '0.9rem', fontWeight: 600 }}>{detalles.efecto.short_effect}</p>}
          <p style={{ margin: 0, color: 'var(--text-muted)', lineHeight: 1.7, fontSize: '0.9rem' }}>{detalles.efecto?.effect ?? 'Sin información detallada disponible.'}</p>
        </div>
        {detalles.descripciones.length > 0 && (
          <div style={caja}>
            <div style={{ ...rotulo, color: COLOR }}>Descripción en español</div>
            {detalles.descripciones.map(texto => (
              <p key={texto} style={{ margin: '0 0 0.6rem', color: 'var(--text-main)', lineHeight: 1.6, fontSize: '0.95rem', fontStyle: 'italic' }}>"{texto}"</p>
            ))}
          </div>
        )}
      </>
    );
  }
  return (
    <>
      <Titulo icon={Users}>Pokémon con esta habilidad</Titulo>
      {detalles.pokemon.length === 0 && <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem', fontStyle: 'italic' }}>No se encontraron Pokémon con esta habilidad.</p>}
      <ListaPokemon titulo="Habilidad normal" color="var(--accent)" pokemon={detalles.pokemon.filter(p => !p.isHidden)} />
      <ListaPokemon titulo="◆ Habilidad oculta" color={COLOR} pokemon={detalles.pokemon.filter(p => p.isHidden)} />
    </>
  );
}

export default function AbilityModal({ ability, onClose }) {
  const [pagina, setPagina] = useState(0);
  const { data: detalles, error, loading, retry } = useLoad(ability.url, () => loadDetails(ability.url));
  const ref = useDialog(onClose);
  const backdrop = useBackdrop(onClose);
  const nombre = detalles?.nombre ?? ability.esName;

  return (
    <div className="modal-overlay" {...backdrop}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={nombre} className="modal-content glass ability-modal-wrapper" style={{ border: `1px solid ${COLOR}`, height: '580px' }}>
        <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar"><X size={24} /></button>

        <div className="ability-modal-left">
          <div className="ability-modal-icon-wrap"><Sparkles size={40} color={COLOR} /></div>
          <div>
            <h2 className="ability-modal-title">{nombre}</h2>
            <p className="ability-modal-subtitle">{ability.name.replace(/-/g, ' ')}</p>
          </div>
        </div>

        <div className="ability-modal-right">
          <div className="modal-scroll">
            {loading && <Loading />}
            {error && <LoadError message="No se ha podido cargar la habilidad. Comprueba tu conexión." onRetry={retry} />}
            {detalles && <div key={pagina} className="modal-page"><Contenido pagina={pagina} detalles={detalles} /></div>}
          </div>
          <ModalPager page={pagina} labels={['Descripción', 'Efecto', 'Pokémon']} color={COLOR} onChange={setPagina} />
        </div>
      </div>
    </div>
  );
}
