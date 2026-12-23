import { useEffect, useRef, useState } from 'react';

const EDGE = 120; // Cerca del borde de la pantalla, la página se desplaza sola.

const rowOf = (id) => document.querySelector(`[data-encounter="${CSS.escape(id)}"]`);

/**
 * Reordena filas `[data-encounter]` arrastrando con ratón o dedo. El asa necesita
 * `touch-action: none`. Llama a onMove(id, idDestino) al pasar de la mitad de otra fila.
 */
export function useRowDrag(onMove) {
  const [draggingId, setDraggingId] = useState(null);
  const stop = useRef(null);

  useEffect(() => () => stop.current?.(), []);

  const startDrag = (event, id) => {
    if (event.button !== 0) return;
    event.preventDefault();
    let { clientX: x, clientY: y } = event;
    let frame = 0;

    const tick = () => {
      const bottom = window.innerHeight - EDGE;
      if (y < EDGE) window.scrollBy(0, -Math.ceil(16 * (EDGE - y) / EDGE));
      else if (y > bottom) window.scrollBy(0, Math.ceil(16 * (y - bottom) / EDGE));

      const target = document.elementFromPoint(x, y)?.closest('[data-encounter]');
      const row = rowOf(id);
      if (target && row && target !== row) {
        const { top, height } = target.getBoundingClientRect();
        const goingDown = row.getBoundingClientRect().top < top;
        const middle = top + height / 2;
        if (goingDown ? y > middle : y < middle) onMove(id, target.dataset.encounter);
      }
      frame = requestAnimationFrame(tick);
    };
    const track = (e) => { x = e.clientX; y = e.clientY; };

    stop.current = () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('pointermove', track);
      window.removeEventListener('pointerup', stop.current);
      window.removeEventListener('pointercancel', stop.current);
      document.body.classList.remove('is-dragging');
      stop.current = null;
      setDraggingId(null);
    };
    window.addEventListener('pointermove', track);
    window.addEventListener('pointerup', stop.current);
    window.addEventListener('pointercancel', stop.current);
    document.body.classList.add('is-dragging');
    setDraggingId(id);
    frame = requestAnimationFrame(tick);
  };

  return { draggingId, startDrag };
}
