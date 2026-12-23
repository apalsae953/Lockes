import { useCallback, useEffect, useRef, useState } from 'react';
import api, { API_URL, getToken } from '../services/api';
import { useAuth } from '../services/useAuth';
import { findLocalRun, isLocalRunId, normalizeRun, toApiChanges, updateLocalRun } from '../services/runs';
import { createSaver } from '../services/saver';

// Guardados que seguían en marcha al salir de una partida, por id.
const leftovers = new Map();

/** Termina de guardar lo pendiente antes de volver a pedir partidas a la API. */
export async function flushRuns() {
  await Promise.all([...leftovers].map(async ([id, saver]) => {
    await saver.flush();
    if (saver.unsaved()) throw new Error(`La partida ${id} tiene cambios sin guardar`);
    leftovers.delete(id);
  }));
}

/** Último intento al cerrar la pestaña: `keepalive` deja que la petición termine. */
function saveOnExit(id, run) {
  fetch(new URL(`/api/runs/${id}`, new URL(API_URL, window.location.origin)), {
    method: 'PATCH',
    keepalive: true,
    headers: {
      'Accept': 'application/json',
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${getToken()}`,
    },
    body: JSON.stringify(toApiChanges(run)),
  }).catch(() => {});
}

/**
 * Carga una partida (de la API o, si el id es local, del navegador) y guarda sola
 * cada cambio. `update` recibe una función partida → partida de services/runs.js.
 *
 * status: 'loading' | 'ready' | 'missing' | 'login' | 'error'
 */
export function useRun(id) {
  const { user, loading: sessionLoading, offline, checkUser } = useAuth();
  const local = isLocalRunId(id);

  const [run, setRun] = useState(() => (local ? findLocalRun(id) : null));
  const [loadError, setLoadError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const [saveState, setSaveState] = useState({ status: 'saved' });
  const [saver] = useState(() => createSaver({
    save: (value) => (local ? updateLocalRun(value) : api.patch(`/api/runs/${id}`, toApiChanges(value))),
    onStatus: (status, error) => setSaveState({ status, error }),
  }));
  const latest = useRef(run);
  const mounted = useRef(false);
  const userId = user?.id;

  useEffect(() => {
    if (local || !userId || latest.current) return;
    let active = true;
    (async () => {
      try {
        await flushRuns();
        const { data } = await api.get(`/api/runs/${id}`);
        if (!active) return;
        latest.current = normalizeRun(data);
        setRun(latest.current);
      } catch (error) {
        console.error('Error al cargar la partida:', error);
        if (active) setLoadError(error);
      }
    })();
    return () => { active = false; };
  }, [id, local, userId, attempt]);

  useEffect(() => {
    mounted.current = true;
    const onPageHide = () => {
      const unsaved = saver.unsaved();
      if (!unsaved) return;
      if (local) updateLocalRun(unsaved);
      else saveOnExit(id, unsaved);
    };
    // En el móvil, pasar a otra app puede ser lo último que ocurra.
    const onVisibilityChange = () => { if (document.hidden) saver.flush(); };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      mounted.current = false;
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      if (saver.unsaved()) {
        leftovers.set(id, saver);
        saver.flush();
      }
    };
  }, [id, local, saver]);

  // Avisar antes de cerrar solo si guardar está fallando.
  const failing = saveState.status === 'error';
  useEffect(() => {
    if (!failing) return;
    const warn = (event) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [failing]);

  /** Con `typing` se espera a que el usuario deje de escribir antes de guardar. */
  const update = useCallback((change, { typing = false } = {}) => {
    if (!mounted.current || !latest.current) return;
    const next = change(latest.current);
    if (next === latest.current) return;
    latest.current = next;
    setRun(next);
    saver.push(next, { now: local || !typing });
  }, [local, saver]);

  const reload = () => {
    setLoadError(null);
    setAttempt(n => n + 1);
    if (offline) checkUser();
  };

  let status = 'loading';
  if (local) status = run ? 'ready' : 'missing';
  else if (!sessionLoading && !offline && !user && !failing) status = 'login';
  else if (run) status = 'ready';
  else if ([403, 404].includes(loadError?.response?.status)) status = 'missing';
  else if (loadError || (offline && !sessionLoading)) status = 'error';

  return { run, status, loadError, reload, update, saveState, retrySave: saver.flush };
}
