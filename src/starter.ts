// THE DARK CHAPEL (docs/notes/dark-chapel.md; the owner's pick of three designs): the first heroes of a brand-new save, and of one after Start
// over. Nine dark stained-glass windows on one screen, in three rows by where their heroes stand; a tap lights a window, one in each row, and
// the three lit become the unlocked heroes and the party (`pickStarter`). It is the standard ornate menu, the sheet kind, worn as the
// chapel's wall: its head, body and foot are the menu's, its card is the stone. The glass is `chapelGlass.ts`, the rules `chapelRules.ts`.

import { UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { pickStarter, saveMeta, type Meta } from './sim/meta';
import { CHAPEL_ROWS, lightWindow, offerLit } from './sim/starter';
import { roleAndClass } from './classWordsRules';
import { hideQuip } from './quipView';
import { menuFoot, ornateMenu } from './ornateMenu';
import { ARCH, ARCH_OFF } from './heroWindowRules';
import { ROW_HEAD, WIN_WORDS, callWords, chapelLay, chapelWords, lightStep, type ChapelLay } from './chapelRules';
import { drawWindows, endBench, showWindow, type ChapelWindow } from './chapelGlass';
import { mapTick, play } from './render/sound';

const CSS = `
#starter.omVeil { animation: none; align-items: stretch; padding: 0; background: #14161e url(ui/hero-windows/wall.webp) 0 0 / 252px; }
#starter.omVeil::before { content: ''; position: absolute; inset: 0; background: linear-gradient(rgb(6 8 14 / .72), rgb(6 8 14 / .5) 30%, rgb(6 8 14 / .5) 75%, rgb(6 8 14 / .85)); transition: opacity .9s; }
/* (the chapel's wall comes up a little with each window lit) */
#starter[data-lit='1']::before { opacity: .86; }
#starter[data-lit='2']::before { opacity: .72; }
#starter[data-lit='3']::before { opacity: .56; }
#starter .om { position: relative; height: 100%; max-height: none; box-sizing: border-box; padding: calc(env(safe-area-inset-top) + 10px) 0 env(safe-area-inset-bottom); background: none; border: 0; box-shadow: none; outline: 0; }
#starter .om::before, #starter .om::after, #starter .omHead::before, #starter .omHead::after, #starter .omFoot::before, #starter .omCrest, #starter .omRule { display: none; }
#starter .omHead { flex: none; padding: 0 12px; text-align: center; text-shadow: 0 2px 4px #000, 0 0 8px #000; }
#starter .omTitle { margin: 0; font-size: 26px; line-height: 1.15; }
#starter .stSays { margin: 2px 0 4px; min-height: 37px; font: 400 14.5px/18px var(--body); color: #e6dcc4; }
#starter .stSays b { display: block; font-weight: 700; color: #ffe29a; }
#starter .omBody { position: relative; flex: 1 1 0; min-height: 0; margin: 0; padding: 0; overflow: hidden; }
#starter .omFoot { flex: none; padding: 6px 14px 12px; background: none; border: 0; }
#starter .omFoot .stGo { flex: 1; }
#starter .stRow { position: absolute; left: 0; right: 0; margin: 0; text-align: center; font: 700 14px/18px var(--body); color: #e8c987; text-shadow: 0 1px 2px #000, 0 0 5px #000; pointer-events: none; }
#starter .stWin { position: absolute; margin: 0; padding: 0; border: 0; background: none; box-shadow: none; min-width: 0; min-height: 0; color: inherit; overflow: hidden; touch-action: manipulation; -webkit-tap-highlight-color: transparent; }
#starter .stWin:focus-visible { outline: 2px solid #ffe9b0; outline-offset: -3px; }
#starter .stWin canvas { position: absolute; image-rendering: auto; pointer-events: none; }
#starter .stWords { position: absolute; left: 0; right: 0; display: flex; flex-direction: column; align-items: center; pointer-events: none; text-shadow: 0 1px 2px #000, 0 0 3px #000, 0 0 5px #000; }
#starter .stWords b { font: 700 15px/17px var(--body); color: #d5dae8; white-space: nowrap; transition: color .4s; }
#starter .stWords small { font: 400 13px/15px var(--body); color: #b9c0d2; white-space: nowrap; transition: color .4s; }
#starter .stWin.on .stWords b { color: #fff4d6; }
#starter .stWin.on .stWords small { color: #ffe29a; }
@media (prefers-reduced-motion: reduce) { #starter.omVeil::before, #starter .stWords b, #starter .stWords small { transition: none; } }
`;

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** One window on the page: its button and canvas, its two pictures once drawn, and how alight it is (0 dark, 1 lit). */
interface Pane {
  kind: string;
  button: HTMLButtonElement;
  words: HTMLElement;
  g: CanvasRenderingContext2D;
  win: ChapelWindow | null;
  k: number;
  shown: number;
}

/** Show the chapel and wait for it: resolves once three windows are lit and called (the meta is changed and saved by then). */
export function chooseStarter(meta: Meta): Promise<void> {
  if (!document.getElementById('starterStyle')) {
    const st = el('style');
    st.id = 'starterStyle';
    st.textContent = CSS;
    document.head.append(st);
  }
  const menu = ornateMenu({ id: 'starter', kind: 'sheet', title: 'Light three windows', label: 'Choose your first heroes' });
  // (the pick has no way out but three heroes: Escape, which closes any other standard menu, is kept from this one)
  const holdEscape = (e: KeyboardEvent) => {
    if (e.key === 'Escape') e.stopPropagation();
  };
  window.addEventListener('keydown', holdEscape, true);

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let lit: (string | null)[] = CHAPEL_ROWS.map(() => null);
  let open = true;
  let raf = 0;
  let then = 0;
  let lay: ChapelLay | null = null;
  let res = 1;
  let drawing = 0;

  const says = el('p', 'stSays');
  says.setAttribute('aria-live', 'polite');
  menu.root.querySelector('.omHead')!.append(says);
  const { primary: go } = menuFoot(menu, { primary: { label: callWords(lit), disabled: true, onClick: () => undefined } });
  go!.classList.add('stGo');

  const say = (last: string | null) => {
    const [first, second] = chapelWords(lit, last);
    says.replaceChildren(el('b', '', first), document.createTextNode(second));
    const n = lit.filter(Boolean).length;
    menu.root.dataset.lit = String(n);
    go!.disabled = n < CHAPEL_ROWS.length;
    go!.textContent = callWords(lit);
    for (const p of panes) {
      const on = lit.includes(p.kind);
      p.button.classList.toggle('on', on);
      p.button.setAttribute('aria-pressed', String(on));
    }
  };

  /** The windows moving toward what they should be, a frame at a time, and nothing once they are there. */
  const step = (now: number) => {
    raf = 0;
    if (!open || !lay) return;
    const ms = Math.min(50, then ? now - then : 16);
    then = now;
    let more = false;
    for (const p of panes) {
      const on = lit.includes(p.kind);
      if (!p.win) continue;
      p.k = lightStep(p.k, on, ms, reduced);
      if (p.k !== p.shown) showWindow(p.g, p.win, p.k, on && !reduced, lay.s * res, lay.kx);
      p.shown = p.k;
      more ||= p.k !== (on ? 1 : 0);
    }
    if (more) raf = requestAnimationFrame(step);
    else then = 0;
  };
  const kick = () => {
    if (!raf) raf = requestAnimationFrame(step);
  };

  const heads = CHAPEL_ROWS.map((row) => {
    const h = el('h3', 'stRow', row.name);
    menu.body.append(h);
    return h;
  });
  const panes: Pane[] = CHAPEL_ROWS.flatMap((row) =>
    row.heroes.map((kind) => {
      const button = el('button', 'stWin');
      button.type = 'button';
      button.dataset.kind = kind;
      button.setAttribute('aria-label', `${heroName(kind)}, ${UNITS[kind].name}. ${row.name}. ${roleAndClass(kind)}: ${UNITS[kind].role}`);
      const words = el('span', 'stWords');
      words.append(el('b', '', heroName(kind)), el('small', '', UNITS[kind].name));
      const canvas = el('canvas');
      button.append(canvas, words);
      button.addEventListener('click', () => {
        lit = lightWindow(lit, kind);
        const on = lit.includes(kind);
        if (on) play('holyChime');
        else mapTick();
        say(on ? kind : null);
        kick();
      });
      menu.body.append(button);
      return { kind, button, words, g: canvas.getContext('2d')!, win: null, k: 0, shown: -1 };
    }),
  );

  /** Lay the page for its size, and draw its windows for that size. */
  const layPage = () => {
    const [vw, h] = [menu.body.clientWidth, menu.body.clientHeight];
    if (!open || !vw || !h) return;
    const L = (lay = chapelLay(vw, h));
    res = Math.min(2, devicePixelRatio || 1);
    heads.forEach((e, i) => (e.style.top = `${i * L.row}px`));
    panes.forEach((p, i) => {
      const across = CHAPEL_ROWS[0].heroes.length;
      p.button.style.cssText = `left:${(i % across) * L.cell}px;top:${Math.floor(i / across) * L.row + ROW_HEAD}px;width:${L.cell}px;height:${L.sill - ROW_HEAD + WIN_WORDS}px`;
      p.words.style.top = `${L.sill - ROW_HEAD + 2}px`;
      const c = p.g.canvas;
      [c.width, c.height] = [Math.round(ARCH.w * L.s * L.kx * res), Math.round(ARCH.h * L.s * res)];
      c.style.cssText = `left:${(L.cell - L.w) / 2}px;top:${-ARCH_OFF * L.s}px;width:${L.w}px;height:${ARCH.h * L.s}px`;
      p.win = null;
      p.shown = -1;
    });
    const mine = ++drawing;
    void drawWindows(panes.map((p) => p.kind), L.s * res, L.kx, () => open && mine === drawing, (kind, win) => {
      panes.find((p) => p.kind === kind)!.win = win;
      kick();
    });
  };
  say(null);
  layPage();
  let was = `${menu.body.clientWidth} ${menu.body.clientHeight}`;
  const resized = () => {
    const now = `${menu.body.clientWidth} ${menu.body.clientHeight}`;
    if (now !== was) (was = now), layPage();
  };
  window.addEventListener('resize', resized);

  return new Promise((done) => {
    go!.addEventListener('click', () => {
      if (!pickStarter(meta, offerLit(meta.starter, lit))) return;
      saveMeta(meta);
      open = false;
      cancelAnimationFrame(raf);
      endBench();
      window.removeEventListener('keydown', holdEscape, true);
      window.removeEventListener('resize', resized);
      hideQuip();
      menu.close();
      done();
    });
  });
}
