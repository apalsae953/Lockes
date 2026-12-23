import { useCallback, useEffect, useState } from 'react';
import { FileSpreadsheet, MapPin, Plus, Search } from 'lucide-react';
import { addEncounter, moveEncounter, newEncounter, STATUSES } from '../../services/runs';
import { getSpeciesNames } from '../../services/pokeApi';
import { plain } from '../../services/pokemonNames';
import { useRowDrag } from '../../hooks/useRowDrag';
import { useUi } from '../../hooks/useUi';
import EncounterRow from './EncounterRow';

const PLURALS = { Pendiente: 'Pendientes', Vivo: 'Vivos', Muerto: 'Muertos', 'No Atrapado': 'No atrapados' };

async function exportExcel(run) {
  // La librería pesa casi la mitad de la web: solo se descarga al exportar.
  const XLSX = await import('xlsx');
  const sheet = XLSX.utils.json_to_sheet(run.encounters.map(e => ({
    'DONDE SE OBTUVO': e.lugar || 'Desconocido',
    'NOMBRE POKÉMON': e.pokemon || '---',
    'MOTE': e.mote || '---',
    'ESTADO': e.status,
  })));
  sheet['!cols'] = [{ wch: 30 }, { wch: 25 }, { wch: 20 }, { wch: 15 }];
  const book = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(book, sheet, 'Mis Capturas');
  const fileName = run.name.trim().replace(/[\\/:*?"<>|\s]+/g, '_') || 'partida';
  XLSX.writeFile(book, `Lockes_${fileName}.xlsx`);
}

export default function Encounters({ run, update }) {
  const { toast } = useUi();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState(null);
  const [species, setSpecies] = useState([]);

  const move = useCallback(
    (id, targetId) => update(r => moveEncounter(r, id, targetId), { typing: true }),
    [update]
  );
  const { draggingId, startDrag } = useRowDrag(move);

  useEffect(() => {
    let active = true;
    // Sin sugerencias se puede escribir igual.
    getSpeciesNames().then(names => { if (active) setSpecies(names); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const term = plain(search);
  const visible = run.encounters.filter(enc =>
    (!status || enc.status === status) &&
    [enc.lugar, enc.pokemon, enc.mote].some(text => plain(text).includes(term))
  );

  const step = (id, direction) => {
    const target = visible[visible.findIndex(e => e.id === id) + direction];
    if (target) move(id, target.id);
  };

  const addRoute = () => {
    const encounter = newEncounter();
    setSearch('');
    setStatus(null);
    update(r => addEncounter(r, encounter));
    requestAnimationFrame(() => document.querySelector(`[data-encounter="${encounter.id}"] input`)?.focus());
  };

  const download = async () => {
    try {
      await exportExcel(run);
    } catch (error) {
      console.error('Error al exportar:', error);
      toast('No se ha podido crear el Excel. Inténtalo de nuevo.', 'error');
    }
  };

  return (
    <section>
      <div className="captures-section-header">
        <h2><MapPin /> Tus Capturas</h2>
        <div className="captures-search-area">
          <Search size={18} />
          <input className="input" type="search" aria-label="Buscar ruta, Pokémon o apodo" placeholder="Buscar ruta, Pokémon o apodo..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="captures-action-btns">
          <button type="button" className="btn btn-outline" onClick={addRoute}><Plus size={18} /> Nueva Ruta</button>
          <button type="button" className="btn btn-outline btn-excel" onClick={download}><FileSpreadsheet size={18} /> Exportar Excel</button>
        </div>
      </div>

      <div className="filter-chips" role="group" aria-label="Filtrar por estado">
        <button type="button" className="chip" aria-pressed={!status} onClick={() => setStatus(null)}>
          Todas <strong>{run.encounters.length}</strong>
        </button>
        {STATUSES.map(s => (
          <button key={s} type="button" className="chip" aria-pressed={status === s} onClick={() => setStatus(status === s ? null : s)}>
            {PLURALS[s]} <strong>{run.encounters.filter(e => e.status === s).length}</strong>
          </button>
        ))}
      </div>

      <datalist id="species-names">
        {species.map(name => <option key={name} value={name} />)}
      </datalist>

      <div className="table-responsive">
        <table className="excel-table">
          <thead>
            <tr>
              <th style={{ width: '5%' }}><span className="sr-only">Mover</span></th>
              <th style={{ width: '22%' }}>Lugar (Ruta/Ciudad)</th>
              <th style={{ width: '25%' }}>Especie</th>
              <th style={{ width: '23%' }}>Apodo</th>
              <th style={{ width: '18%' }}>Estado</th>
              <th style={{ width: '7%' }}><span className="sr-only">Eliminar</span></th>
            </tr>
          </thead>
          <tbody>
            {visible.map(enc => (
              <EncounterRow key={enc.id} enc={enc} dragging={draggingId === enc.id} update={update} onDragStart={startDrag} onStep={step} />
            ))}
          </tbody>
        </table>
        {visible.length === 0 && (
          <p style={{ textAlign: 'center', padding: '3rem', color: 'var(--text-muted)' }}>
            {run.encounters.length === 0 ? 'No hay lugares de captura registrados.' : 'Ninguna captura coincide con el filtro.'}
          </p>
        )}
      </div>
    </section>
  );
}
