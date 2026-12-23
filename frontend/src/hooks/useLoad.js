import { useEffect, useRef, useState } from 'react';

/**
 * Carga datos al mostrar un componente. `key` identifica lo que se pide: al cambiar
 * se vuelve a cargar y se descartan las respuestas viejas; con null no se pide nada.
 */
export function useLoad(key, load) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState({ token: null });
  const loader = useRef(load);
  const token = key === null ? null : `${key}#${attempt}`;

  useEffect(() => { loader.current = load; });

  useEffect(() => {
    if (token === null) return;
    let active = true;
    loader.current().then(
      data => { if (active) setResult({ token, data }); },
      error => {
        console.error('Error al cargar datos:', error);
        if (active) setResult({ token, error });
      }
    );
    return () => { active = false; };
  }, [token]);

  const current = result.token === token ? result : null;
  return {
    data: current?.data,
    error: current?.error,
    loading: token !== null && !current,
    retry: () => setAttempt(n => n + 1),
  };
}
