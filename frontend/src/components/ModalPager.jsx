import { ChevronLeft, ChevronRight } from 'lucide-react';

const buttonStyle = { padding: '0.4rem 0.8rem', fontSize: '0.8rem' };

/** Pie de las fichas de Pokémon y habilidad. `page` empieza en 0. */
export default function ModalPager({ page, labels, color, onChange }) {
  return (
    <div className="modal-pager">
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {labels.map((label, index) => (
          <button
            key={label}
            type="button"
            className="modal-pager-dot"
            aria-label={label}
            aria-current={page === index ? 'page' : undefined}
            title={label}
            onClick={() => onChange(index)}
            style={{ '--dot': page === index ? color : undefined }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', gap: '1rem' }}>
        <button type="button" className="btn btn-outline" onClick={() => onChange(page - 1)} disabled={page === 0} style={buttonStyle}>
          <ChevronLeft size={16} /> Ant.
        </button>
        <button type="button" className="btn btn-outline" onClick={() => onChange(page + 1)} disabled={page === labels.length - 1} style={buttonStyle}>
          Sig. <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}
