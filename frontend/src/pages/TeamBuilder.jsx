import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Edit3, Users, X } from 'lucide-react';
import { Loading, LoadError } from '../components/Feedback';
import FolderModal from '../components/teams/FolderModal';
import ItemSearchModal from '../components/teams/ItemSearchModal';
import PokemonSearchModal from '../components/teams/PokemonSearchModal';
import TeamAnalysis from '../components/teams/TeamAnalysis';
import TeamList from '../components/teams/TeamList';
import TeamSlot from '../components/teams/TeamSlot';
import { useTeams } from '../hooks/useTeams';
import { useUi } from '../hooks/useUi';
import { errorMessage } from '../services/api';
import { MAX_TEAM_NAME } from '../services/teams';
import { useAuth } from '../services/useAuth';

const NEW_FOLDER = '__new__';

function TeamName({ team, onRename }) {
  const [draft, setDraft] = useState(null); // null: no se está editando

  if (draft === null) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <h2 style={{ fontSize: '1.6rem', flex: 1, margin: 0, overflowWrap: 'anywhere' }}>{team.name}</h2>
        <button type="button" className="icon-btn team-edit-name-btn" style={{ margin: 0, color: 'var(--text-muted)' }} onClick={() => setDraft(team.name)} aria-label="Cambiar nombre" title="Cambiar nombre"><Edit3 size={18} /></button>
      </div>
    );
  }

  const submit = (event) => {
    event.preventDefault();
    const name = draft.trim();
    if (name && name !== team.name) onRename(name);
    setDraft(null);
  };

  return (
    <form onSubmit={submit} style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
      <input
        className="input"
        autoFocus
        aria-label="Nombre del equipo"
        maxLength={MAX_TEAM_NAME}
        value={draft}
        onChange={e => setDraft(e.target.value)}
        onKeyDown={e => { if (e.key === 'Escape') setDraft(null); }}
        style={{ flex: 1, minWidth: 0, fontSize: '1.4rem', fontFamily: "'Outfit', sans-serif", fontWeight: 800, padding: '0.5rem 1rem' }}
      />
      <button type="submit" className="icon-btn" style={{ margin: 0, background: 'rgba(34,197,94,0.15)', color: '#22c55e' }} aria-label="Guardar nombre"><Check size={22} /></button>
      <button type="button" className="icon-btn" style={{ margin: 0, background: 'rgba(239,68,68,0.15)' }} onClick={() => setDraft(null)} aria-label="Cancelar"><X size={22} /></button>
    </form>
  );
}

function TeamWorkspace({ userId }) {
  const { confirm } = useUi();
  const { teams, error, reload, createTeam, changeTeam, deleteTeam } = useTeams(userId);
  const [selectedId, setSelectedId] = useState(null);
  const [searchSlot, setSearchSlot] = useState(null);
  const [itemSlot, setItemSlot] = useState(null);
  const [creatingFolder, setCreatingFolder] = useState(false);

  if (error) return <LoadError message={errorMessage(error)} onRetry={reload} />;
  if (!teams) return <Loading server label="Cargando tus equipos…" />;

  const team = teams.find(t => t.id === selectedId) ?? teams[0] ?? null;
  const members = team?.pokemon.filter(Boolean) ?? [];
  const folders = [...new Set(teams.map(t => t.folder).filter(Boolean))];

  const setSlot = (slot, pokemon) =>
    changeTeam(team.id, { pokemon: team.pokemon.map((p, i) => (i === slot ? pokemon : p)) });

  const create = async () => {
    const id = await createTeam(`Equipo ${teams.length + 1}`);
    if (id) setSelectedId(id);
  };

  const remove = async ({ id, name }) => {
    if (await confirm({ title: 'Eliminar equipo', message: `Se borrará "${name}". No se puede deshacer.` })) deleteTeam(id);
  };

  const changeFolder = (event) => {
    if (event.target.value === NEW_FOLDER) setCreatingFolder(true);
    else changeTeam(team.id, { folder: event.target.value || null });
  };

  return (
    <>
      {!userId && teams.length > 0 && (
        <div className="notice">
          <p>Tus equipos se guardan solo en este navegador. <Link to="/login" state={{ from: '/equipos' }}>Inicia sesión</Link> para pasarlos a tu cuenta.</p>
        </div>
      )}

      <div className="team-builder-layout">
        <TeamList teams={teams} selectedId={team?.id} onSelect={setSelectedId} onCreate={create} onDelete={remove} />

        <div className="team-main-panel">
          {!team ? (
            <div className="glass" style={{ padding: '5rem 2rem', textAlign: 'center' }}>
              <Users size={60} style={{ color: 'var(--text-muted)', opacity: 0.3, marginBottom: '1rem' }} />
              <h2 style={{ color: 'var(--text-muted)', fontWeight: 600 }}>Crea tu primer equipo</h2>
              <p style={{ color: 'var(--text-muted)', marginTop: '0.5rem' }}>Pulsa "Nuevo" para empezar.</p>
            </div>
          ) : (
            <>
              <div className="glass team-header-card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: '0.75rem' }}>
                <TeamName key={team.id} team={team} onRename={name => changeTeam(team.id, { name })} />
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', borderTop: '1px solid var(--glass-border)', paddingTop: '0.75rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 'bold' }}>
                    Carpeta:
                    <select value={team.folder ?? ''} onChange={changeFolder} className="input" style={{ fontSize: '0.85rem', padding: '0.4rem 2rem 0.4rem 0.75rem', width: '180px' }}>
                      <option value="">Sin carpeta</option>
                      {folders.map(f => <option key={f} value={f}>{f}</option>)}
                      <option value={NEW_FOLDER}>+ Nueva carpeta...</option>
                    </select>
                  </label>
                  <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem', fontWeight: 'bold' }}>{members.length}/6 Pokémon</span>
                </div>
              </div>

              <div className="team-slots-grid">
                {team.pokemon.map((pokemon, slot) => (
                  <TeamSlot
                    key={slot}
                    pokemon={pokemon}
                    onAdd={() => setSearchSlot(slot)}
                    onRemove={() => setSlot(slot, null)}
                    onPickItem={() => setItemSlot(slot)}
                    onRemoveItem={() => setSlot(slot, { ...pokemon, item: null })}
                  />
                ))}
              </div>

              <TeamAnalysis pokemon={members} />
            </>
          )}
        </div>
      </div>

      {searchSlot !== null && (
        <PokemonSearchModal existingIds={members.map(p => p.id)} onSelect={pokemon => setSlot(searchSlot, { ...pokemon, item: null })} onClose={() => setSearchSlot(null)} />
      )}
      {itemSlot !== null && (
        <ItemSearchModal onSelect={item => setSlot(itemSlot, { ...team.pokemon[itemSlot], item })} onClose={() => setItemSlot(null)} />
      )}
      {creatingFolder && (
        <FolderModal onCreate={folder => changeTeam(team.id, { folder })} onClose={() => setCreatingFolder(false)} />
      )}
    </>
  );
}

export default function TeamBuilder() {
  const { user, loading, offline, checkUser } = useAuth();

  return (
    <div className="container" style={{ paddingTop: '2.5rem', paddingBottom: '6rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '3rem' }}>
        <h1 className="title-glow" style={{ fontSize: '3.5rem', marginBottom: '0.75rem' }}>
          <span className="gradient-text">Creador</span> de Equipos
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.15rem', maxWidth: '600px', margin: '0 auto' }}>
          Monta tus equipos, analiza sus estadísticas y comprueba sus resistencias y debilidades.
        </p>
      </div>

      {loading && <Loading server label="Cargando tus equipos…" />}
      {!loading && offline && <LoadError message={errorMessage()} onRetry={checkUser} />}
      {!loading && !offline && <TeamWorkspace key={user?.id ?? 'invitado'} userId={user?.id} />}
    </div>
  );
}
