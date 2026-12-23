import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { BookOpen, ChevronDown, Gamepad, LogIn, LogOut, Menu, RefreshCw, Sparkles, User as UserIcon, X } from 'lucide-react';
import { flushRuns } from '../hooks/useRun';
import { useUi } from '../hooks/useUi';
import { useAuth } from '../services/useAuth';

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon';

function Cuenta() {
  const { user, loading, offline, checkUser, logout } = useAuth();
  const { confirm } = useUi();

  const salir = async () => {
    try {
      await flushRuns();
    } catch {
      const seguro = await confirm({
        title: 'Hay cambios sin guardar',
        message: 'La última partida que abriste tiene cambios que no se han podido guardar. Si cierras sesión ahora, se perderán.',
        confirmLabel: 'Cerrar sesión',
      });
      if (!seguro) return;
    }
    await logout();
  };

  if (user) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
        <Link to="/perfil" className="nav-profile-link" aria-label={`Mi perfil: ${user.name}`}>
          {user.avatar
            ? <img src={user.avatar} referrerPolicy="no-referrer" alt="" style={{ width: '28px', height: '28px', borderRadius: '50%', border: '1px solid var(--primary)' }} />
            : <span style={{ padding: '0.4rem', background: 'var(--glass-border)', borderRadius: '50%', display: 'flex' }}><UserIcon size={16} /></span>}
          <span className="nav-user-name">{user.name}</span>
        </Link>
        <button type="button" onClick={salir} className="logout-btn" aria-label="Cerrar sesión" title="Cerrar sesión"><LogOut size={18} /></button>
      </div>
    );
  }
  if (loading) return null;
  if (offline) {
    return (
      <button type="button" className="login-nav-btn" onClick={checkUser} aria-label="Reconectar" title="No se ha podido conectar con el servidor">
        <RefreshCw size={18} /> <span className="nav-user-name">Reconectar</span>
      </button>
    );
  }
  return <Link to="/login" className="login-nav-btn" aria-label="Iniciar sesión"><LogIn size={18} /> <span className="nav-user-name">Iniciar sesión</span></Link>;
}

export default function Navbar() {
  const { pathname } = useLocation();
  const [modoClaro, setModoClaro] = useState(() => localStorage.getItem('theme') === 'light');
  // Guardan la ruta en la que se abrieron: al cambiar de página quedan cerrados.
  const [desplegableEn, setDesplegableEn] = useState(null);
  const [menuEn, setMenuEn] = useState(null);
  const desplegableRef = useRef(null);
  const desplegable = desplegableEn === pathname;
  const menu = menuEn === pathname;

  const cerrar = () => {
    setDesplegableEn(null);
    setMenuEn(null);
  };

  useEffect(() => {
    document.body.classList.toggle('light-mode', modoClaro);
    localStorage.setItem('theme', modoClaro ? 'light' : 'dark');
  }, [modoClaro]);

  useEffect(() => {
    const alPulsar = (e) => {
      if (!desplegableRef.current?.contains(e.target)) setDesplegableEn(null);
    };
    const alTeclear = (e) => {
      if (e.key === 'Escape') cerrar();
    };
    document.addEventListener('pointerdown', alPulsar);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('pointerdown', alPulsar);
      document.removeEventListener('keydown', alTeclear);
    };
  }, []);

  // Pasar el ratón abre el desplegable, pero solo en el menú de escritorio.
  const conRaton = (accion) => (e) => {
    if (e.pointerType === 'mouse' && window.innerWidth > 768) accion();
  };

  const enlace = (to, texto, activo = pathname === to) => (
    <Link to={to} className={`nav-link ${activo ? 'active' : ''}`} aria-current={pathname === to ? 'page' : undefined} onClick={cerrar}>{texto}</Link>
  );
  const enDex = ['/pokedex', '/habilidex'].includes(pathname);

  return (
    <nav className="navbar" aria-label="Principal">
      <div className="container nav-content">
        <div className="nav-main" style={{ display: 'flex', alignItems: 'center', width: '100%', gap: '1rem', justifyContent: 'space-between' }}>
          <Link to="/" className="nav-logo gradient-text" aria-label="NuzTracker, inicio" style={{ marginRight: '1rem' }} onClick={cerrar}>
            <Gamepad size={34} color="#ef4444" />
            <span>NuzTracker</span>
          </Link>

          <div id="menu-principal" className={`nav-links ${menu ? 'mobile-open' : ''}`}>
            {enlace('/', 'Reglas')}
            <div
              ref={desplegableRef}
              className={`nav-dropdown-wrapper ${desplegable ? 'dropdown-open' : ''}`}
              style={{ display: 'flex', alignItems: 'center' }}
              onPointerEnter={conRaton(() => setDesplegableEn(pathname))}
              onPointerLeave={conRaton(() => setDesplegableEn(null))}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem', width: '100%' }}>
                {enlace('/pokedex', 'Pokédex', enDex)}
                <button
                  type="button"
                  className="nav-dropdown-toggle"
                  aria-label="Más opciones de Pokédex"
                  aria-expanded={desplegable}
                  onClick={() => setDesplegableEn(desplegable ? null : pathname)}
                  style={{ color: enDex || desplegable ? 'var(--text-main)' : 'var(--text-muted)' }}
                >
                  <ChevronDown size={14} style={{ transition: 'transform 0.25s', transform: desplegable ? 'rotate(180deg)' : 'none' }} />
                </button>
              </div>
              <div className="nav-dropdown-menu">
                <Link to="/pokedex" className={`nav-dropdown-item ${pathname === '/pokedex' ? 'active' : ''}`} onClick={cerrar}><BookOpen size={16} /> Pokédex</Link>
                <Link to="/habilidex" className={`nav-dropdown-item ${pathname === '/habilidex' ? 'active' : ''}`} onClick={cerrar}><Sparkles size={16} /> Habilidex</Link>
              </div>
            </div>
            {enlace('/tipos', 'Tipos')}
            {enlace('/mis-reglas', 'Mis Reglas')}
            {enlace('/mis-partidas', 'Partidas', pathname === '/mis-partidas' || pathname.startsWith('/tracker/'))}
            {enlace('/equipos', 'Equipos')}
          </div>

          <div className="nav-user-section">
            {/* El sprite es el del modo al que se cambia: 337 Lunatone, 338 Solrock */}
            <button
              type="button"
              className="theme-toggle-btn"
              onClick={() => setModoClaro(!modoClaro)}
              aria-label={modoClaro ? 'Cambiar a modo oscuro' : 'Cambiar a modo claro'}
              title={modoClaro ? 'Cambiar a Modo Oscuro (Lunatone)' : 'Cambiar a Modo Claro (Solrock)'}
            >
              <img src={`${SPRITES}/${modoClaro ? 337 : 338}.png`} alt="" style={{ width: '45px', height: '45px', filter: modoClaro ? 'none' : 'drop-shadow(0 0 8px var(--primary))' }} />
            </button>
            <Cuenta />
            <button type="button" className="mobile-menu-btn" onClick={() => setMenuEn(menu ? null : pathname)} aria-label={menu ? 'Cerrar menú' : 'Abrir menú'} aria-expanded={menu} aria-controls="menu-principal">
              {menu ? <X size={26} /> : <Menu size={26} />}
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
}
