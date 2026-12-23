import { useCallback, useMemo, useRef, useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { UiContext } from '../hooks/useUi';
import Modal from './Modal';

const TOAST_MS = { ok: 3000, error: 6000 };

export default function UiProvider({ children }) {
  const [toastState, setToastState] = useState(null);
  const [question, setQuestion] = useState(null);
  const timer = useRef(null);

  const toast = useCallback((message, type = 'ok') => {
    clearTimeout(timer.current);
    setToastState({ message, type });
    timer.current = setTimeout(() => setToastState(null), TOAST_MS[type]);
  }, []);

  const confirm = useCallback(
    (options) => new Promise(resolve => setQuestion({ ...options, resolve })),
    []
  );

  const answer = (value) => {
    question.resolve(value);
    setQuestion(null);
  };

  const value = useMemo(() => ({ toast, confirm }), [toast, confirm]);

  return (
    <UiContext.Provider value={value}>
      {children}

      {question && (
        <Modal
          title={question.title}
          role="alertdialog"
          maxWidth={420}
          onClose={() => answer(false)}
          footer={
            <>
              <button type="button" className="btn btn-outline" onClick={() => answer(false)}>Cancelar</button>
              <button type="button" className="btn btn-primary" data-autofocus onClick={() => answer(true)}>
                {question.confirmLabel ?? 'Eliminar'}
              </button>
            </>
          }
        >
          <p style={{ margin: 0, lineHeight: 1.6, color: 'var(--text-muted)' }}>{question.message}</p>
        </Modal>
      )}

      <div role="status" aria-live="polite">
        {toastState && (
          <div className={`toast-notification glass toast-${toastState.type}`}>
            {toastState.type === 'error' ? <CircleAlert size={18} /> : <CircleCheck size={18} />}
            <span>{toastState.message}</span>
          </div>
        )}
      </div>
    </UiContext.Provider>
  );
}
