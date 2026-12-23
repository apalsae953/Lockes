import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CircleCheck, LoaderCircle, Mail, Save, User } from 'lucide-react';
import IconField from '../components/IconField';
import { Loading, LoadError } from '../components/Feedback';
import { useUi } from '../hooks/useUi';
import { errorMessage } from '../services/api';
import { useAuth } from '../services/useAuth';

const labelStyle = { display: 'block', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 'bold', margin: '0 0 0.5rem 0.5rem' };

function ProfileForm({ user, updateProfile }) {
  const { toast } = useUi();
  const [nombre, setNombre] = useState(user.name);
  const [guardando, setGuardando] = useState(false);
  const sinCambios = !nombre.trim() || nombre.trim() === user.name;

  const manejarEnvio = async (e) => {
    e.preventDefault();
    setGuardando(true);
    try {
      await updateProfile({ name: nombre.trim() });
      toast('Perfil actualizado');
    } catch (error) {
      toast(errorMessage(error), 'error');
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="login-page-container" style={{ background: 'var(--bg-dark)' }}>
      <div className="login-card-premium fade-in" style={{ maxWidth: '500px', padding: '2.5rem', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
        <div style={{ marginBottom: '2rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <Link to="/mis-partidas" aria-label="Volver a mis partidas" style={{ color: 'var(--text-muted)', display: 'flex' }}><ArrowLeft size={20} /></Link>
          <h1 style={{ fontSize: '1.8rem', fontWeight: '900', color: 'var(--text-main)' }}>Mi Perfil</h1>
        </div>

        <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
          <div style={{ position: 'relative', display: 'inline-block' }}>
            {user.avatar ? (
              <img src={user.avatar} referrerPolicy="no-referrer" alt="" style={{ width: '100px', height: '100px', borderRadius: '50%', border: '3px solid var(--primary)', padding: '3px' }} />
            ) : (
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'var(--glass-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', border: '3px solid var(--primary)' }}>
                <User size={48} color="var(--primary)" />
              </div>
            )}
            <div style={{ position: 'absolute', bottom: '0', right: '0', display: 'flex', background: 'var(--primary)', borderRadius: '50%', padding: '0.4rem', border: '3px solid var(--bg-darker)' }}>
              <CircleCheck size={14} color="white" />
            </div>
          </div>
          <p style={{ marginTop: '1rem', color: 'var(--text-main)', fontWeight: 'bold', fontSize: '1.2rem' }}>{user.name}</p>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>Entrenador de Nuzlockes</p>
        </div>

        <form onSubmit={manejarEnvio}>
          <span style={labelStyle}>NOMBRE DE ENTRENADOR</span>
          <IconField icon={User} label="Nombre de entrenador" autoComplete="nickname" required maxLength={255} value={nombre} onChange={(e) => setNombre(e.target.value)} />

          <span style={labelStyle}>CORREO ELECTRÓNICO (No editable)</span>
          <IconField icon={Mail} label="Correo electrónico" type="email" value={user.email} disabled style={{ opacity: 0.5, cursor: 'not-allowed' }} />

          <button type="submit" className="btn btn-primary btn-shine" style={{ width: '100%', marginTop: '1rem', padding: '1rem', fontWeight: 'bold' }} disabled={guardando || sinCambios}>
            {guardando ? <LoaderCircle size={20} className="spin" /> : <Save size={20} />} Guardar Cambios
          </button>
        </form>
      </div>
    </div>
  );
}

export default function Profile() {
  const { user, loading, offline, checkUser, updateProfile } = useAuth();

  if (user) return <ProfileForm user={user} updateProfile={updateProfile} />;
  if (loading) return <Loading server label="Cargando tu perfil…" />;
  if (offline) return <LoadError message={errorMessage()} onRetry={checkUser} />;
  return (
    <div className="feedback">
      <h2>Debes iniciar sesión para ver esta página</h2>
      <Link to="/login" state={{ from: '/perfil' }} className="btn btn-primary">Iniciar sesión</Link>
    </div>
  );
}
