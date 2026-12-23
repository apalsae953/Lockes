import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CloudUpload, Gamepad2, LoaderCircle, PlaySquare, PlusCircle, Trash2 } from 'lucide-react';
import CreateRunModal from '../components/CreateRunModal';
import { Loading, LoadError } from '../components/Feedback';
import { flushRuns } from '../hooks/useRun';
import { useUi } from '../hooks/useUi';
import api, { errorMessage } from '../services/api';
import { addLocalRun, deleteLocalRun, isLocalRunId, loadLocalRuns, newLocalRunId, normalizeRun, toApiRun } from '../services/runs';
import { useAuth } from '../services/useAuth';

function RunCard({ run, badge, onDelete }) {
  const perdida = run.vidasMax !== null && run.vidasActuales === 0;
  return (
    <div className="card glass" style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '1rem' }}>
        <span className="type-badge" style={{ background: 'var(--accent)', color: '#fff' }}>{run.game.split('(')[0].trim()}</span>
        {badge && <span className="type-badge">{badge}</span>}
        {perdida && <span className="type-badge" style={{ background: 'var(--primary)', color: '#fff' }}>Terminada</span>}
      </div>
      <h3 style={{ margin: '0 0 0.5rem', overflowWrap: 'anywhere' }}>{run.name}</h3>
      <div style={{ fontSize: '1.25rem', fontWeight: 'bold', color: perdida ? 'var(--primary)' : 'var(--text-main)', marginBottom: '1rem' }}>
        Vidas: {run.vidasMax === null ? 'Ilimitadas (∞)' : `${run.vidasActuales} / ${run.vidasMax}`}
      </div>
      <p style={{ margin: '0 0 1.5rem' }}>Capturas: {run.capturesCount} · Bajas: {run.deathsCount}</p>
      <div style={{ display: 'flex', gap: '1rem', marginTop: 'auto' }}>
        <Link to={`/tracker/${run.id}`} className="btn btn-primary" style={{ flex: 1 }}><PlaySquare size={18} /> Jugar</Link>
        <button type="button" className="btn btn-outline" onClick={() => onDelete(run)} aria-label={`Borrar ${run.name}`} title="Borrar partida"><Trash2 size={18} /></button>
      </div>
    </div>
  );
}

export default function MisPartidas() {
  const { user, loading: comprobandoSesion, offline, checkUser } = useAuth();
  const { toast, confirm } = useUi();
  const navigate = useNavigate();
  const [enCuenta, setEnCuenta] = useState({ runs: null, error: null });
  const [locales, setLocales] = useState(loadLocalRuns);
  const [intento, setIntento] = useState(0);
  const [mostrarCrear, setMostrarCrear] = useState(false);
  const [creando, setCreando] = useState(false);
  const [subiendo, setSubiendo] = useState(false);
  const userId = user?.id;

  useEffect(() => {
    if (!userId) return;
    let active = true;
    (async () => {
      try {
        await flushRuns();
        const { data } = await api.get('/api/runs');
        if (active) setEnCuenta({ runs: data.map(normalizeRun), error: null });
      } catch (error) {
        console.error('Error al cargar las partidas:', error);
        if (active) setEnCuenta({ runs: null, error });
      }
    })();
    return () => { active = false; };
  }, [userId, intento]);

  const reintentar = () => {
    setEnCuenta({ runs: null, error: null });
    if (offline) checkUser();
    else setIntento(n => n + 1);
  };

  const crear = async (run) => {
    setCreando(true);
    try {
      let id = newLocalRunId();
      if (user) {
        const { data } = await api.post('/api/runs', toApiRun(run));
        id = data.id;
      } else {
        addLocalRun({ ...run, id });
      }
      navigate(`/tracker/${id}`);
    } catch (error) {
      console.error('Error al crear la partida:', error);
      toast(user ? errorMessage(error) : 'No queda espacio en el navegador para guardar la partida.', 'error');
      setCreando(false);
    }
  };

  const borrar = async (run) => {
    const seguro = await confirm({
      title: '¿Borrar partida?',
      message: `Se perderán todas las capturas y el progreso de "${run.name}". No se puede deshacer.`,
      confirmLabel: 'Sí, borrar',
    });
    if (!seguro) return;

    if (isLocalRunId(run.id)) {
      deleteLocalRun(run.id);
      setLocales(loadLocalRuns());
      return;
    }
    try {
      await api.delete(`/api/runs/${run.id}`);
    } catch (error) {
      // 404: ya se había borrado, por ejemplo desde otro dispositivo.
      if (error.response?.status !== 404) {
        toast(errorMessage(error), 'error');
        return;
      }
    }
    setEnCuenta(prev => ({ ...prev, runs: prev.runs?.filter(r => r.id !== run.id) ?? null }));
  };

  const subirLocales = async () => {
    setSubiendo(true);
    try {
      // De una en una, y cada copia local se borra solo cuando ya está en la cuenta.
      for (const run of locales) {
        const { data } = await api.post('/api/runs', toApiRun(run));
        deleteLocalRun(run.id);
        setLocales(loadLocalRuns());
        setEnCuenta(prev => ({ ...prev, runs: [normalizeRun(data), ...(prev.runs ?? [])] }));
      }
      toast('Partidas subidas a tu cuenta');
    } catch (error) {
      console.error('Error al subir las partidas:', error);
      toast(errorMessage(error), 'error');
    } finally {
      setSubiendo(false);
    }
  };

  const sinConexion = !user && offline;
  const cargando = comprobandoSesion || (user && !enCuenta.runs && !enCuenta.error);
  const partidas = [...(user && enCuenta.runs ? enCuenta.runs : []), ...locales];

  return (
    <div className="container" style={{ paddingBottom: '4rem', paddingTop: '2rem' }}>
      <div className="partidas-page-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '3rem' }}>
        <h1 className="title-glow" style={{ fontSize: '3rem' }}>Mis <span className="gradient-text">Partidas</span></h1>
        <button type="button" className="btn btn-primary" onClick={() => setMostrarCrear(true)} disabled={comprobandoSesion}>
          <PlusCircle size={20} /> Crear Partida
        </button>
      </div>

      {!user && !offline && !comprobandoSesion && (
        <div className="notice">
          <p><strong>Atención, entrenador:</strong> tus partidas se guardan solo en este navegador. <Link to="/login">Inicia sesión</Link> para tenerlas en la nube y no perderlas.</p>
        </div>
      )}

      {user && enCuenta.runs && locales.length > 0 && (
        <div className="notice info">
          <p>
            {locales.length === 1 ? 'Tienes 1 partida guardada' : `Tienes ${locales.length} partidas guardadas`} solo en este navegador. Súbelas a tu cuenta para no perderlas.
          </p>
          <button type="button" className="btn btn-primary" onClick={subirLocales} disabled={subiendo}>
            {subiendo ? <LoaderCircle size={18} className="spin" /> : <CloudUpload size={18} />} Subir a mi cuenta
          </button>
        </div>
      )}

      {cargando && <Loading server label="Cargando tus aventuras…" />}
      {!cargando && (sinConexion || enCuenta.error) && (
        <LoadError message={errorMessage(enCuenta.error)} onRetry={reintentar} />
      )}

      {!cargando && partidas.length > 0 && (
        <div className="grid grid-3">
          {partidas.map(run => (
            <RunCard key={run.id} run={run} badge={(user || offline) && isLocalRunId(run.id) ? 'Solo aquí' : null} onDelete={borrar} />
          ))}
        </div>
      )}

      {!cargando && !sinConexion && !enCuenta.error && partidas.length === 0 && (
        <div className="card glass" style={{ textAlign: 'center', padding: '4rem 2rem' }}>
          <Gamepad2 size={64} color="var(--text-muted)" style={{ margin: '0 auto 1rem' }} />
          <h2>Aún no tienes partidas</h2>
          <p>Crea tu primer Nuzlocke para empezar a llevar el registro de tus capturas.</p>
        </div>
      )}

      {mostrarCrear && <CreateRunModal creating={creando} onCreate={crear} onClose={() => setMostrarCrear(false)} />}
    </div>
  );
}
