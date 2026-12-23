import { Component } from 'react';

/** Un fallo en una página enseña esto en vez de dejar toda la web en blanco. */
export default class ErrorBoundary extends Component {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error, info) {
    console.error('Error al mostrar la página:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="feedback" role="alert">
        <h1>Algo ha fallado</h1>
        <p>No se ha podido mostrar esta página. Recárgala para volver a intentarlo; tus datos guardados siguen a salvo.</p>
        {/* También recupera el caso de una versión nueva publicada con la web abierta. */}
        <button type="button" className="btn btn-primary" onClick={() => window.location.reload()}>Recargar</button>
      </div>
    );
  }
}
