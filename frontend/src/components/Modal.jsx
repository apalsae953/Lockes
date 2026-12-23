import { X } from 'lucide-react';
import { useBackdrop, useDialog } from '../hooks/useDialog';

export default function Modal({ title, onClose, children, footer, maxWidth = 500, role = 'dialog' }) {
  const ref = useDialog(onClose);
  const backdrop = useBackdrop(onClose);

  return (
    <div className="modal-overlay" {...backdrop}>
      <div ref={ref} tabIndex={-1} role={role} aria-modal="true" aria-label={title} className="modal-content glass dialog" style={{ maxWidth }}>
        <div className="dialog-header">
          <h3>{title}</h3>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
        </div>
        <div className="dialog-body">{children}</div>
        {footer && <div className="dialog-footer">{footer}</div>}
      </div>
    </div>
  );
}
