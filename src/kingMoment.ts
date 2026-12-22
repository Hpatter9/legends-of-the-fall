// KING-FIRST 8, the king's presence: the king's moments drawn (the words are `kingMomentRules.ts`). A plate on the King First art's king's
// plate (`kingFrames.ts`): the ruler's head in its arched window, the new level or the spell's emblem in its round badge, the title and its
// line over its trough; gold rays turn behind it. It rises in near the top of the screen, stays `MOMENT_MS` and fades; a tap clears it.
// Moments that come together wait their turn. With reduced motion it only fades in and out. Not a menu: a notice, spoken politely.

import { useKingFrames } from './kingFrames';
import { MOMENT_MS, type Moment } from './kingMomentRules';
import { RULER_HEADS } from './rulerHeads';
import type { RulerId } from './rulerRules';
import { spellIconHtml } from './spellIcons';
import type { SpellId } from './sim/spells';
import { playAll } from './render/sound';

const CSS = `
#kingMoment { position: fixed; left: 50%; top: calc(env(safe-area-inset-top) + 34%); z-index: 60; width: min(92vw, 380px); aspect-ratio: 768 / 224;
  transform: translateX(-50%); pointer-events: auto; cursor: pointer; transition: top 0.25s ease; animation: kmIn 0.5s cubic-bezier(.2,1.4,.4,1) both; }
#kingMoment.kmOut { animation: kmOut 0.45s ease-in both; }
#kingMoment .kmRays { position: absolute; inset: -40% -8%; z-index: -1; border-radius: 50%; pointer-events: none;
  background: repeating-conic-gradient(from 0deg, #ffd98a55 0deg 8deg, transparent 8deg 22deg);
  mask: radial-gradient(closest-side, #000 30%, transparent 100%); -webkit-mask: radial-gradient(closest-side, #000 30%, transparent 100%);
  animation: kmSpin 9s linear infinite; }
#kingMoment .kmPlate { position: absolute; inset: 0; background: var(--kg-plate) center / 100% 100% no-repeat; filter: drop-shadow(0 6px 14px #000c); }
#kingMoment .kmHead { position: absolute; left: 6%; top: 18%; width: 16%; height: 62%; border-radius: 40% 40% 8% 8%; overflow: hidden;
  background: radial-gradient(#3a2b14, #120d07); }
#kingMoment .kmHead img { width: 100%; height: 100%; object-fit: cover; object-position: 50% 40%; }
#kingMoment .kmBadge { position: absolute; left: 30.4%; top: 40%; width: 10.6%; height: 28%; display: grid; place-items: center;
  color: #ffe7b0; font: 900 clamp(14px, 4.6vw, 19px)/1 var(--title, serif); text-shadow: 0 0 8px #ffd98a; }
#kingMoment .kmBadge .spIcon { transform: scale(0.55); margin: -14px; }
#kingMoment .kmTitle { position: absolute; left: 43%; right: 6.5%; top: 25%; color: #ffe7b0; font: 700 clamp(12px, 3.7vw, 16px)/1.1 var(--title, serif);
  white-space: nowrap; overflow: hidden; text-overflow: ellipsis; text-shadow: 0 1px 2px #000; }
#kingMoment .kmLine { position: absolute; left: 44.5%; right: 8%; top: 57%; height: 18%; display: flex; align-items: center; color: #f1e2be;
  font: 600 clamp(9px, 2.7vw, 11px)/1.05 var(--body); text-shadow: 0 1px 2px #000; }
@keyframes kmIn { from { opacity: 0; transform: translateX(-50%) translateY(-14px) scale(0.86); } }
@keyframes kmOut { to { opacity: 0; transform: translateX(-50%) translateY(-10px) scale(0.96); } }
@keyframes kmSpin { to { transform: rotate(1turn); } }
@media (prefers-reduced-motion: reduce) {
  #kingMoment, #kingMoment.kmOut { animation-name: kmFade; animation-timing-function: ease; }
  #kingMoment.kmOut { animation-direction: reverse; }
  #kingMoment .kmRays { animation: none; }
  @keyframes kmFade { from { opacity: 0; } }
}`;

let styled = false;
const queue: { m: Moment; ruler: RulerId }[] = [];
let up: HTMLElement | null = null;

/** Show a moment in this ruler's face (after any already up). */
export function showKingMoment(m: Moment | null, ruler: RulerId): void {
  if (!m || typeof document === 'undefined') return;
  queue.push({ m, ruler });
  if (!up) next();
}

/** The moment up now, if any (for the tools and tests of the page). */
export const kingMomentUp = (): HTMLElement | null => up;

function next(): void {
  const item = queue.shift();
  if (!item) return;
  if (!styled) {
    styled = true;
    const st = document.createElement('style');
    st.textContent = CSS;
    document.head.append(st);
  }
  useKingFrames();
  const { m, ruler } = item;
  // (FIX-SOUND: heard as a hero's level is; a level comes as a wave is won, so it waits for the win's own sound)
  playAll([{ cue: 'levelUp', delay: m.kind === 'level' ? 900 : 0 }]);
  const box = document.createElement('div');
  box.id = 'kingMoment';
  box.className = m.kind === 'level' ? 'kmLevel' : 'kmLearn';
  box.setAttribute('role', 'status');
  box.setAttribute('aria-live', 'polite');
  box.setAttribute('aria-label', `${m.title}. ${m.line}`);
  const head = document.createElement('div');
  head.className = 'kmHead';
  const img = document.createElement('img');
  img.alt = '';
  img.src = RULER_HEADS[ruler] ?? RULER_HEADS.iron_stag;
  head.append(img);
  const badge = document.createElement('div');
  badge.className = 'kmBadge';
  if (m.spell) badge.innerHTML = spellIconHtml(m.spell as SpellId);
  else badge.textContent = m.title.replace(/\D+/g, '');
  const title = document.createElement('b');
  title.className = 'kmTitle';
  title.textContent = m.title;
  const line = document.createElement('span');
  line.className = 'kmLine';
  line.textContent = m.line;
  const rays = document.createElement('i');
  rays.className = 'kmRays';
  const plate = document.createElement('i');
  plate.className = 'kmPlate';
  box.append(rays, plate, head, badge, title, line);
  document.body.append(box);
  up = box;
  // (FIX-UI: over a wave's result card the plate lay on the pay line and the stars: where there is room above the card's banner it
  // stands there, clear of both; a tall card that leaves no room keeps the plate where it was)
  const clear = (): void => {
    const banner = document.querySelector<HTMLElement>('#resultCard .om, #result:not([hidden]) #banner');
    if (!banner || !box.isConnected) return;
    const room = banner.getBoundingClientRect().top;
    const h = box.offsetHeight;
    if (h > 0 && room >= h + 10) box.style.top = `${Math.round(room - h - 4)}px`;
  };
  // (the card may come up a moment after the plate, and settle as its rows come in: looked at again a few times)
  clear();
  for (const ms of [250, 600, 1100, 1800]) setTimeout(clear, ms);
  let gone = false;
  const close = (): void => {
    if (gone) return;
    gone = true;
    box.classList.add('kmOut');
    setTimeout(() => {
      box.remove();
      up = null;
      next();
    }, 450);
  };
  box.addEventListener('click', close);
  setTimeout(close, MOMENT_MS);
}
