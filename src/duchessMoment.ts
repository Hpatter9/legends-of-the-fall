// DUCHESS-EIDOLON: the six bows (docs/design/duchess-script.md, 1): after a great one's binding, once, the goat walks in, stops and is looked at. A dark room, the Eidolon's painting,
// the small goat before it, and one line; nothing explains it. A tap passes it. Reduced motion: the picture fades in and out, held still. After the last of
// the six, the light in the stable. It changes nothing in the save.

import { figureUrl } from './eidolonCall';
import { openScreen } from './screens';
import { play } from './render/sound';
import { drawCel, duchessSheet } from './duchessArt';
import { DUCHESS_CEL } from './duchessArtData';
import { hideQuip } from './quipView';
import { BOWS, STABLE_LIGHT } from './sim/duchessChain';

const el = (tag: string, cls: string, text = ''): HTMLElement => {
  const e = document.createElement(tag);
  e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** How long each line stays if nobody taps (ms), and how long before a tap is taken. */
export const BOW_MS = 9000;
const TAP_MS = 900;

/** Play an Eidolon's bow; resolves as it is over. Nothing for one that has none. */
export async function showBow(id: string): Promise<void> {
  const words = BOWS[id];
  if (!words) return;
  await moment(id, words);
  if (id === 'vaelkhar') await moment(null, STABLE_LIGHT);
}

function moment(id: string | null, words: string): Promise<void> {
  return new Promise((done) => {
    const root = el('div', `dbMoment${id ? '' : ' stable'}`);
    root.setAttribute('role', 'status');
    if (id) {
      const fig = el('img', 'dbFig') as HTMLImageElement;
      fig.src = figureUrl(id);
      fig.alt = '';
      const goat = el('canvas', 'dbGoat') as HTMLCanvasElement;
      goat.width = goat.height = DUCHESS_CEL;
      walkIn(goat);
      root.append(fig, goat);
    } else root.append(el('i', 'dbLight'));
    root.append(el('p', 'dbWords', words));
    // (a bubble from the camp under it goes: this is hers alone)
    hideQuip();
    const leave = openScreen('bow', () => undefined, { kind: 'moment' });
    document.body.append(root);
    if (id) play('steps');
    const t0 = performance.now();
    let over = false;
    const end = (): void => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      root.classList.add('out');
      setTimeout(() => root.remove(), 500);
      leave();
      done();
    };
    const timer = window.setTimeout(end, BOW_MS);
    root.addEventListener('click', () => performance.now() - t0 > TAP_MS && end());
  });
}

/** She walks in from the side for as long as her coming takes (`dbCome` in the stylesheet), and stands and breathes; still, for reduced motion. */
const COME_MS = 2200;
function walkIn(c: HTMLCanvasElement): void {
  const g = c.getContext('2d')!;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const t0 = performance.now();
  let was = '';
  const frame = (): void => {
    const t = performance.now() - t0;
    const cel = still ? { row: 1, col: 0 } : t < COME_MS ? { row: 0, col: Math.floor(t / 150) % 6 } : { row: 1, col: Math.floor(t / 330) % 6 };
    const key = duchessSheet() ? `${cel.row}${cel.col}` : '';
    if (key && key !== was) {
      was = key;
      g.clearRect(0, 0, c.width, c.height);
      drawCel(g, cel, c.width / 2, c.height, c.width, -1);
    }
    if (c.isConnected || t < 200) requestAnimationFrame(frame);
  };
  frame();
}

/* ------------------------------------------------------------------ the lines on the Old Road */

let line: HTMLElement | null = null;
let lineTimer = 0;
/** One short line over the board, a few seconds; the next takes its place. */
export function roadLine(words: string): void {
  line?.remove();
  clearTimeout(lineTimer);
  line = el('p', 'dbRoad', words);
  line.setAttribute('role', 'status');
  document.body.append(line);
  const l = line;
  lineTimer = window.setTimeout(() => l.remove(), 3600);
}
