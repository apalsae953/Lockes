import { useRef, useState } from 'react';
import { Edit2, Skull, Swords, Trash2, UserPlus } from 'lucide-react';
import { REGION_BOSSES } from '../../constants/gameData';
import { deleteBoss, saveBoss, toggleBoss } from '../../services/runs';
import { useUi } from '../../hooks/useUi';
import BossModal from './BossModal';

const POKE_BALL = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/poke-ball.png';

function bossImage(boss, defeated) {
  if (boss.customImgUrl) return boss.customImgUrl;
  const img = (defeated && boss.defeatedImg) || boss.img;
  if (img.startsWith('/') || img.startsWith('http')) return img;
  return img.includes('bosses/') ? `/${img}` : `https://play.pokemonshowdown.com/sprites/trainers/${img}.png`;
}

function BossPhoto({ src, contain }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const failed = failedSrc === src;
  return (
    <img
      src={failed ? POKE_BALL : src}
      alt=""
      draggable={false}
      loading="lazy"
      onError={failed ? undefined : () => setFailedSrc(src)}
      style={{ objectFit: contain || failed ? 'contain' : 'cover', padding: failed ? 10 : contain ? 5 : 0 }}
    />
  );
}

/** Con el ratón, arrastrar desplaza la tira; el clic que cierra el arrastre no cuenta. */
function useDragScroll() {
  const ref = useRef(null);
  const dragged = useRef(false);

  const onPointerDown = (event) => {
    if (event.pointerType !== 'mouse' || event.button !== 0) return;
    const strip = ref.current;
    const startX = event.clientX;
    const startLeft = strip.scrollLeft;
    const move = (e) => {
      const distance = e.clientX - startX;
      if (Math.abs(distance) > 5) dragged.current = true;
      if (dragged.current) strip.scrollLeft = startLeft - distance * 2;
    };
    const end = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', end);
      setTimeout(() => { dragged.current = false; });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', end);
  };
  const onClickCapture = (event) => {
    if (dragged.current) event.stopPropagation();
  };

  return { ref, onPointerDown, onClickCapture };
}

export default function BossStrip({ run, update }) {
  const { toast, confirm } = useUi();
  const scroller = useDragScroll();
  const [editing, setEditing] = useState(null); // null, 'new' o el índice del jefe

  const custom = run.gameId === 'custom';
  const bosses = custom ? run.customBosses : (REGION_BOSSES[run.gameId] ?? []);
  if (!custom && bosses.length === 0) return null;

  const isDefeated = (boss) => run.defeatedBosses.includes(boss.name);
  const next = bosses.find(boss => !isDefeated(boss) && boss.level > 0);

  const remove = async (index) => {
    const { name } = bosses[index];
    if (await confirm({ title: 'Eliminar jefe', message: `Se quitará a ${name} de la partida.` })) {
      update(r => deleteBoss(r, index));
    }
  };

  const save = (boss) => {
    const index = editing === 'new' ? null : editing;
    update(r => saveBoss(r, index, boss));
    setEditing(null);
    toast(index === null ? 'Jefe añadido' : 'Jefe actualizado');
  };

  return (
    <section style={{ marginBottom: '3rem' }}>
      <div className="bosses-section-header">
        <h2><Swords /> Gimnasios y Alto Mando (Niveles Máximos)</h2>
        {next && (
          <span className="level-cap">Nivel máximo ahora: <strong>{next.level}</strong> ({next.name})</span>
        )}
        {custom && (
          <button type="button" className="btn btn-outline" onClick={() => setEditing('new')}>
            <UserPlus size={18} /> Añadir Jefe
          </button>
        )}
      </div>

      <div className="boss-strip" {...scroller}>
        {bosses.length === 0 && (
          <p className="boss-strip-empty">No tienes jefes registrados en esta partida. Usa el botón superior para crearlos.</p>
        )}
        {bosses.map((boss, index) => {
          const defeated = isDefeated(boss);
          return (
            <div key={`${index}-${boss.name}`} className={`card glass boss-card ${defeated ? 'defeated' : ''}`}>
              <button
                type="button"
                className="boss-toggle"
                aria-pressed={defeated}
                title={defeated ? 'Marcar como pendiente' : 'Marcar como derrotado'}
                onClick={() => update(r => toggleBoss(r, boss.name))}
              >
                {defeated && <Skull className="boss-skull" size={50} />}
                <span className="boss-photo">
                  <BossPhoto src={bossImage(boss, defeated)} contain={run.gameId === 'pokemonz' || Boolean(boss.customImgUrl)} />
                </span>
                <span className="boss-title">{boss.title}</span>
                <span className="boss-name">{defeated && boss.defeatedName ? boss.defeatedName : boss.name}</span>
                {boss.level > 0 && <span className="type-badge boss-level">Nvl: {boss.level}</span>}
              </button>
              {custom && (
                <>
                  <button type="button" className="boss-action" style={{ left: 10 }} onClick={() => setEditing(index)} aria-label={`Editar a ${boss.name}`} title="Editar jefe">
                    <Edit2 size={16} />
                  </button>
                  <button type="button" className="boss-action boss-delete" style={{ right: 10 }} onClick={() => remove(index)} aria-label={`Eliminar a ${boss.name}`} title="Eliminar jefe">
                    <Trash2 size={16} />
                  </button>
                </>
              )}
            </div>
          );
        })}
      </div>

      {editing !== null && (
        <BossModal
          boss={editing === 'new' ? null : bosses[editing]}
          usedNames={bosses.filter((_, i) => i !== editing).map(b => b.name)}
          onSave={save}
          onClose={() => setEditing(null)}
        />
      )}
    </section>
  );
}
