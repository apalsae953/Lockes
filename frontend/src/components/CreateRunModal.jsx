import { useState } from 'react';
import { LoaderCircle, PlaySquare } from 'lucide-react';
import { PRESET_ROUTES } from '../constants/gameData';
import { PRESET_VARIANTS } from '../constants/rulesData';
import { loadCustomRules } from '../services/customRules';
import { newEncounter, normalizeRun } from '../services/runs';
import Modal from './Modal';

const JUEGOS = [
  { id: 'kanto', name: 'Kanto (Rojo/Azul/Verde/Amarillo)' },
  { id: 'johto', name: 'Johto (Oro/Plata/Cristal/HGSS)' },
  { id: 'hoenn', name: 'Hoenn (Rubí/Zafiro/Esmeralda)' },
  { id: 'sinnoh', name: 'Sinnoh (Diamante/Perla/Platino)' },
  { id: 'pokemonz', name: 'Pokémon Z (EricLostie)' },
  { id: 'custom', name: 'Fan Game' },
];
const MAX_VIDAS = 99;

/** onCreate recibe la partida nueva, sin id. */
export default function CreateRunModal({ creating, onCreate, onClose }) {
  const [nombre, setNombre] = useState('Mi Nuzlocke');
  const [gameId, setGameId] = useState('kanto');
  const [ilimitadas, setIlimitadas] = useState(true);
  const [vidas, setVidas] = useState('10');
  const [reglas, setReglas] = useState([]);
  const [propias] = useState(loadCustomRules);

  const alternar = (name) =>
    setReglas(reglas.includes(name) ? reglas.filter(r => r !== name) : [...reglas, name]);

  const manejarEnvio = (e) => {
    e.preventDefault();
    const vidasMax = ilimitadas ? null : Math.min(MAX_VIDAS, Math.max(1, parseInt(vidas, 10) || 1));
    onCreate(normalizeRun({
      name: nombre.trim() || 'Mi Nuzlocke',
      gameId,
      game: JUEGOS.find(j => j.id === gameId).name,
      vidasMax,
      vidasActuales: vidasMax,
      extraRules: reglas,
      encounters: (PRESET_ROUTES[gameId] ?? ['Pokémon Inicial']).map(newEncounter),
    }));
  };

  const chips = (lista) => (
    <div className="filter-chips">
      {lista.map(r => (
        <button key={r.id} type="button" className="chip" aria-pressed={reglas.includes(r.name)} title={r.description} onClick={() => alternar(r.name)}>
          {r.name}
        </button>
      ))}
    </div>
  );

  return (
    <Modal
      title="Crear partida"
      maxWidth={600}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" form="crear-partida" className="btn btn-primary" disabled={creating}>
            {creating ? <><LoaderCircle size={18} className="spin" /> Creando…</> : <>Iniciar Aventura <PlaySquare size={18} /></>}
          </button>
        </>
      }
    >
      <form id="crear-partida" onSubmit={manejarEnvio}>
        <label className="form-group" style={{ display: 'block' }}>
          <span className="form-label">Nombre de tu Locke</span>
          <input className="input" data-autofocus maxLength={255} value={nombre} onChange={e => setNombre(e.target.value)} />
        </label>

        <div className="form-group partidas-modal-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)', gap: '1.5rem' }}>
          <label>
            <span className="form-label">Región Principal</span>
            <select className="input" value={gameId} onChange={e => setGameId(e.target.value)}>
              {JUEGOS.map(j => <option key={j.id} value={j.id}>{j.name}</option>)}
            </select>
          </label>
          <div>
            <div className="form-label" style={{ display: 'flex', justifyContent: 'space-between' }}>
              <label htmlFor="vidas">Vidas</label>
              <label style={{ fontSize: '0.8rem', display: 'flex', gap: '0.3rem', alignItems: 'center', cursor: 'pointer' }}>
                <input type="checkbox" checked={ilimitadas} onChange={e => setIlimitadas(e.target.checked)} /> Ilimitadas
              </label>
            </div>
            <input
              id="vidas"
              type="number"
              className="input"
              min="1"
              max={MAX_VIDAS}
              required={!ilimitadas}
              value={ilimitadas ? '' : vidas}
              onChange={e => setVidas(e.target.value)}
              disabled={ilimitadas}
              placeholder="∞"
              style={{ opacity: ilimitadas ? 0.4 : 1 }}
            />
          </div>
        </div>

        <span className="form-label">Normas</span>
        <p style={{ margin: '0 0 1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          Siempre activas: Muerte Permanente, Captura Limitada y Motes. Pulsa las que quieras añadir.
        </p>
        {chips(PRESET_VARIANTS)}
        {propias.length > 0 && <><span className="form-label">Tus normas privadas</span>{chips(propias)}</>}
      </form>
    </Modal>
  );
}
