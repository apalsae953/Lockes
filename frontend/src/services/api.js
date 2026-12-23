import axios from 'axios';

const TOKEN_KEY = 'token';

export const getToken = () => localStorage.getItem(TOKEN_KEY);
export const setToken = (token) => localStorage.setItem(TOKEN_KEY, token);
export const clearToken = () => localStorage.removeItem(TOKEN_KEY);

export const API_URL = import.meta.env.VITE_API_URL || '/';

const api = axios.create({
  baseURL: API_URL,
  // Render (plan gratis) puede tardar cerca de un minuto en despertar.
  timeout: 70000,
  headers: {
    'Accept': 'application/json',
    'Content-Type': 'application/json',
  }
});

api.interceptors.request.use(config => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** Mensaje en español que se puede enseñar tal cual al usuario. */
export function errorMessage(error, fallback = 'Algo ha fallado. Inténtalo de nuevo.') {
  const response = error?.response;
  if (!response) {
    return 'No se ha podido conectar con el servidor. Comprueba tu conexión e inténtalo de nuevo.';
  }
  if (response.status >= 500) {
    return 'El servidor ha fallado. Inténtalo de nuevo en un momento.';
  }
  const [firstError] = Object.values(response.data?.errors ?? {}).flat();
  return firstError || response.data?.message || fallback;
}

export default api;
