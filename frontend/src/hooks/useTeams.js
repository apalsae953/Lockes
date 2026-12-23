import { useEffect, useRef, useState } from 'react';
import api, { errorMessage } from '../services/api';
import { loadLocalTeams, newTeam, normalizeTeam, saveLocalTeams, uploadLocalTeams } from '../services/teams';
import { useUi } from './useUi';

/**
 * Equipos de la cuenta (con userId) o del navegador (sin él). Los cambios se ven
 * al momento y se envían en orden; si uno falla, se avisa y vuelve lo guardado.
 */
export function useTeams(userId) {
  const { toast } = useUi();
  const [teams, setTeams] = useState(() => (userId ? null : loadLocalTeams()));
  const [error, setError] = useState(null);
  const [attempt, setAttempt] = useState(0);
  const confirmed = useRef(new Map()); // id → última versión que tiene el servidor
  const queue = useRef(Promise.resolve());
  const pending = useRef(0);

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        try {
          await uploadLocalTeams();
        } catch (uploadError) {
          // Sin conexión no se sigue; si el servidor los rechaza, siguen en el navegador.
          if (!uploadError.response) throw uploadError;
          console.error('Error al subir los equipos del navegador:', uploadError);
          if (active) toast('No se han podido subir a tu cuenta los equipos de este navegador.', 'error');
        }
        const { data } = await api.get('/api/teams');
        if (!active) return;
        const loaded = data.map(normalizeTeam);
        confirmed.current = new Map(loaded.map(team => [team.id, team]));
        setTeams(loaded);
      } catch (loadError) {
        console.error('Error al cargar los equipos:', loadError);
        if (active) setError(loadError);
      }
    })();
    return () => { active = false; };
  }, [userId, attempt, toast]);

  const saveLocally = (next) => {
    try {
      saveLocalTeams(next);
      setTeams(next);
      return true;
    } catch {
      toast('No queda espacio en el navegador para guardar el equipo.', 'error');
      return false;
    }
  };

  const reload = () => {
    setError(null);
    setAttempt(n => n + 1);
  };

  /** Crea un equipo vacío. Devuelve su id, o null si no se pudo. */
  const createTeam = async (name) => {
    const team = newTeam(name);
    if (!userId) return saveLocally([...teams, team]) ? team.id : null;
    try {
      const { data } = await api.post('/api/teams', { name, pokemon: team.pokemon, folder: null });
      const created = normalizeTeam(data);
      confirmed.current.set(created.id, created);
      setTeams(prev => [...prev, created]);
      return created.id;
    } catch (createError) {
      toast(errorMessage(createError), 'error');
      return null;
    }
  };

  /** Cambia { name }, { folder } o { pokemon } de un equipo. */
  const changeTeam = (id, changes) => {
    const apply = (list) => list.map(team => (team.id === id ? { ...team, ...changes } : team));
    if (!userId) {
      saveLocally(apply(teams));
      return;
    }
    setTeams(apply);
    pending.current++;
    queue.current = queue.current.then(async () => {
      try {
        const { data } = await api.put(`/api/teams/${id}`, changes);
        confirmed.current.set(id, normalizeTeam(data));
      } catch (saveError) {
        toast(`No se ha guardado el cambio. ${errorMessage(saveError)}`, 'error');
      }
      if (--pending.current === 0) {
        setTeams(prev => prev.map(team => confirmed.current.get(team.id) ?? team));
      }
    });
  };

  const deleteTeam = async (id) => {
    const without = (list) => list.filter(team => team.id !== id);
    if (!userId) {
      saveLocally(without(teams));
      return;
    }
    try {
      await api.delete(`/api/teams/${id}`);
    } catch (deleteError) {
      if (deleteError.response?.status !== 404) {
        toast(errorMessage(deleteError), 'error');
        return;
      }
    }
    setTeams(without);
  };

  return { teams, error, reload, createTeam, changeTeam, deleteTeam };
}
