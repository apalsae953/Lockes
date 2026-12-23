import { Shield, Swords } from 'lucide-react';
import { TYPE_ES } from '../../constants/typeData';
import { calcAverageStats, calcTeamTypeChart } from '../../services/teams';

const STATS = {
  'hp': { name: 'PS', color: '#ff5555' },
  'attack': { name: 'Ataque', color: '#f08030' },
  'defense': { name: 'Defensa', color: '#f8d030' },
  'special-attack': { name: 'At. Esp.', color: '#6890f0' },
  'special-defense': { name: 'Def. Esp.', color: '#78c850' },
  'speed': { name: 'Velocidad', color: '#f85888' },
};

const cardTitle = { display: 'flex', alignItems: 'center', gap: '0.5rem', margin: '0 0 1.25rem', fontSize: '1.2rem' };

function TypeGroup({ title, types, weak, empty, note }) {
  return (
    <div style={{ marginTop: '1.5rem' }}>
      <h4 style={{ textAlign: 'center', margin: '0 0 1rem', fontSize: '1.1rem' }}>{title}</h4>
      {types.length > 0 ? (
        <div className="team-type-badges-grid">
          {types.map(({ type, value }) => (
            <div key={type} className={`team-type-badge ${weak ? 'weak' : ''}`} style={{ background: `var(--type-${type})` }}>
              <span className="team-type-badge-name">{TYPE_ES[type]}</span>
              <span className="team-type-badge-value">{value > 0 ? `+${value}` : value}</span>
            </div>
          ))}
        </div>
      ) : (
        <p style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>{empty}</p>
      )}
      <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textAlign: 'center', margin: '0.5rem 0 0' }}>{note}</p>
    </div>
  );
}

export default function TeamAnalysis({ pokemon }) {
  const stats = calcAverageStats(pokemon);
  const chart = calcTeamTypeChart(pokemon);

  if (pokemon.length === 0) {
    return (
      <div className="glass" style={{ padding: '3rem', textAlign: 'center' }}>
        <Shield size={48} style={{ color: 'var(--text-muted)', opacity: 0.25, marginBottom: '1rem' }} />
        <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Añade Pokémon a tu equipo para ver estadísticas y análisis de tipos.</p>
      </div>
    );
  }

  return (
    <>
      {stats && (
        <div className="glass team-stats-card">
          <h3 style={cardTitle}><Swords size={20} color="var(--accent)" /> Estadísticas Medias del Equipo</h3>
          <div className="stats-container" style={{ marginTop: 0 }}>
            {stats.averages.map(({ name, value }) => (
              <div className="stat-row" key={name}>
                <span className="stat-name" style={{ width: '90px' }}>{STATS[name].name}</span>
                <span className="stat-value">{value}</span>
                <div className="stat-bar-bg">
                  <div className="stat-bar" style={{ width: `${Math.min(100, (value / 255) * 100)}%`, background: STATS[name].color }} />
                </div>
              </div>
            ))}
          </div>
          <div style={{ marginTop: '1rem', textAlign: 'center', fontFamily: "'Outfit', sans-serif", fontWeight: 800, fontSize: '1.1rem', color: 'var(--text-muted)' }}>
            TOTAL <span style={{ color: 'var(--text-main)', fontSize: '1.3rem', marginLeft: '0.5rem' }}>{stats.total}</span>
          </div>
        </div>
      )}

      <div className="glass team-type-chart-card">
        <h3 style={{ ...cardTitle, marginBottom: 0 }}><Shield size={20} color="var(--accent)" /> Relación de Tipos</h3>
        <TypeGroup title="Resistente contra..." types={chart.resistant} empty="Sin resistencias destacadas" note="Cuanto más alto, mejor aguanta el equipo ese tipo" />
        <TypeGroup title="Débil contra..." types={chart.weak} weak empty="Sin debilidades destacadas" note="Cuanto más bajo, más peligroso es ese tipo para el equipo" />
      </div>
    </>
  );
}
