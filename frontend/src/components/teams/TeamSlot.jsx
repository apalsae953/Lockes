import { Plus, X } from 'lucide-react';
import { describeItem } from '../../constants/itemsData';
import { formatPokemonName } from '../../services/pokeApi';
import TypeBadge from '../TypeBadge';

export default function TeamSlot({ pokemon, onAdd, onRemove, onPickItem, onRemoveItem }) {
  if (!pokemon) {
    return (
      <button type="button" className="team-slot glass empty" onClick={onAdd}>
        <span className="team-slot-empty-content">
          <span className="team-slot-plus"><Plus size={28} /></span>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600 }}>Añadir</span>
        </span>
      </button>
    );
  }

  const name = formatPokemonName(pokemon.name);
  const item = describeItem(pokemon.item);

  return (
    <div className="team-slot glass filled" style={{ background: `linear-gradient(135deg, var(--type-${pokemon.types[0]}) 0%, var(--bg-dark) 120%)` }}>
      <button type="button" className="team-slot-remove" onClick={onRemove} aria-label={`Quitar a ${name} del equipo`} title="Quitar del equipo"><X size={14} /></button>
      <div style={{ position: 'relative', display: 'flex', justifyContent: 'center', width: '100%' }}>
        <img src={pokemon.image || pokemon.sprite} alt="" className="team-slot-img" />
        {item && <div title={item.label} className="team-slot-item-floating"><img src={item.sprite} alt="" /></div>}
      </div>
      <div className="team-slot-info">
        <span className="team-slot-name">{name}</span>
        <div style={{ display: 'flex', gap: '0.25rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '0.75rem' }}>
          {pokemon.types.map(t => <TypeBadge key={t} type={t} style={{ fontSize: '0.65rem', padding: '0.15rem 0.5rem' }} />)}
        </div>
        <div className="pokemon-item-container">
          {item ? (
            <div className="equipped-item-badge">
              <button type="button" className="equipped-item-change" onClick={onPickItem} title="Cambiar objeto">
                <img src={item.sprite} alt="" className="equipped-item-sprite" />
                <span className="equipped-item-name">{item.label}</span>
              </button>
              <button type="button" onClick={onRemoveItem} className="equipped-item-remove-btn" aria-label={`Quitar ${item.label}`} title="Quitar objeto"><X size={12} /></button>
            </div>
          ) : (
            <button type="button" onClick={onPickItem} className="empty-item-badge"><Plus size={12} /><span>Objeto</span></button>
          )}
        </div>
      </div>
    </div>
  );
}
