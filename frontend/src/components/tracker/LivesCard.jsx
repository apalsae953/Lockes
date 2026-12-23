import { useState } from 'react';
import { Heart, HeartCrack, Infinity as InfinityIcon } from 'lucide-react';
import { changeLives } from '../../services/runs';

export default function LivesCard({ lives, maxLives, update }) {
  const [previous, setPrevious] = useState(lives);
  const [hurt, setHurt] = useState(false);

  if (lives !== previous) {
    setPrevious(lives);
    setHurt(lives < previous);
  }

  const infinite = maxLives === null;
  const filled = infinite ? 100 : Math.min(100, (lives / (maxLives || 1)) * 100);

  return (
    <div className="glass lives-card">
      <h4>Vidas Restantes</h4>

      <div
        className={`lives-heart ${hurt ? 'animate-damage' : ''}`}
        onAnimationEnd={() => setHurt(false)}
        role="img"
        aria-label={infinite ? 'Vidas ilimitadas' : `${lives} de ${maxLives} vidas`}
      >
        <svg width="80" height="80" viewBox="0 0 24 24">
          <defs>
            <linearGradient id="heartGradient" x1="0" y1="1" x2="0" y2="0">
              <stop offset={`${filled}%`} stopColor="var(--primary)" />
              <stop offset={`${filled}%`} stopColor="rgba(128,128,128,0.25)" />
            </linearGradient>
          </defs>
          <path
            d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"
            fill="url(#heartGradient)"
            stroke="var(--primary)"
            strokeWidth="0.5"
          />
        </svg>
        <div className="lives-number">{infinite ? <InfinityIcon size={32} /> : lives}</div>
      </div>

      {!infinite && (
        <div style={{ display: 'flex', gap: '1rem' }}>
          <button type="button" className="btn btn-outline btn-round" onClick={() => update(r => changeLives(r, -1))} disabled={lives === 0} aria-label="Quitar una vida" title="Quitar una vida">
            <HeartCrack size={20} />
          </button>
          <button type="button" className="btn btn-outline btn-round" onClick={() => update(r => changeLives(r, 1))} disabled={lives >= maxLives} aria-label="Recuperar una vida" title="Recuperar una vida">
            <Heart size={20} />
          </button>
        </div>
      )}
      {lives === 0 && !infinite && <p className="lives-over">Sin vidas: fin de la partida</p>}
    </div>
  );
}
