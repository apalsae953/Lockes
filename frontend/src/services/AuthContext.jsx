import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import api, { API_URL, getToken, setToken, clearToken } from './api';
import { AuthContext } from './useAuth';

const RETRY_DELAYS = [2000, 5000];
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Devuelve el usuario del token guardado, o null si el servidor lo rechaza (401).
 * Si no hay conexión lo reintenta y, si sigue fallando, lanza el error: no saber
 * quién es no significa que haya cerrado sesión.
 */
async function fetchUser() {
  for (let attempt = 0; ; attempt++) {
    try {
      const response = await api.get('/api/me');
      return response.data.user;
    } catch (error) {
      if (error.response?.status === 401) return null;
      if (attempt >= RETRY_DELAYS.length) throw error;
      await wait(RETRY_DELAYS[attempt]);
    }
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // Sin token es un invitado: no hay nada que esperar.
  const [loading, setLoading] = useState(() => Boolean(getToken()));
  // Hay token, pero no se ha podido hablar con el servidor.
  const [offline, setOffline] = useState(false);
  // El servidor ha rechazado el token: hay que explicar por qué ya no se ve la cuenta.
  const [expired, setExpired] = useState(false);

  // Solo cuenta la última comprobación: una respuesta tardía de un token viejo no
  // puede cerrar la sesión recién abierta.
  const lastCheck = useRef(0);

  // El token ha dejado de valer. Va antes de la primera petición para cubrirla.
  useEffect(() => {
    const interceptor = api.interceptors.response.use(undefined, (error) => {
      const sentToken = error.config?.headers?.Authorization;
      if (error.response?.status === 401 && sentToken && sentToken === `Bearer ${getToken()}`) {
        clearToken();
        setUser(null);
        setExpired(true);
      }
      return Promise.reject(error);
    });
    return () => api.interceptors.response.eject(interceptor);
  }, []);

  const resolveSession = useCallback(async () => {
    const check = ++lastCheck.current;
    try {
      const current = await fetchUser();
      if (check !== lastCheck.current) return null;
      setUser(current);
      if (current) setExpired(false);
      setOffline(false);
      return current;
    } catch (error) {
      console.error('No se ha podido comprobar la sesión:', error);
      if (check === lastCheck.current) setOffline(true);
      return null;
    } finally {
      if (check === lastCheck.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (getToken()) resolveSession();
  }, [resolveSession]);

  const checkUser = useCallback(() => {
    setLoading(true);
    return resolveSession();
  }, [resolveSession]);

  const startSession = useCallback((data) => {
    lastCheck.current++;
    if (data.token) setToken(data.token);
    setExpired(false);
    setOffline(false);
    setLoading(false);
    setUser(data.user);
    return data;
  }, []);

  const login = useCallback(
    async (credentials) => startSession((await api.post('/api/login', credentials)).data),
    [startSession]
  );

  const register = useCallback(
    async (userData) => startSession((await api.post('/api/register', userData)).data),
    [startSession]
  );

  const logout = useCallback(async () => {
    try {
      await api.post('/api/logout');
    } catch (error) {
      console.error('Error al cerrar sesión en el servidor:', error);
    } finally {
      lastCheck.current++;
      clearToken();
      setExpired(false);
      setLoading(false);
      setOffline(false);
      setUser(null);
    }
  }, []);

  const updateProfile = useCallback(async (data) => {
    const response = await api.put('/api/profile', data);
    setUser(response.data.user);
    return response.data;
  }, []);

  // Recuperación de contraseña deshabilitada temporalmente: cuando vuelva, aquí
  // van forgotPassword(email) y resetPassword(data), contra /api/forgot-password
  // y /api/reset-password.

  const loginWithGoogle = useCallback(() => {
    const isMobile = window.Capacitor?.isNativePlatform?.() ?? false;
    const base = API_URL.replace(/\/$/, '');
    window.location.href = `${base}/auth/google?platform=${isMobile ? 'mobile' : 'web'}`;
  }, []);

  const value = useMemo(
    () => ({ user, loading, offline, expired, login, register, logout, loginWithGoogle, checkUser, updateProfile }),
    [user, loading, offline, expired, login, register, logout, loginWithGoogle, checkUser, updateProfile]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
