import { useState } from 'react';
import { ChevronDown, ChevronRight, Folder, FolderOpen, LoaderCircle, Plus, Trash2, Users } from 'lucide-react';

const ellipsis = { overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' };

function TeamItem({ team, selected, onSelect, onDelete }) {
  return (
    <div className={`team-list-item ${selected ? 'active' : ''}`} style={{ padding: 0 }}>
      <button type="button" className="team-list-select" aria-current={selected ? 'true' : undefined} onClick={() => onSelect(team.id)}>
        <span style={{ fontWeight: 700, fontSize: '0.9rem', ...ellipsis }}>{team.name}</span>
        <span style={{ display: 'flex', gap: '0.15rem' }}>
          {team.pokemon.map((p, slot) => (
            <span key={slot} className={`team-list-dot ${p ? '' : 'empty'}`}>
              {p && <img src={p.sprite || p.image} alt="" />}
            </span>
          ))}
        </span>
      </button>
      <button type="button" className="icon-btn team-delete-btn" onClick={() => onDelete(team)} aria-label={`Eliminar ${team.name}`} title="Eliminar equipo">
        <Trash2 size={14} />
      </button>
    </div>
  );
}

export default function TeamList({ teams, selectedId, onSelect, onCreate, onDelete }) {
  const [collapsed, setCollapsed] = useState({});
  const [creating, setCreating] = useState(false);

  const create = async () => {
    setCreating(true);
    await onCreate();
    setCreating(false);
  };

  const folders = [...new Set(teams.map(t => t.folder).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'));
  const groups = [...folders, null]
    .map(folder => ({ folder, items: teams.filter(t => t.folder === folder) }))
    .filter(group => group.items.length > 0);

  return (
    <div className="team-list-sidebar glass">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.25rem' }}>
        <h3 style={{ margin: 0, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}><Users size={18} /> Mis Equipos</h3>
        <button type="button" className="btn btn-primary" onClick={create} disabled={creating} style={{ padding: '0.5rem 1rem', fontSize: '0.85rem' }}>
          {creating ? <LoaderCircle size={16} className="spin" /> : <Plus size={16} />} Nuevo
        </button>
      </div>

      {teams.length === 0 && (
        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
          <Users size={40} style={{ opacity: 0.3, marginBottom: '0.75rem' }} />
          <p style={{ fontSize: '0.9rem' }}>Aún no tienes equipos.<br />¡Crea tu primer equipo!</p>
        </div>
      )}

      <div className="team-list-items" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
        {groups.map(({ folder, items }) => {
          const key = folder ?? '';
          const closed = Boolean(collapsed[key]);
          return (
            <div key={key} className="team-folder-group">
              {(folder || folders.length > 0) && (
                <button type="button" className={`team-folder-header ${folder ? '' : 'none'}`} aria-expanded={!closed} onClick={() => setCollapsed({ ...collapsed, [key]: !closed })}>
                  {closed ? <ChevronRight size={14} /> : <ChevronDown size={14} />}
                  {closed ? <Folder size={16} /> : <FolderOpen size={16} />}
                  <span style={{ flex: 1, textAlign: 'left', ...ellipsis }}>{folder ?? 'Sin carpeta'}</span>
                  <span style={{ fontSize: '0.75rem', opacity: 0.6 }}>({items.length})</span>
                </button>
              )}
              {!closed && (
                <div className="team-folder-teams" style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.35rem' }}>
                  {items.map(team => (
                    <TeamItem key={team.id} team={team} selected={team.id === selectedId} onSelect={onSelect} onDelete={onDelete} />
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
