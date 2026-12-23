import { useState } from 'react';
import { MAX_FOLDER_NAME } from '../../services/teams';
import Modal from '../Modal';

export default function FolderModal({ onCreate, onClose }) {
  const [name, setName] = useState('');

  const submit = (event) => {
    event.preventDefault();
    if (!name.trim()) return;
    onCreate(name.trim());
    onClose();
  };

  return (
    <Modal
      title="Nueva carpeta"
      maxWidth={400}
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn btn-outline" onClick={onClose}>Cancelar</button>
          <button type="submit" form="nueva-carpeta" className="btn btn-primary" disabled={!name.trim()}>Crear</button>
        </>
      }
    >
      <form id="nueva-carpeta" onSubmit={submit}>
        <input className="input" data-autofocus aria-label="Nombre de la carpeta" placeholder="Nombre de la carpeta..." maxLength={MAX_FOLDER_NAME} value={name} onChange={e => setName(e.target.value)} />
      </form>
    </Modal>
  );
}
