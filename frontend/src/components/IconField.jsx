import { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';

/** Campo con icono. En las contraseñas añade el botón de mostrarla. */
export default function IconField({ icon: Icon, label, type = 'text', ...props }) {
  const [visible, setVisible] = useState(false);
  const password = type === 'password';
  return (
    <div className="icon-field">
      <Icon size={16} aria-hidden="true" />
      <input className="input-premium" type={password && visible ? 'text' : type} aria-label={label} placeholder={label} {...props} />
      {password && (
        <button type="button" onClick={() => setVisible(!visible)} aria-label={visible ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      )}
    </div>
  );
}
