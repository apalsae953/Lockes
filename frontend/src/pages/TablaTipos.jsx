import { useRef, useState } from 'react';
import { Shield, Sword, X, Zap } from 'lucide-react';
import TypeBadge from '../components/TypeBadge';
import { attackMultiplier, calculateEffectiveness, TYPE_ES } from '../constants/typeData';
import { withAlpha } from '../services/pokeApi';

const TIPOS = Object.keys(TYPE_ES);
const colorDe = (tipo) => `var(--type-${tipo})`;
const separados = { display: 'flex', flexDirection: 'column', gap: '1.5rem' };

function Grupo({ titulo, color, vacio, children }) {
  return (
    <div>
      <h3 style={{ fontSize: '0.85rem', color, fontWeight: 900, textTransform: 'uppercase', letterSpacing: '1.5px', margin: '0 0 1rem' }}>{titulo}</h3>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
        {children.flat().length > 0 ? children : <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem', fontStyle: 'italic' }}>{vacio}</span>}
      </div>
    </div>
  );
}

const insignias = (tipos, multiplicador, clase = '') => tipos.map(t => (
  <TypeBadge key={t} type={t}>{multiplicador && <span className={`type-mult ${clase}`}>{multiplicador}</span>}</TypeBadge>
));

function Seccion({ icon: Icon, color, titulo, children }) {
  return (
    <section>
      <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '2rem' }}>
        <div style={{ display: 'flex', padding: '0.8rem', background: color, borderRadius: '12px', color: 'white' }}><Icon size={24} /></div>
        <h2 style={{ fontSize: '1.75rem', margin: 0, fontWeight: 800 }}>{titulo}</h2>
      </div>
      <div style={separados}>{children}</div>
    </section>
  );
}

export default function TablaTipos() {
  const [seleccion, setSeleccion] = useState([]);
  const detalleRef = useRef(null);

  const alternar = (tipo) => {
    if (seleccion.includes(tipo)) {
      setSeleccion(seleccion.filter(t => t !== tipo));
      return;
    }
    setSeleccion(seleccion.length < 2 ? [...seleccion, tipo] : [tipo]);
    requestAnimationFrame(() => detalleRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
  };

  // Con dos tipos cuenta el ataque que más daño haga.
  const mejorAtaque = (defensor) => Math.max(...seleccion.map(t => attackMultiplier(t, defensor)));
  const defensa = calculateEffectiveness(seleccion);
  const [principal] = seleccion;

  return (
    <div className="container" style={{ paddingBottom: '6rem', paddingTop: '3rem' }}>
      <header className="tipos-page-header" style={{ textAlign: 'center', marginBottom: '4rem' }}>
        <h1 className="title-glow" style={{ fontSize: '4rem', marginBottom: '1rem' }}>Tabla de <span className="gradient-text">Tipos</span></h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1.25rem', maxWidth: '700px', margin: '0 auto', lineHeight: 1.6 }}>
          Selecciona hasta <strong style={{ color: 'var(--primary)' }}>2 tipos</strong> para ver sus debilidades y resistencias combinadas. Ideal para analizar defensivamente a tu equipo.
        </p>
      </header>

      <div className="grid-6">
        {TIPOS.map(tipo => {
          const color = colorDe(tipo);
          const activo = seleccion.includes(tipo);
          return (
            <button
              key={tipo}
              type="button"
              aria-pressed={activo}
              onClick={() => alternar(tipo)}
              className={`card glass type-card ${activo ? 'active' : ''}`}
              style={activo ? {
                border: `2px solid ${color}`,
                background: `linear-gradient(135deg, rgba(255,255,255,0.1) 0%, ${withAlpha(color, 33)} 100%)`,
                boxShadow: `0 15px 35px -10px ${withAlpha(color, 53)}`,
              } : undefined}
            >
              <span className="type-card-icon" style={{ backgroundColor: color, boxShadow: `0 0 20px ${withAlpha(color, 67)}` }}><Zap size={24} color="white" /></span>
              <span className="type-card-name">{TYPE_ES[tipo]}</span>
            </button>
          );
        })}
      </div>

      {principal && (
        <div
          ref={detalleRef}
          className="card glass modal-page tipo-detail-card"
          style={{
            marginTop: '4rem',
            padding: '3rem',
            scrollMarginTop: '110px',
            border: `2px solid ${withAlpha(colorDe(principal), 20)}`,
            background: `linear-gradient(180deg, var(--glass-bg) 0%, ${withAlpha(colorDe(principal), 8)} 100%)`,
            position: 'relative',
          }}
        >
          <button type="button" onClick={() => setSeleccion([])} className="modal-close" aria-label="Quitar la selección"><X size={20} /></button>

          <h2 style={{ fontSize: '2rem', margin: '0 2.5rem 3rem', display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: '1rem' }}>
            Perfil de {seleccion.map(t => <TypeBadge key={t} type={t} style={{ fontSize: '0.9rem', padding: '0.4rem 1rem' }} />)}
          </h2>

          <div className="tipo-detail-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '3rem' }}>
            <Seccion icon={Sword} color="var(--primary)" titulo="Atacando">
              <Grupo titulo="Súper eficaz contra (x2)" color="var(--primary)" vacio="Sin coberturas críticas">
                {insignias(TIPOS.filter(t => mejorAtaque(t) === 2))}
              </Grupo>
              <Grupo titulo="Poco eficaz contra" color="var(--text-muted)" vacio="Ninguno">
                {insignias(TIPOS.filter(t => mejorAtaque(t) === 0), 'x0', 'none')}
                {insignias(TIPOS.filter(t => mejorAtaque(t) === 0.5))}
              </Grupo>
            </Seccion>

            <Seccion icon={Shield} color="var(--accent)" titulo="Defendiendo">
              <Grupo titulo="Débil contra" color="var(--warning-text)" vacio="Sin debilidades destacables">
                {insignias(defensa.superWeakness, 'x4', 'strong')}
                {insignias(defensa.weakness)}
              </Grupo>
              <Grupo titulo="Resistente a" color="var(--accent)" vacio="Sin resistencias">
                {insignias(defensa.immune, 'x0', 'none')}
                {insignias(defensa.superResistance, 'x0.25')}
                {insignias(defensa.resistance)}
              </Grupo>
            </Seccion>
          </div>
        </div>
      )}
    </div>
  );
}
