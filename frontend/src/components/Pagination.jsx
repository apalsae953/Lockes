import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/** `page` empieza en 0. */
export default function Pagination({ page, pageCount, onChange }) {
  const [draft, setDraft] = useState(null); // lo que se está escribiendo

  const submit = () => {
    const number = parseInt(draft, 10);
    if (!Number.isNaN(number)) onChange(Math.min(pageCount, Math.max(1, number)) - 1);
    setDraft(null);
  };

  return (
    <nav className="pokedex-pagination" aria-label="Páginas" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '2rem', marginTop: '3rem' }}>
      <button type="button" className="btn btn-outline" onClick={() => onChange(page - 1)} disabled={page === 0} style={{ padding: '0.75rem 1.5rem' }}>
        <ChevronLeft size={20} /> Ant
      </button>
      <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontWeight: 'bold' }}>
        Página
        <input
          type="number"
          min="1"
          max={pageCount}
          className="input"
          value={draft ?? page + 1}
          onChange={e => setDraft(e.target.value)}
          onBlur={() => { if (draft !== null) submit(); }}
          onKeyDown={e => { if (e.key === 'Enter' && draft !== null) submit(); }}
          style={{ width: '70px', textAlign: 'center', padding: '0.5rem' }}
        />
        de {pageCount}
      </label>
      <button type="button" className="btn btn-outline" onClick={() => onChange(page + 1)} disabled={page + 1 >= pageCount} style={{ padding: '0.75rem 1.5rem' }}>
        Sig <ChevronRight size={20} />
      </button>
    </nav>
  );
}
