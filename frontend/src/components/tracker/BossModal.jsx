import { useState } from 'react';
import Modal from '../Modal';

const TITLES = ['Líder', 'Alto Mando', 'Campeón', 'Rival', 'Jefe de Equipo', 'Otro'];
const NUMBERED = ['Líder', 'Alto Mando'];

function toForm(boss) {
  if (!boss) return { name: '', titleType: 'Líder', titleNum: '1', level: '', customImgUrl: '' };
  const numbered = NUMBERED.find(title => boss.title?.startsWith(`${title} `));
  return {
    name: boss.name,
    titleType: numbered ?? (TITLES.includes(boss.title) ? boss.title : 'Otro'),
    titleNum: numbered ? boss.title.slice(numbered.length + 1) : '',
    level: boss.level ? String(boss.level) : '',
    customImgUrl: boss.customImgUrl || '',
  };
}

/** Crea o edita un jefe. `usedNames` evita dos iguales: los derrotados se guardan por nombre. */
export default function BossModal({ boss, usedNames, onSave, onClose }) {
  const [form, setForm] = useState(() => toForm(boss));
  const [error, setError] = useState('');
  const set = (field) => (event) => setForm({ ...form, [field]: event.target.value });
  const numbered = NUMBERED.includes(form.titleType);

  const submit = (event) => {
    event.preventDefault();
    const name = form.name.trim();
    if (!name) return setError('El nombre es obligatorio.');
    if (usedNames.includes(name)) return setError('Ya hay un jefe con ese nombre.');
    onSave({
      name,
      level: Math.max(0, parseInt(form.level) || 0),
      title: numbered && form.titleNum ? `${form.titleType} ${form.titleNum}` : form.titleType,
      img: 'pokemon-trainer',
      customImgUrl: form.customImgUrl.trim(),
    });
  };

  return (
    <Modal
      title={boss ? 'Editar jefe' : 'Crear jefe enemigo'}
      maxWidth={450}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" form="boss-form" className="btn btn-primary">{boss ? 'Guardar cambios' : 'Guardar jefe'}</button>
        </>
      }
    >
      <form id="boss-form" onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <label>
          <span className="form-label">Nombre del entrenador</span>
          <input className="input" data-autofocus value={form.name} onChange={set('name')} placeholder="Ej. Rojo..." maxLength={60} />
        </label>

        <div style={{ display: 'flex', gap: '1rem' }}>
          <label style={{ flex: 2 }}>
            <span className="form-label">Rango</span>
            <select className="input" value={form.titleType} onChange={set('titleType')}>
              {TITLES.map(title => <option key={title}>{title}</option>)}
            </select>
          </label>
          {numbered && (
            <label style={{ flex: 1 }}>
              <span className="form-label">Nº</span>
              <input type="number" className="input" value={form.titleNum} onChange={set('titleNum')} min="1" max="18" />
            </label>
          )}
        </div>

        <label>
          <span className="form-label">Nivel máximo <span style={{ color: 'var(--primary)' }}>(Opcional)</span></span>
          <input type="number" className="input" value={form.level} onChange={set('level')} min="0" max="100" placeholder="Vacío si no hay límite" />
        </label>

        <label>
          <span className="form-label">URL de fotografía <span style={{ color: 'var(--primary)' }}>(Opcional)</span></span>
          <input type="url" className="input" value={form.customImgUrl} onChange={set('customImgUrl')} placeholder="https://…" />
        </label>

        {error && <p role="alert" style={{ margin: 0, color: 'var(--primary)' }}>{error}</p>}
      </form>
    </Modal>
  );
}
