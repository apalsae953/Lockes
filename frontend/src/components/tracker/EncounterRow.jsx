import { memo, useRef } from 'react';
import { Camera, GripVertical, Trash2 } from 'lucide-react';
import { applySprites, confirmSpecies, deleteEncounter, nextSprite, STATUSES, updateEncounter } from '../../services/runs';
import { findPokemonSprites } from '../../services/pokeApi';
import { useUi } from '../../hooks/useUi';

const describe = (enc) => enc.mote || enc.pokemon || enc.lugar || 'esta ruta';

function EncounterRow({ enc, dragging, update, onDragStart, onStep }) {
  const { toast, confirm } = useUi();
  // Especie cuya imagen ya está puesta: no se vuelve a pedir al salir del campo.
  const lookedUp = useRef(enc.img ? enc.pokemon.trim() : '');

  const edit = (field) => (event) =>
    update(r => updateEncounter(r, enc.id, { [field]: event.target.value }), { typing: true });

  const lookUpSpecies = async () => {
    update(r => confirmSpecies(r, enc.id));
    const pokemon = enc.pokemon.trim();
    if (pokemon === lookedUp.current) return;
    lookedUp.current = pokemon;
    if (!pokemon) return;
    try {
      const forms = await findPokemonSprites(pokemon);
      update(r => applySprites(r, enc.id, pokemon, forms));
    } catch {
      lookedUp.current = '';
      toast('No se ha podido buscar la imagen. Comprueba tu conexión.', 'error');
    }
  };

  const changeStatus = (event) => {
    const status = event.target.value;
    update(r => {
      const next = updateEncounter(r, enc.id, { status });
      if (status === 'Muerto' && next.vidasActuales !== r.vidasActuales) {
        toast(`${describe(enc)} ha caído. Vidas restantes: ${next.vidasActuales}`);
      }
      return next;
    });
  };

  const remove = async () => {
    const empty = !enc.pokemon && !enc.mote;
    if (empty || await confirm({ title: 'Eliminar captura', message: `Se borrará ${describe(enc)} de la tabla.` })) {
      update(r => deleteEncounter(r, enc.id));
    }
  };

  const onHandleKey = (event) => {
    const step = { ArrowUp: -1, ArrowDown: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const handle = event.currentTarget;
    onStep(enc.id, step);
    requestAnimationFrame(() => handle.focus());
  };

  const forms = enc.imgForms?.length ?? 0;
  const sprite = enc.img ? <img src={enc.img} alt="" /> : <Camera size={16} opacity={0.3} />;

  return (
    <tr data-encounter={enc.id} className={dragging ? 'dragging' : undefined}>
      <td>
        <button
          type="button"
          className="drag-handle"
          onPointerDown={(e) => onDragStart(e, enc.id)}
          onKeyDown={onHandleKey}
          aria-label={`Mover ${describe(enc)}: arrastra o usa las flechas arriba y abajo`}
          title="Arrastra para reordenar"
        >
          <GripVertical size={18} />
        </button>
      </td>
      <td>
        <input className="input cell-input" aria-label="Lugar" placeholder="Nueva ruta o cueva..." value={enc.lugar} onChange={edit('lugar')} style={{ borderColor: 'transparent' }} />
      </td>
      <td>
        <div className="species-cell">
          {forms > 1 ? (
            <button
              type="button"
              className="sprite has-forms"
              onClick={() => update(r => nextSprite(r, enc.id))}
              title={`Cambiar forma (${(enc.imgFormIndex || 0) + 1}/${forms})`}
              aria-label={`Cambiar forma de ${enc.pokemon}`}
            >
              {sprite}
              <span className="forms-count">{forms}</span>
            </button>
          ) : (
            <span className="sprite">{sprite}</span>
          )}
          <input
            className="input cell-input"
            aria-label="Especie"
            placeholder="Bulbasaur..."
            list="species-names"
            autoComplete="off"
            value={enc.pokemon}
            onChange={edit('pokemon')}
            onBlur={lookUpSpecies}
            onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
          />
        </div>
      </td>
      <td>
        <input className="input cell-input" aria-label="Apodo" placeholder="Apodo..." value={enc.mote} onChange={edit('mote')} />
      </td>
      <td>
        <select
          className={`input status-badge status-${enc.status.toLowerCase().replace(' ', '')}`}
          aria-label="Estado"
          value={enc.status}
          onChange={changeStatus}
        >
          {STATUSES.map(status => <option key={status}>{status}</option>)}
        </select>
      </td>
      <td>
        <button type="button" className="icon-btn" onClick={remove} aria-label={`Eliminar ${describe(enc)}`} title="Eliminar fila">
          <Trash2 size={18} />
        </button>
      </td>
    </tr>
  );
}

export default memo(EncounterRow);
