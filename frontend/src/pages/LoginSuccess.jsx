import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Loading } from '../components/Feedback';
import { getToken, setToken } from '../services/api';
import { useAuth } from '../services/useAuth';

/** Vuelta del login con Google: /login-success?token=… */
export default function LoginSuccess() {
  const { checkUser } = useAuth();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const token = params.get('token');

  useEffect(() => {
    let active = true;
    if (token) setToken(token);
    checkUser().then(() => {
      // Con `replace` el token no se queda en el historial del navegador. Si el
      // servidor lo rechaza ya no hay token; si no hay conexión, se conserva.
      if (active) navigate(getToken() ? '/mis-partidas' : '/login?error=auth_failed', { replace: true });
    });
    return () => { active = false; };
  }, [token, checkUser, navigate]);

  return <Loading server label="Cargando datos de entrenador…" />;
}
