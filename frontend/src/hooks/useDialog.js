import { useEffect, useRef, useState } from 'react';

const openDialogs = [];
const FOCUSABLE = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex="0"]';

/**
 * Comportamiento común de las ventanas: Escape cierra la de encima, el foco no se
 * sale con el tabulador y al cerrar vuelve a donde estaba. El elemento que reciba
 * la ref necesita tabIndex={-1}; `data-autofocus` marca qué campo enfocar al abrir.
 */
export function useDialog(onClose) {
  const ref = useRef(null);
  const close = useRef(onClose);
  const [opener] = useState(() => document.activeElement);

  useEffect(() => { close.current = onClose; });

  useEffect(() => {
    const node = ref.current;
    const entry = {};
    openDialogs.push(entry);
    document.body.style.overflow = 'hidden';
    (node.querySelector('[data-autofocus]') ?? node).focus();

    const onKeyDown = (event) => {
      if (openDialogs.at(-1) !== entry) return;
      if (event.key === 'Escape') {
        close.current();
      } else if (event.key === 'Tab') {
        const items = [...node.querySelectorAll(FOCUSABLE)];
        const edge = event.shiftKey ? items[0] : items.at(-1);
        if (document.activeElement === edge || !node.contains(document.activeElement)) {
          event.preventDefault();
          (event.shiftKey ? items.at(-1) : items[0])?.focus();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('keydown', onKeyDown);
      openDialogs.splice(openDialogs.indexOf(entry), 1);
      if (openDialogs.length === 0) document.body.style.overflow = '';
      opener?.focus?.();
    };
  }, [opener]);

  return ref;
}

/** Props para el fondo: cierra al pulsarlo, pero no al soltar ahí una selección de texto. */
export function useBackdrop(onClose) {
  const pressed = useRef(false);
  return {
    onPointerDown: (event) => { pressed.current = event.target === event.currentTarget; },
    onClick: (event) => {
      if (pressed.current && event.target === event.currentTarget) onClose();
    },
  };
}
