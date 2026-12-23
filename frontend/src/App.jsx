import { lazy, Suspense, useEffect } from 'react';
import { HashRouter as Router, Routes, Route, Link, useLocation, useNavigationType } from 'react-router-dom';
import { App as CapApp } from '@capacitor/app';
import { Capacitor } from '@capacitor/core';
import Navbar from './components/Navbar';
import ErrorBoundary from './components/ErrorBoundary';
import UiProvider from './components/UiProvider';
import { Loading } from './components/Feedback';
import Home from './pages/Home';
import LoginSuccess from './pages/LoginSuccess';
import { useAuth } from './services/useAuth';

// Cada página se descarga al visitarla.
const Login = lazy(() => import('./pages/Login'));
const Profile = lazy(() => import('./pages/Profile'));
const Pokedex = lazy(() => import('./pages/Pokedex'));
const AbilityDex = lazy(() => import('./pages/AbilityDex'));
const TablaTipos = lazy(() => import('./pages/TablaTipos'));
const MisReglas = lazy(() => import('./pages/MisReglas'));
const MisPartidas = lazy(() => import('./pages/MisPartidas'));
const PartidaTracker = lazy(() => import('./pages/PartidaTracker'));
const TeamBuilder = lazy(() => import('./pages/TeamBuilder'));
// Deshabilitadas temporalmente: pages/Contact, pages/ForgotPassword y pages/ResetPassword.

function NotFound() {
  return (
    <div className="feedback">
      <h1>Página no encontrada</h1>
      <p>Esta ruta no lleva a ninguna parte. ¡Quizá se la ha llevado un Zubat!</p>
      <Link to="/" className="btn btn-primary">Volver al inicio</Link>
    </div>
  );
}

/** Al entrar en una página se empieza arriba; con atrás y adelante se respeta la posición. */
function ScrollToTop() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();
  useEffect(() => {
    if (navigation !== 'POP') window.scrollTo(0, 0);
  }, [pathname, navigation]);
  return null;
}

/** Sin este aviso, al caducar la sesión parecería que las partidas se han borrado. */
function ExpiredNotice() {
  const { expired } = useAuth();
  const { pathname } = useLocation();
  if (!expired || pathname.startsWith('/login')) return null;
  return (
    <div className="container" style={{ paddingTop: '1.5rem' }}>
      <div className="notice" role="alert" style={{ marginBottom: 0 }}>
        <p>Tu sesión ha caducado. <Link to="/login" state={{ from: pathname }}>Inicia sesión</Link> para volver a ver lo que tienes en tu cuenta: sigue guardado.</p>
      </div>
    </div>
  );
}

/** En Android, el login con Google vuelve por lockes://login-success o lockes://login. */
function useDeepLinks() {
  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    const open = (rawUrl) => {
      if (!rawUrl) return;
      try {
        const { hostname, search } = new URL(rawUrl.replace('lockes://', 'http://'));
        if (['login-success', 'login'].includes(hostname)) {
          window.location.hash = `/${hostname}${search}`;
        }
      } catch (error) {
        console.error('Error al procesar el enlace de la app:', error);
      }
    };

    const listener = CapApp.addListener('appUrlOpen', ({ url }) => open(url));
    CapApp.getLaunchUrl().then(launch => open(launch?.url));
    return () => { listener.then(l => l.remove()); };
  }, []);
}

export default function App() {
  useDeepLinks();

  return (
    <Router>
      <ScrollToTop />
      <UiProvider>
        <Navbar />
        <ExpiredNotice />
        <ErrorBoundary>
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/login" element={<Login />} />
              <Route path="/login-success" element={<LoginSuccess />} />
              <Route path="/perfil" element={<Profile />} />
              <Route path="/pokedex" element={<Pokedex />} />
              <Route path="/habilidex" element={<AbilityDex />} />
              <Route path="/tipos" element={<TablaTipos />} />
              <Route path="/mis-reglas" element={<MisReglas />} />
              <Route path="/mis-partidas" element={<MisPartidas />} />
              <Route path="/tracker/:id" element={<PartidaTracker />} />
              <Route path="/equipos" element={<TeamBuilder />} />
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </ErrorBoundary>
      </UiProvider>
    </Router>
  );
}
