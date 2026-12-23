import { useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { ArrowRight, CircleAlert, LoaderCircle, Lock, Mail, User as UserIcon } from 'lucide-react';
import IconField from '../components/IconField';
import { Loading } from '../components/Feedback';
import { errorMessage } from '../services/api';
import { useAuth } from '../services/useAuth';

const MIN_PASSWORD = 8;
const EMPTY = { name: '', email: '', password: '', confirmPassword: '' };

export default function Login() {
  const { user, loading, login, register, loginWithGoogle } = useAuth();
  const [params] = useSearchParams();
  const location = useLocation();
  const [esRegistro, setEsRegistro] = useState(false);
  const [datos, setDatos] = useState(EMPTY);
  const [enviando, setEnviando] = useState(false);
  // null: aún no se ha enviado nada y manda el error que traiga la dirección (Google).
  const [errorEnvio, setErrorEnvio] = useState(null);

  const error = errorEnvio ?? (params.get('error') ? 'No se ha podido iniciar sesión con Google. Inténtalo de nuevo.' : '');
  const campo = (nombre) => ({
    value: datos[nombre],
    onChange: (e) => setDatos({ ...datos, [nombre]: e.target.value }),
    required: true,
  });

  if (user) return <Navigate to={location.state?.from ?? '/mis-partidas'} replace />;
  if (loading) return <Loading server label="Comprobando tu sesión…" />;

  const manejarEnvio = async (e) => {
    e.preventDefault();
    if (esRegistro && datos.password !== datos.confirmPassword) {
      setErrorEnvio('Las contraseñas no coinciden.');
      return;
    }
    setErrorEnvio('');
    setEnviando(true);
    try {
      if (esRegistro) await register(datos);
      else await login({ email: datos.email, password: datos.password });
    } catch (err) {
      setErrorEnvio(errorMessage(err));
      setEnviando(false);
    }
  };

  const cambiarModo = () => {
    setEsRegistro(!esRegistro);
    setErrorEnvio('');
  };

  return (
    <div className="login-page-container" style={{ background: 'var(--bg-dark)' }}>
      <div className="login-card-premium fade-in" style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)' }}>
        <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '2.5rem', fontWeight: '900', color: 'var(--text-main)', marginBottom: '0.2rem' }}>
            Nuz<span style={{ color: 'var(--primary)' }}>Tracker</span>
          </h1>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontWeight: '500' }}>
            {esRegistro ? 'Crea tu perfil de entrenador' : '¡Bienvenido de nuevo, Entrenador!'}
          </p>
        </div>

        {error && (
          <div role="alert" style={{ marginBottom: '1.25rem', padding: '0.75rem', background: 'var(--warning-bg)', borderRadius: '12px', color: 'var(--warning-text)', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: '0.5rem', border: '1px solid var(--warning-border)' }}>
            <CircleAlert size={16} style={{ flexShrink: 0 }} /> {error}
          </div>
        )}

        <form onSubmit={manejarEnvio}>
          {esRegistro && <IconField icon={UserIcon} label="Apodo" autoComplete="nickname" maxLength={255} {...campo('name')} />}
          <IconField icon={Mail} label="Email" type="email" autoComplete="email" {...campo('email')} />
          <IconField
            key={esRegistro ? 'nueva' : 'actual'}
            icon={Lock}
            label="Contraseña"
            type="password"
            autoComplete={esRegistro ? 'new-password' : 'current-password'}
            minLength={esRegistro ? MIN_PASSWORD : undefined}
            aria-describedby={esRegistro ? 'ayuda-password' : undefined}
            {...campo('password')}
          />
          {esRegistro && (
            <>
              <IconField icon={Lock} label="Repetir contraseña" type="password" autoComplete="new-password" {...campo('confirmPassword')} />
              <p id="ayuda-password" style={{ margin: '0 0 1rem 0.5rem', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                Mínimo {MIN_PASSWORD} caracteres.
              </p>
            </>
          )}

          <button type="submit" className="btn btn-primary btn-shine" style={{ width: '100%', marginTop: '0.5rem', padding: '1rem', fontSize: '1.1rem' }} disabled={enviando}>
            {enviando
              ? <><LoaderCircle size={22} className="spin" /> {esRegistro ? 'Creando cuenta…' : 'Entrando…'}</>
              : <>{esRegistro ? 'Registrarse' : 'Entrar'} <ArrowRight size={20} /></>}
          </button>
        </form>

        <div style={{ position: 'relative', margin: '1.5rem 0', textAlign: 'center' }}>
          <div style={{ position: 'absolute', top: '50%', left: 0, width: '100%', height: '1px', background: 'var(--glass-border)' }}></div>
          <span style={{ position: 'relative', zIndex: 1, background: 'var(--bg-darker)', padding: '0 1rem', color: 'var(--text-muted)', fontSize: '0.8rem', fontWeight: 'bold' }}>O</span>
        </div>

        <button onClick={loginWithGoogle} className="google-btn-premium" type="button" style={{ fontSize: '1rem', background: 'var(--text-main)', color: 'var(--bg-dark)' }}>
          <img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" width="22" alt="" />
          Continuar con Google
        </button>

        <div style={{ marginTop: '1.75rem', textAlign: 'center' }}>
          <button onClick={cambiarModo} type="button" style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '0.85rem', cursor: 'pointer', textDecoration: 'underline' }}>
            {esRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿Eres nuevo? Crea una cuenta gratis'}
          </button>
        </div>
      </div>
    </div>
  );
}
