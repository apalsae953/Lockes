import { useRef, useState } from 'react';
import { Edit2, Lock, Plus, Save, Trash2 } from 'lucide-react';
import { UNIVERSAL_RULES, PRESET_VARIANTS } from '../constants/rulesData';
import { useUi } from '../hooks/useUi';
import { loadCustomRules, saveCustomRules } from '../services/customRules';

const VACIA = { name: '', description: '' };

function RuleCard({ rule, onEdit, onDelete }) {
  const locked = !onEdit;
  return (
    <div className="card glass" style={{ padding: '1.5rem', marginBottom: '1rem', borderLeft: `4px solid ${locked ? 'var(--text-muted)' : 'var(--primary)'}` }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '0.5rem' }}>
        <h3 style={{ fontSize: '1.2rem', margin: 0, overflowWrap: 'anywhere' }}>
          {locked && <Lock size={16} color="var(--text-muted)" style={{ flexShrink: 0 }} />}
          {rule.name}
        </h3>
        {!locked && (
          <div style={{ display: 'flex' }}>
            <button type="button" className="icon-btn" style={{ color: 'var(--accent)' }} onClick={() => onEdit(rule)} aria-label={`Editar ${rule.name}`} title="Editar"><Edit2 size={18} /></button>
            <button type="button" className="icon-btn" onClick={() => onDelete(rule)} aria-label={`Eliminar ${rule.name}`} title="Eliminar"><Trash2 size={18} /></button>
          </div>
        )}
      </div>
      <p style={{ color: 'var(--text-muted)', lineHeight: 1.5, margin: '0.75rem 0 0', overflowWrap: 'anywhere' }}>{rule.description}</p>
    </div>
  );
}

export default function MisReglas() {
  const { toast, confirm } = useUi();
  const [reglas, setReglas] = useState(loadCustomRules);
  const [idEditando, setIdEditando] = useState(null);
  const [form, setForm] = useState(VACIA);
  const formRef = useRef(null);

  const guardarReglas = (nuevas) => {
    saveCustomRules(nuevas);
    setReglas(nuevas);
  };

  const limpiar = () => {
    setIdEditando(null);
    setForm(VACIA);
  };

  const manejarEnvio = (e) => {
    e.preventDefault();
    const name = form.name.trim();
    const description = form.description.trim();
    if (!name || !description) {
      toast('Escribe un nombre y una descripción', 'error');
      return;
    }
    // Las partidas guardan las reglas por nombre.
    const repetida = [...UNIVERSAL_RULES, ...PRESET_VARIANTS, ...reglas].some(r => r.name === name && r.id !== idEditando);
    if (repetida) {
      toast('Ya hay una regla con ese nombre', 'error');
      return;
    }
    if (idEditando) {
      guardarReglas(reglas.map(r => (r.id === idEditando ? { ...r, name, description } : r)));
    } else {
      guardarReglas([...reglas, { id: `cus_${Date.now()}`, name, description }]);
    }
    toast(idEditando ? 'Regla actualizada' : 'Regla añadida');
    limpiar();
  };

  const editar = ({ id, name, description }) => {
    setIdEditando(id);
    setForm({ name, description });
    formRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    formRef.current.querySelector('input').focus({ preventScroll: true });
  };

  const borrar = async ({ id, name }) => {
    if (!await confirm({ title: 'Eliminar regla', message: `Se borrará "${name}" de tu biblioteca. Las partidas que ya la usan conservarán su nombre, pero no la descripción.` })) return;
    guardarReglas(reglas.filter(r => r.id !== id));
    if (id === idEditando) limpiar();
  };

  return (
    <div className="container" style={{ paddingBottom: '4rem', paddingTop: '2rem' }}>
      <h1 className="title-glow reglas-page-header" style={{ fontSize: '3rem', marginBottom: '2rem' }}>
        Mis <span className="gradient-text">Reglas</span>
      </h1>

      <div className="glass" style={{ padding: '2rem', marginBottom: '3rem' }}>
        <h2 style={{ marginBottom: '1.5rem', color: 'var(--accent)' }}>{idEditando ? 'Editar Regla' : 'Crear Nueva Regla'}</h2>
        <form ref={formRef} onSubmit={manejarEnvio} style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          <label>
            <span className="form-label">Nombre de la Regla</span>
            <input className="input" placeholder="Ej. Regla de..." maxLength={80} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} />
          </label>
          <label>
            <span className="form-label">Descripción / Explicación Detallada</span>
            <textarea
              className="input"
              placeholder="Explica tu norma aquí..."
              style={{ minHeight: '100px', resize: 'vertical' }}
              value={form.description}
              onChange={e => setForm({ ...form, description: e.target.value })}
            />
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem' }}>
            <button type="submit" className="btn btn-primary">
              {idEditando ? <><Save size={18} /> Guardar Cambios</> : <><Plus size={18} /> Añadir a mi Biblioteca</>}
            </button>
            {idEditando && <button type="button" className="btn btn-outline" onClick={limpiar}>Cancelar</button>}
          </div>
        </form>
      </div>

      <div className="reglas-two-col" style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 1fr)', gap: '2rem' }}>
        <div>
          <h2 style={{ marginBottom: '1.5rem' }}>Oficiales <span style={{ fontSize: '1rem', color: 'var(--text-muted)' }}>(en todas las partidas)</span></h2>
          {UNIVERSAL_RULES.map(r => <RuleCard key={r.id} rule={r} />)}
          <h3 style={{ marginTop: '2rem', marginBottom: '1rem', color: 'var(--text-muted)', fontSize: '1.25rem' }}>Variantes opcionales</h3>
          {PRESET_VARIANTS.map(r => <RuleCard key={r.id} rule={r} />)}
        </div>
        <div>
          <h2 style={{ marginBottom: '1.5rem', color: 'var(--primary)' }}>Tus Normas Privadas</h2>
          {reglas.length === 0 ? (
            <div style={{ background: 'var(--bg-input)', padding: '2rem', borderRadius: '12px', textAlign: 'center', border: '1px dashed var(--glass-border)' }}>
              <p style={{ color: 'var(--text-muted)' }}>Todavía no tienes reglas. Empieza a crear arriba.</p>
            </div>
          ) : (
            reglas.map(r => <RuleCard key={r.id} rule={r} onEdit={editar} onDelete={borrar} />)
          )}
        </div>
      </div>
    </div>
  );
}
