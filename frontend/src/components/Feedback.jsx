import { useEffect, useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';

const SLOW_MS = 5000;

/** Indicador de carga. `server` avisa de que la API gratuita tarda en despertar. */
export function Loading({ server = false, label = 'Cargando…' }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    if (!server) return;
    const timer = setTimeout(() => setSlow(true), SLOW_MS);
    return () => clearTimeout(timer);
  }, [server]);

  return (
    <div className="feedback" role="status">
      <div className="loader" />
      <p>{slow ? 'El servidor estaba dormido y está despertando. Puede tardar hasta un minuto…' : label}</p>
    </div>
  );
}

export function LoadError({ message, onRetry }) {
  return (
    <div className="feedback" role="alert">
      <WifiOff size={40} />
      <p>{message}</p>
      <button type="button" className="btn btn-outline" onClick={onRetry}>
        <RefreshCw size={18} /> Reintentar
      </button>
    </div>
  );
}
