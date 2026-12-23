/**
 * Cola de guardado: agrupa los cambios seguidos, envía de uno en uno (siempre lo
 * último) y no da por perdido lo que falla.
 *
 * onStatus recibe 'pending' | 'saving' | 'saved' | 'error'.
 */
export function createSaver({ save, onStatus = () => {}, delay = 1000, retryDelay = 10000 }) {
  let pending = null;  // { value } aún sin enviar
  let current = null;  // { value } enviándose
  let timer = null;
  let running = Promise.resolve();

  const schedule = (ms) => {
    clearTimeout(timer);
    timer = setTimeout(flush, ms);
  };

  async function run() {
    while (pending) {
      current = pending;
      pending = null;
      onStatus('saving');
      try {
        await save(current.value);
        current = null;
      } catch (error) {
        pending = pending ?? current;
        current = null;
        onStatus('error', error);
        // Un 4xx volverá a fallar igual; lo demás suele ser conexión o servidor.
        const status = error?.response?.status;
        if (!status || status >= 500 || status === 429) schedule(retryDelay);
        return;
      }
    }
    onStatus('saved');
  }

  /** Envía ya lo pendiente. La promesa acaba cuando no queda nada por enviar. */
  function flush() {
    clearTimeout(timer);
    if (pending && !current) running = run();
    return running;
  }

  return {
    push(value, { now = false } = {}) {
      pending = { value };
      onStatus('pending');
      if (now) flush();
      else schedule(delay);
    },
    flush,
    /** Lo último sin confirmar por el servidor, o null. */
    unsaved: () => (pending ?? current)?.value ?? null,
  };
}
