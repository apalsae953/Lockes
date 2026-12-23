import { useState } from 'react';
import { COMMON_ITEMS, itemSprite, POPULAR_ITEMS } from '../../constants/itemsData';
import { plain } from '../../services/pokemonNames';
import Modal from '../Modal';
import SearchInput from '../SearchInput';

const hideBroken = (event) => { event.currentTarget.style.visibility = 'hidden'; };

export default function ItemSearchModal({ onSelect, onClose }) {
  const [query, setQuery] = useState('');
  const term = plain(query);
  const results = COMMON_ITEMS.filter(item => (term
    ? plain(item.es).includes(term) || item.name.replace(/-/g, ' ').includes(term.replace(/-/g, ' '))
    : POPULAR_ITEMS.includes(item.name)));

  const choose = (item) => {
    onSelect({ name: item.name, displayName: item.es, sprite: itemSprite(item.name), effect: item.desc });
    onClose();
  };

  return (
    <Modal title="Buscar objeto" maxWidth={520} onClose={onClose}>
      <SearchInput data-autofocus label="En español o inglés (ej: restos, life orb...)" value={query} onChange={setQuery} />
      <div className="team-search-results">
        {results.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '2rem' }}>No se encontraron objetos.</p>
        )}
        {results.map(item => (
          <button key={item.name} type="button" className="team-search-result-item" onClick={() => choose(item)}>
            <img src={itemSprite(item.name)} alt="" loading="lazy" onError={hideBroken} style={{ width: '32px', height: '32px', objectFit: 'contain' }} />
            <span style={{ flex: 1, minWidth: 0 }}>
              <strong style={{ display: 'block', fontSize: '0.95rem' }}>{item.es}</strong>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{item.desc}</span>
            </span>
          </button>
        ))}
      </div>
    </Modal>
  );
}
