import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CloudAlert, LoaderCircle, LogIn, ScrollText } from 'lucide-react';
import { UNIVERSAL_RULES, PRESET_VARIANTS } from '../constants/rulesData';
import { errorMessage } from '../services/api';
import { loadCustomRules } from '../services/customRules';
import { useRun } from '../hooks/useRun';
import { Loading, LoadError } from '../components/Feedback';
import LivesCard from '../components/tracker/LivesCard';
import TeamCard from '../components/tracker/TeamCard';
import BossStrip from '../components/tracker/BossStrip';
import Encounters from '../components/tracker/Encounters';
import '../components/tracker/tracker.css';

function RuleBlock({ title, description, color }) {
  return (
    <div style={{ marginBottom: '1rem', borderLeft: `3px solid ${color}`, paddingLeft: '1rem' }}>
      <h4 style={{ color, margin: '0 0 0.25rem', fontSize: '1.1rem' }}>{title}</h4>
      <p style={{ color: 'var(--text-muted)', lineHeight: 1.5, fontSize: '0.95rem', margin: 0 }}>{description}</p>
    </div>
  );
}

function SaveIndicator({ saveState }) {
  if (saveState.status === 'saved') return <span className="save-indicator"><Check size={16} /> Guardado</span>;
  if (saveState.status === 'error') return <span className="save-indicator failed"><CloudAlert size={16} /> Sin guardar</span>;
  return <span className="save-indicator"><LoaderCircle size={16} className="spin" /> Guardando…</span>;
}

function BackLink() {
  return <Link to="/mis-partidas" className="btn btn-outline"><ArrowLeft size={18} /> Volver a Partidas</Link>;
}

function saveErrorText(error) {
  if (error?.response?.status === 401) {
    return 'Tu sesión ha caducado. Inicia sesión en otra pestaña y pulsa Reintentar para no perder los últimos cambios.';
  }
  return `Los últimos cambios no se han guardado. ${error?.response || error?.request ? errorMessage(error) : 'Libera espacio en el navegador.'}`;
}

function Tracker({ id }) {
  const { run, status, loadError, reload, update, saveState, retrySave } = useRun(id);
  const [customRules] = useState(loadCustomRules);

  if (status === 'loading') return <Loading server label="Cargando partida…" />;
  if (status === 'error') return <LoadError message={errorMessage(loadError)} onRetry={reload} />;
  if (status === 'missing') {
    return (
      <div className="feedback">
        <p>Esta partida no existe o no es tuya.</p>
        <BackLink />
      </div>
    );
  }
  if (status === 'login') {
    return (
      <div className="feedback">
        <p>Esta partida está guardada en una cuenta. Inicia sesión para verla.</p>
        <Link to="/login" state={{ from: `/tracker/${id}` }} className="btn btn-primary"><LogIn size={18} /> Iniciar sesión</Link>
      </div>
    );
  }

  const knownRules = [...PRESET_VARIANTS, ...customRules];

  return (
    <div className="container" style={{ paddingBottom: '4rem', paddingTop: '1rem' }}>
      <div className="tracker-page-header">
        <BackLink />
        <SaveIndicator saveState={saveState} />
        <span className="type-badge tracker-game">Juego: {run.game}</span>
      </div>

      {saveState.status === 'error' && (
        <div className="save-error" role="alert">
          <span>{saveErrorText(saveState.error)}</span>
          <button type="button" className="btn btn-outline" onClick={retrySave}>Reintentar</button>
        </div>
      )}

      <div className="tracker-grid">
        <div className="glass" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', minWidth: 0 }}>
          <input
            className="input tracker-title-input"
            aria-label="Nombre de la partida"
            placeholder="Nombre de la partida..."
            maxLength={255}
            value={run.name}
            onChange={(e) => update(r => ({ ...r, name: e.target.value }), { typing: true })}
          />

          <h3 style={{ color: 'var(--accent)', margin: '0 0 1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <ScrollText /> Reglamento Activo
          </h3>

          <div style={{ flex: 1, maxHeight: '600px', overflowY: 'auto', paddingRight: '1rem' }}>
            {UNIVERSAL_RULES.map(rule => (
              <RuleBlock key={rule.id} title={rule.name} description={rule.description} color="var(--primary)" />
            ))}
            {run.extraRules.map((name, index) => (
              <RuleBlock
                key={`${index}-${name}`}
                title={name}
                description={knownRules.find(rule => rule.name === name)?.description || 'Regla personalizada del jugador.'}
                color="var(--accent)"
              />
            ))}
          </div>
        </div>

        <div className="tracker-sidebar">
          <LivesCard lives={run.vidasActuales} maxLives={run.vidasMax} update={update} />
          <TeamCard team={run.team} encounters={run.encounters} update={update} />
        </div>
      </div>

      <BossStrip run={run} update={update} />
      <Encounters run={run} update={update} />
    </div>
  );
}

export default function PartidaTracker() {
  const { id } = useParams();
  // Con `key`, cambiar de partida empieza de cero: nada de una se guarda en otra.
  return <Tracker key={id} id={id} />;
}
