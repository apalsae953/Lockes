import { useState } from 'react';
import { Camera, Plus, Swords } from 'lucide-react';
import { setTeamSlot } from '../../services/runs';
import Modal from '../Modal';

const nameOf = (enc) => enc.mote || enc.pokemon || 'Sin nombre';

function Sprite({ enc, size }) {
  return enc.img
    ? <img src={enc.img} alt="" style={{ width: size, height: size, objectFit: 'contain' }} />
    : <Camera size={20} opacity={0.4} />;
}

export default function TeamCard({ team, encounters, update }) {
  const [slot, setSlot] = useState(null);
  const alive = encounters.filter(e => e.status === 'Vivo');

  const choose = (encId) => {
    update(r => setTeamSlot(r, slot, encId));
    setSlot(null);
  };

  return (
    <div className="glass team-card-mini">
      <h3><Swords size={20} /> Mi Equipo</h3>
      <div className="team-mini-grid">
        {team.map((encId, index) => {
          const enc = encounters.find(e => e.id === encId);
          return (
            <button
              key={index}
              type="button"
              className="team-mini-slot"
              onClick={() => setSlot(index)}
              aria-label={enc ? `Hueco ${index + 1}: ${nameOf(enc)}. Cambiar` : `Hueco ${index + 1}: vacío. Elegir Pokémon`}
            >
              {enc ? (
                <>
                  <Sprite enc={enc} size="85%" />
                  <span className="team-mini-name">{nameOf(enc)}</span>
                </>
              ) : (
                <Plus size={24} opacity={0.3} />
              )}
            </button>
          );
        })}
      </div>

      {slot !== null && (
        <Modal title="Seleccionar para el equipo" onClose={() => setSlot(null)}>
          {team[slot] !== null && (
            <button type="button" className="picker-item picker-clear" onClick={() => choose(null)}>Vaciar hueco</button>
          )}
          {alive.length === 0 && (
            <p style={{ textAlign: 'center', padding: '1rem', color: 'var(--text-muted)' }}>No tienes Pokémon vivos para añadir.</p>
          )}
          {alive.map(enc => {
            const inTeam = team.includes(enc.id);
            return (
              <button key={enc.id} type="button" className={`picker-item ${inTeam ? 'selected' : ''}`} onClick={() => choose(enc.id)}>
                <Sprite enc={enc} size={40} />
                <span>
                  <strong>{nameOf(enc)}</strong>
                  <small>{enc.lugar}</small>
                </span>
                {inTeam && <span className="picker-tag">EN EQUIPO</span>}
              </button>
            );
          })}
        </Modal>
      )}
    </div>
  );
}
