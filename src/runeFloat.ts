// RUNE-FLOAT (docs/notes/rune-float.md): the run's runes float over the bench bar on the deploy screen, in place of the rune bench. Each
// rune is a turning cluster of glowing stones (one a level: `runeFloatRules.ts`) in its kind's ghost-flame colour, drawn from the Blender
// atlas (`render/runeArt.ts`). A new rune flies in from the wave's card. Drag one onto another of its level to merge (it snaps to the match
// with a preview, as a hero does), onto a hero on the field to set it; let go anywhere else and it floats back. A worn rune circles its
// hero (`render/runeOrbit.ts`); the page hands a press on one of its stones here (`pressWorn`), so it can be dragged back over the bar to
// come off, onto another hero, or onto a rune to merge. A finger resting on a rune opens its card; a tap on a worn stone opens the hero's
// stats. ONE-RUNE (docs/notes/one-rune.md): a tap on a rune over the bar chooses it (what it gives is told, each hero marked with the rune it
// would give up), and a tap on a hero gives it. The rules of runes are `sim/runes.ts`; this only draws them and passes the moves on.

import { BAG_MAX, bagNear, BREAK_GOLD, dropRune, mergeAll, runeName, runeTargets, runeText, slotsOf, whereRune, RUNE_FLOURISH, RUNE_NAMES, type Rune, type RuneState } from './sim/runes';
import { heroName } from './sim/heroNames';
import {
  ARRIVE_MS, BAND_H, arrivals, arrivePoint, bandSlots, dropHangAt, clusterStones, clusterTurn, dropOf, runeMergePreview, socketKinds, spinFrame, RUNE_FLAME,
  type DropAt,
} from './runeFloatRules';
import { chosenWords, gaveWords, giveMark, heroTapped, layMarks, socketBlock, tapOf } from './runeFloatRules';
import { winH, winW } from './viewport';
import { HOLD_LIFT, SNAP_PAD, snapTarget, type DropBody } from './mergeDropRules';
import { RUNE_ATLAS, RUNE_COLS, RUNE_ROWS, runeRow } from './render/runeArt';
import { BREAK_AT_MS, breakFade, clearSpot, easeTo, flareOf, bobOf, dripsOf, flameFrame, flickerOf, FLAME_FRAMES, HOVER_SPIN_FRAMES, HOVER_SPIN_MS, DRIP_FALL } from './runeFloatRules';
import stonesUrl from './art/fx/rune/stones.webp';
import flamesUrl from './art/fx/rune/flames.webp';
import { menuChoice, menuFoot, menuNote, menuSection, menuWell, ornateMenu } from './ornateMenu';
import { runeStone } from './runeTray';
import { twinNote } from './oneEachNote';
import { play } from './render/sound';

export interface RuneFloatHooks {
  /** The run's runes (undefined in a run without them). */
  runes(): RuneState | undefined;
  /** Whether the runes can change now (the deploy screen, placing by hand). */
  canEdit(): boolean;
  /** The hero kinds on the field: those a rune can be set on. */
  kinds(): string[];
  /** The hero kind standing under a point on the screen, if any. */
  heroAt(x: number, y: number): string | undefined;
  /** Light the heroes that can take the held rune, and the one under the finger (lit red when it cannot); null puts the lights out. */
  light(kinds: readonly string[] | null, hot?: { kind: string; ok: boolean }): void;
  /** After runes move: the hero kinds whose runes changed (the page fits them out again and saves the run). */
  changed(kinds: readonly string[]): void;
  /** Where a new rune flies in from (the wave's card, or the top of the screen), in client px. */
  arriveFrom(): { x: number; y: number } | null;
  /** Hide a worn rune's stones on the board while it is held (null shows them all again). */
  holding(id: number | null): void;
  /** DEPLOY-INSPECT: a tap on a stone circling a hero, handed to the page to open that hero's stats (which list its runes); false leaves it
   *  to the sockets card. */
  tapWorn?(kind: string): boolean;
  /** ONE-RUNE: where a hero on the field stands on the screen now (client px: its middle, the top of its head, its feet), or null. */
  over?(kind: string): { x: number; top: number; foot: number } | null;
  /** ONE-RUNE: a rune has been chosen by a tap: the page lets go of any hero it had chosen. */
  chose?(): void;
  /** DROP-VIEW: what covers the board just now (the top bar, the wave's card, the panel), client px: a hanging drop keeps clear of them. */
  covers?(): { l: number; t: number; r: number; b: number }[];
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
/** A rest this long (ms) on a rune opens its card. */
const HOLD_MS = 450;
/** A dropped rune never hangs longer than this (ms) waiting to be called up: a belt for a run that ends under it. */
const DROP_WAIT_MS = 120000;
/** RUNE-MERGE-FLARE: the canvas over the row reaches this far over it (px), for a flare's ring. */
const FX_PAD = 44;
/** A flaring rune, for the canvas: its middle in the band (px), its colour and the flare's moment (`flareOf`). */
interface Flare {
  x: number;
  y: number;
  colour: string;
  fx: NonNullable<ReturnType<typeof flareOf>>;
}
/** The band's stones are drawn at most this often (ms): a turn of the clusters, the spin's next frame, the float and the flames' flicker
 *  (RUNE-FLOAT 2: 20 a second, the row's motion being slow and calm). */
const DRAW_MS = 50;
/** WAVE-START: how often a hanging drop looks again at what covers the board (ms). */
const COVERS_MS = 150;
const motionQuery = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
/** Reduced motion asked for (the query asked once and kept: the row is drawn 30 times a second). */
const reduced = (): boolean => !!motionQuery?.matches;

/** One rune's cluster on the page: its element, the stones in it, and its kind and level. */
interface Cluster {
  id: number;
  el: HTMLElement;
  stones: HTMLElement[];
  kind: Rune['kind'];
  lv: number;
  size: number;
  /** RUNE-FLOAT 2: its flames, flickering round it in its colour (`flames.webp`). */
  flame: HTMLElement;
  /** Its middle in the band (px), as it was laid: the drips fall from there (kept, so a frame reads nothing back from the page). */
  cx: number;
  cy: number;
  /** RUNE-MERGE-FLARE: when it was made by a merge (the page's clock): it flares, then settles. */
  flare?: number;
  /** An arrival in flight: from where (client px) and when it set off. */
  arrive?: { x: number; y: number; at: number };
  /** WAVE-START: the drop it rises from, still hanging until its flight is first drawn, the frame after the row is laid. */
  hung?: HTMLElement;
}

/** RUNE-FLOAT 2: a style written only when it changes (the row is drawn 30 times a second, and most of a frame's values are the last's). */
const put = (e: HTMLElement, k: string, v: string): void => {
  const c = ((e as HTMLElement & { _rf?: Record<string, string> })._rf ??= {});
  if (c[k] === v) return;
  c[k] = v;
  e.style.setProperty(k, v);
};

/** A sheet of turning stones: the atlas (each stone in its ghost flames, a quick turn) for a held rune, a drop's show and the board's orbits;
 *  RUNE-FLOAT 2's own for the row over the board (the stone alone, turning slowly, its flames laid round it by the row). */
interface StoneSheet {
  url: string;
  cols: number;
  frames: number;
  msPer: number;
}
const ATLAS_SHEET: StoneSheet = { url: RUNE_ATLAS, cols: RUNE_COLS, frames: RUNE_COLS, msPer: 110 };
const HOVER_SHEET: StoneSheet = { url: stonesUrl, cols: HOVER_SPIN_FRAMES, frames: HOVER_SPIN_FRAMES, msPer: HOVER_SPIN_MS };

/** Lay a cluster's stones for the time `ms`: each a cell of its kind's strip at its spin frame, placed on the cluster's ring (raised `dy` px,
 *  the row's float). */
function drawStones(stones: readonly HTMLElement[], kind: Rune['kind'], lv: number, size: number, ms: number, still: boolean, seed: number, sheet: StoneSheet = ATLAS_SHEET, dy = 0): void {
  const list = clusterStones(lv, clusterTurn(ms + seed * 977, still));
  list.forEach((s, i) => {
    const e = stones[i];
    if (!e) return;
    const px = size * s.s;
    // (each stone's frames change at its own moments, so a cluster's never all change on one frame of the page)
    const frame = spinFrame(ms + ((seed * 53 + i * 37) % sheet.msPer), s.phase * Math.round(sheet.frames / 16) + seed, still, sheet.frames, sheet.msPer);
    const w = `${px.toFixed(1)}px`;
    put(e, 'width', w);
    put(e, 'height', w);
    put(e, 'background-size', `${(px * sheet.cols).toFixed(1)}px ${(px * RUNE_ROWS).toFixed(1)}px`);
    put(e, 'background-position', `${(-frame * px).toFixed(1)}px ${(-runeRow(kind) * px).toFixed(1)}px`);
    put(e, 'transform', `translate(${(s.x * size - px / 2).toFixed(1)}px, ${(s.y * size - px / 2 + dy).toFixed(1)}px)`);
    put(e, 'opacity', s.a.toFixed(2));
    put(e, 'z-index', String(i));
  });
}

export class RuneFloat {
  private clusters = new Map<number, Cluster>();
  private count: HTMLElement | null = null;
  private seen: Set<number> | null = null;
  private key = '';
  private press: { id: number; x: number; y: number; pid: number; moved: boolean; held: boolean; worn: boolean; timer: ReturnType<typeof setTimeout> } | null = null;
  private ghost: { el: HTMLElement; stones: HTMLElement[]; rune: Rune; snap: number | null; tip: HTMLElement } | null = null;
  private raf = 0;
  private lastDraw = 0;
  private fresh = new Set<number>();

  constructor(
    readonly band: HTMLElement,
    private readonly hooks: RuneFloatHooks,
  ) {
    window.addEventListener('pointermove', (e) => this.move(e));
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', () => this.cancel());
    // (MARCH-STUTTER 2: the band's width is told by the browser once its layout is done, not asked for in the middle of the deploy's own
    // changes to the page, where the asking worked the whole page's layout out afresh; a width that changes lays the row again)
    if (typeof ResizeObserver === 'function')
      new ResizeObserver((es) => {
        const w = Math.round(es[0]?.contentRect.width ?? 0);
        if (w <= 0 || w === this.bandW) return;
        const had = this.bandW;
        this.bandW = w;
        if (had) this.sync();
      }).observe(band);
  }

  /** The band's width (px), as the browser last told it (`ResizeObserver`); asked of the page only before it has ever been told. */
  private bandW = 0;
  private bandWidth(): number {
    if (!this.bandW) this.bandW = Math.round(this.band.clientWidth);
    return this.bandW;
  }

  /** RUNE-FLOAT, the drop's show: rune `r` pops out of a fallen foe's body at (`x`, `y`, client px) and hangs there glowing in its colour.
   *  RUNE-FLOAT 2: it stays put in the world, not on the screen: `anchor` says where the foe's tile is on the screen now (null once that
   *  board is gone: it then holds its last place), so it pans and zooms with the board; and it waits there until the next deploy calls it up
   *  to the row (`layOut`: its rise starts from where it hangs then). Looks only, on its own clock and never waited on (FREEZE-FIX): the
   *  wave's end goes on under it. Several drops at once stand side by side. */
  pop(r: Rune, x: number, y: number, i = 0, of = 1, anchor?: () => { x: number; y: number } | null, breaks = false): void {
    const still = reduced();
    this.pops.get(r.id)?.el.remove();
    const e = el('div', 'rfPop');
    e.style.setProperty('--flame', RUNE_FLAME[r.kind]);
    const box = el('div', 'rfGhostStones');
    const stones = Array.from({ length: r.lv }, () => el('i', 'rfStone'));
    for (const st of stones) st.style.backgroundImage = `url(${RUNE_ATLAS})`;
    box.append(...stones);
    e.append(box);
    // (RUNE-FLOOR: a rune a full bag could not take still falls from the foe, then breaks into its gold where it hangs)
    if (breaks) e.append(el('b', 'rfGold', `+${BREAK_GOLD}`));
    const side = (i - (of - 1) / 2) * 52;
    const p0 = { x: x + side, y };
    e.style.transform = `translate(${p0.x}px, ${p0.y}px)`;
    document.body.append(e);
    const held = { el: e, at: { ...p0 }, shown: { ...p0 } };
    this.pops.set(r.id, held);
    const t0 = performance.now();
    let last = t0;
    // (WAVE-START: what covers the board is measured a few times a second, not on every frame of the march; the glide is eased anyway)
    let covers = this.hooks.covers?.() ?? [];
    let coversAt = t0;
    const step = (t: number) => {
      if (!e.isConnected || this.pops.get(r.id) !== held) return;
      const ms = t - t0;
      // (where the foe's tile is now, the board panned or zoomed since)
      const a = anchor?.();
      if (a) held.at = { x: a.x + side, y: a.y };
      const p = dropHangAt(ms, still);
      // (DROP-VIEW: never under the top bar, the wave's card or the panel: where its tile would put it under one, it glides to the nearest clear
      // spot, and back as the cover goes)
      // (the drops of one fall kept clear as a group, their middle `side` to this one's left, so none lands on another)
      const wide = ((of - 1) / 2) * 52;
      if (t - coversAt > COVERS_MS) {
        covers = this.hooks.covers?.() ?? [];
        coversAt = t;
      }
      const want = clearSpot(held.at.x - side, held.at.y + p.dy, covers, winW(), winH(), wide);
      held.shown = { x: easeTo(held.shown.x, want.x + side, t - last, still || ms < 30), y: easeTo(held.shown.y, want.y - p.dy, t - last, still || ms < 30) };
      last = t;
      e.style.transform = `translate(${held.shown.x.toFixed(1)}px, ${(held.shown.y + p.dy).toFixed(1)}px) scale(${p.s.toFixed(3)})`;
      const gone = breaks ? breakFade(ms) : 1;
      e.style.opacity = (p.a * gone).toFixed(3);
      if (breaks) e.classList.toggle('broke', ms >= BREAK_AT_MS);
      if (gone <= 0) {
        if (this.pops.get(r.id) === held) this.pops.delete(r.id);
        return void e.remove();
      }
      drawStones(stones, r.kind, r.lv, 44, t, still, r.id);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
    // (a belt: never left hanging however the run goes)
    setTimeout(() => {
      if (this.pops.get(r.id) === held) this.pops.delete(r.id);
      e.remove();
    }, DROP_WAIT_MS);
    play('runeSet');
  }

  /** RUNE-FLOAT 2: the dropped runes hanging where they fell, waiting to be called up to the row: their element and where they hang now (the
   *  dy of the hang left out: where the rise starts). */
  private pops = new Map<number, { el: HTMLElement; at: { x: number; y: number }; shown: { x: number; y: number } }>();

  /** Whether a rune is held now (the page leaves the board's own drag alone). */
  get busy(): boolean {
    return !!this.press;
  }

  /** Draw the band again if the bag has changed (or always, with `force`); new runes fly in. */
  sync(force = false): void {
    const s = this.hooks.runes();
    const shown = !!s && this.hooks.canEdit();
    if (this.held !== null && (!shown || !s!.bag.some((r) => r.id === this.held))) this.letGo();
    if (!shown) this.say(null);
    this.band.hidden = !shown;
    document.body.classList.toggle('hasRunes', shown && !!s?.bag.length);
    if (!s) {
      this.seen = null;
      this.key = '';
      this.clear();
      return;
    }
    // (RUNE-FLOAT 2: hidden, in a fight or on the march, the row is not laid: a rune the wave dropped is new to it when the next deploy shows
    // it, and is called up then, from where it hangs)
    if (!shown) {
      this.key = '';
      return;
    }
    const key = `${JSON.stringify(s.bag)}|${shown}|${this.bandWidth()}`;
    if (!force && key === this.key) return this.loop();
    this.key = key;
    const come = new Set(arrivals(this.seen, s.bag));
    this.seen = new Set([...s.bag.map((r) => r.id), ...Object.values(s.worn).flat().map((r) => r.id)]);
    this.layOut(s, come);
    this.loop();
  }

  /** The runes in the band, laid from the left; a rune that arrived starts at the wave card. */
  private layOut(s: RuneState, come: ReadonlySet<number>): void {
    const width = this.bandWidth() || 200;
    const { x, y, size, rows } = bandSlots(s.bag.length, width);
    this.band.style.height = `${Math.max(1, rows) * BAND_H}px`;
    this.bandBox = { w: width, h: Math.max(1, rows) * BAND_H };
    // (FIX-RUNS: the bag's count over the row's head once it is at its last place, before a find has to be broken for want of room)
    const near = bagNear(s.bag.length);
    if (!near) this.count?.remove(), (this.count = null);
    else {
      if (!this.count) this.band.append((this.count = el('span', 'rfCount')));
      this.count.classList.toggle('full', near === 'full');
      this.count.textContent = near === 'full' ? `Runes ${s.bag.length}/${BAG_MAX} · full` : `Runes ${s.bag.length}/${BAG_MAX}`;
    }
    const keep = new Set(s.bag.map((r) => r.id));
    for (const [id, c] of this.clusters) if (!keep.has(id) || c.lv !== s.bag.find((r) => r.id === id)?.lv || c.kind !== s.bag.find((r) => r.id === id)?.kind) {
      c.hung?.remove();
      c.el.remove();
      this.clusters.delete(id);
    }
    const from = come.size ? this.hooks.arriveFrom() : null;
    const now = performance.now();
    s.bag.forEach((r, i) => {
      let c = this.clusters.get(r.id);
      if (!c) {
        const e = el('button', 'rfRune');
        e.type = 'button';
        e.dataset.id = String(r.id);
        e.dataset.kind = r.kind;
        e.dataset.lv = String(r.lv);
        e.style.setProperty('--flame', RUNE_FLAME[r.kind]);
        e.setAttribute('aria-label', `${runeName(r)}: ${runeText(r)}`);
        const stones = Array.from({ length: r.lv }, () => el('i', 'rfStone'));
        for (const st of stones) st.style.backgroundImage = `url(${stonesUrl})`;
        const flame = el('i', 'rfFlame');
        flame.style.backgroundImage = `url(${flamesUrl})`;
        e.append(el('i', 'rfHalo'), flame, ...stones);
        e.addEventListener('pointerdown', (ev) => this.down(ev, r.id, false));
        e.addEventListener('contextmenu', (ev) => ev.preventDefault());
        this.band.append(e);
        c = { id: r.id, el: e, stones, kind: r.kind, lv: r.lv, size, flame, cx: 0, cy: 0 };
        this.clusters.set(r.id, c);
        // (reduced motion: a new rune is simply there, no flight; before RUNE-FLOAT 2 its flight waited on a draw that never came)
        // (RUNE-FLOAT 2: a dropped rune hanging where it fell rises from there, where that tile is on the screen now)
        const hung = this.pops.get(r.id);
        if (hung) {
          this.pops.delete(r.id);
          // (DROP-VIEW: from where it shows, clear of the covers)
          if (!reduced()) {
            c.arrive = { x: hung.shown.x, y: hung.shown.y - 24, at: now };
            c.hung = hung.el;
          } else hung.el.remove();
        } else if (from && come.has(r.id) && !reduced()) c.arrive = { x: from.x, y: from.y, at: now + [...come].indexOf(r.id) * 180 };
      }
      c.size = size;
      c.el.style.width = c.el.style.height = `${size}px`;
      c.el.style.left = `${x[i] - size / 2}px`;
      c.el.style.top = `${y[i] - size / 2}px`;
      c.cx = x[i];
      c.cy = y[i];
      // (RUNE-MERGE-FLARE: a rune a merge made flares up, then settles back: `draw`)
      if (this.fresh.has(r.id)) c.flare = performance.now();
    });
    this.fresh.clear();
    // (RUNE-FLOAT-END: a drop still hanging whose rune the row did not take (worn already, merged away, sold) has nowhere to rise to: it goes)
    for (const [id, p] of [...this.pops]) if (!keep.has(id)) this.dismiss(id, p.el);
    if (from && come.size) play('runeSet');
    // (WAVE-START: a flight needs to know where the row lies on the page. The row is laid in the middle of the deploy's own changes, and
    //  asking there laid the whole page out afresh; so the flights begin on the next frame, once the browser has laid it out itself)
    if ([...this.clusters.values()].some((c) => c.arrive)) {
      this.waiting = true;
      requestAnimationFrame(() => {
        this.waiting = false;
        // (before anything of this frame is written to the page: the measuring costs nothing)
        const r = this.band.getBoundingClientRect();
        this.home = { x: r.left, y: r.top };
      });
    }
    this.draw(performance.now());
  }

  /** WAVE-START: the row was laid in this frame: its flights wait for the next. */
  private waiting = false;
  /** WAVE-START: where the band lies on the page (client px), measured once as its flights begin: only a flight's course is reckoned from it, and
   *  each comes to rest in the row itself, wherever that is by then. */
  private home = { x: 0, y: 0 };

  /** RUNE-FLOAT-END (docs/notes/rune-float-end.md): every drop still hanging goes, faded out (at once with `now`), and a rune held in the
   *  hand is let go: a run has ended, a fight begun, or a deploy laid its row without them. A drop's only way off the page was the next
   *  deploy calling it up to the row; with no next deploy it hung on, over whatever card came next. */
  dropAll(now = false): void {
    for (const [id, p] of this.pops) this.dismiss(id, p.el, now);
    if (this.ghost) this.putDown(false);
  }

  /** A hanging drop leaves: it fades out where it is, then is taken off the page. */
  private dismiss(id: number, e: HTMLElement, now = false): void {
    this.pops.delete(id);
    if (now || reduced()) return void e.remove();
    e.classList.add('gone');
    setTimeout(() => e.remove(), 320);
  }

  private clear(): void {
    for (const p of this.pops.values()) p.el.remove();
    this.pops.clear();
    for (const c of this.clusters.values()) c.hung?.remove(), c.el.remove();
    this.clusters.clear();
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** RUNE-FLOAT 2: drawn in the game's own frames while the game draws (`Game.frame` calls this), so the row never adds a frame the screen's
   *  cap does not allow (COOL-RUN: 30 on the saver) and never paints apart from the board; at most `DRAW_MS` apart. */
  private driven = -1e9;
  tick(t: number): void {
    this.driven = t;
    if ((this.band.hidden && !this.ghost) || t - this.lastDraw < DRAW_MS) return;
    this.draw(t);
  }

  /** FIX-SPEED (docs/notes/fix-speed.md): the home screen is over the board: the band cannot be seen, so its own clock rests (it used to
   *  turn and draw the stones sixty times a second under every menu) and starts again as the board comes back. */
  private covered = false;
  rest(covered: boolean): void {
    if (covered === this.covered) return;
    this.covered = covered;
    if (!covered) this.loop();
  }

  /** The band's own clock, only while the game's frames are not driving it: the stones turn while it shows (never in a fight); reduced
   *  motion draws them once, still. */
  private loop(): void {
    if (this.raf || this.band.hidden || this.covered) return;
    const step = (t: number) => {
      this.raf = 0;
      if ((this.band.hidden && !this.ghost) || this.covered) return;
      if (t - this.lastDraw >= DRAW_MS && t - this.driven > 250) this.draw(t);
      const busy = !reduced() || this.ghost || [...this.clusters.values()].some((c) => c.arrive);
      if (busy) this.raf = requestAnimationFrame(step);
    };
    this.raf = requestAnimationFrame(step);
  }

  private draw(t: number): void {
    this.lastDraw = t;
    const still = reduced();
    const drips: { x: number; y: number; len: number; a: number; colour: string }[] = [];
    const flares: Flare[] = [];
    for (const c of this.clusters.values()) {
      // (RUNE-FLOAT 2: each rune floats at its own pace, its stones turning slowly, its flames flickering round it, drops of flame falling)
      const dy = bobOf(t, c.id, still);
      // (RUNE-MERGE-FLARE: just merged, bigger and brighter for a moment, a ring and sparks round it, then eased back)
      const fx = c.flare !== undefined ? flareOf(t - c.flare, c.lv, still) : null;
      if (!fx) c.flare = undefined;
      else flares.push({ x: c.cx, y: c.cy + dy, colour: RUNE_FLAME[c.kind], fx });
      const grow = fx?.scale ?? 1;
      drawStones(c.stones, c.kind, c.lv, c.size * grow, t, still, c.id, HOVER_SHEET, dy);
      const fl = flickerOf(t, c.id, still);
      const fpx = c.size * 1.15 * grow;
      const f = flameFrame(t, c.id, still);
      put(c.flame, 'width', `${fpx.toFixed(1)}px`);
      put(c.flame, 'height', `${fpx.toFixed(1)}px`);
      put(c.flame, 'background-size', `${(fpx * FLAME_FRAMES).toFixed(1)}px ${(fpx * RUNE_ROWS).toFixed(1)}px`);
      put(c.flame, 'background-position', `${(-f * fpx).toFixed(1)}px ${(-runeRow(c.kind) * fpx).toFixed(1)}px`);
      put(c.flame, 'transform', `translate(${(-fpx / 2).toFixed(1)}px, ${(-fpx * 0.62 + dy).toFixed(1)}px) scale(${fl.scale.toFixed(2)})`);
      put(c.flame, 'opacity', Math.min(1, fl.alpha * (fx?.glow ?? 1)).toFixed(2));
      if (!c.arrive) for (const d of dripsOf(t, c.id, still)) drips.push({ x: c.cx + d.x, y: c.cy + dy + d.y, len: d.len, a: d.a, colour: RUNE_FLAME[c.kind] });
      if (c.arrive && this.waiting) c.el.style.opacity = '0';
      else if (c.arrive) {
        c.hung?.remove();
        c.hung = undefined;
        const p = (t - c.arrive.at) / (still ? 1 : ARRIVE_MS);
        const home = { x: this.home.x + c.cx, y: this.home.y + c.cy };
        if (p >= 1) {
          c.arrive = undefined;
          put(c.el, 'transform', '');
          // (its flight's opacity let go, so the sheet's own rules hold again: a held rune dims)
          c.el.style.opacity = '';
          c.el.classList.remove('flying');
          c.el.classList.add('landed');
          setTimeout(() => c.el.classList.remove('landed'), 700);
        } else {
          const q = arrivePoint(c.arrive, home, Math.max(0, p));
          const dx = q.x - home.x;
          const dy = q.y - home.y;
          c.el.classList.add('flying');
          put(c.el, 'transform', `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px) scale(${q.s.toFixed(3)})`);
          c.el.style.opacity = p < 0 ? '0' : '1';
        }
      }
    }
    this.drawDrips(drips, flares);
    if (this.held !== null) this.layMarks();
    const g = this.ghost;
    if (g) drawStones(g.stones, g.rune.kind, g.rune.lv, 46, t, still, g.rune.id);
  }

  /** RUNE-FLOAT 2: the drops of flame falling from the stones, on a canvas laid over the row and the board below it (not page elements):
   *  each a short glowing streak in its rune's colour, stretched as it falls and fading. Cleared only after it held some. */
  private dripCanvas: HTMLCanvasElement | null = null;
  /** The band's size as it was laid (a frame reads nothing back from the page). */
  private bandBox = { w: 200, h: BAND_H };
  private dripShown = false;
  private drawDrips(list: readonly { x: number; y: number; len: number; a: number; colour: string }[], flares: readonly Flare[] = []): void {
    if (!list.length && !flares.length && !this.dripShown) return;
    let cv = this.dripCanvas;
    if (!cv) {
      cv = this.dripCanvas = el('canvas', 'rfDrips');
      this.band.append(cv);
    }
    const w = this.bandBox.w;
    // (raised `FX_PAD` over the row, so a flare's ring is not cut at the row's top)
    const h = this.bandBox.h + DRIP_FALL + 20 + FX_PAD;
    const k = Math.min(2, devicePixelRatio || 1);
    if (cv.width !== Math.round(w * k) || cv.height !== Math.round(h * k)) {
      cv.width = Math.round(w * k);
      cv.height = Math.round(h * k);
      cv.style.width = `${w}px`;
      cv.style.height = `${h}px`;
      cv.style.top = `${-FX_PAD}px`;
    }
    const g = cv.getContext('2d');
    if (!g) return;
    g.setTransform(k, 0, 0, k, 0, FX_PAD * k);
    g.clearRect(0, -FX_PAD, w, h);
    this.dripShown = list.length > 0 || flares.length > 0;
    g.globalCompositeOperation = 'lighter';
    for (const d of list) {
      const grad = g.createLinearGradient(d.x, d.y - d.len, d.x, d.y + 2);
      grad.addColorStop(0, 'transparent');
      grad.addColorStop(0.6, d.colour);
      grad.addColorStop(1, '#fff');
      g.globalAlpha = d.a;
      g.fillStyle = grad;
      g.beginPath();
      g.ellipse(d.x, d.y - d.len / 2, 1.6, d.len / 2 + 1, 0, 0, Math.PI * 2);
      g.fill();
    }
    // (RUNE-MERGE-FLARE: a burst of the rune's own colour round it, a ring of light rolling outward, and a few sparks thrown out)
    for (const f of flares) {
      const glow = Math.max(0, f.fx.glow - 1);
      if (glow > 0) {
        const r = 30 * f.fx.scale;
        const grad = g.createRadialGradient(f.x, f.y, 0, f.x, f.y, r);
        grad.addColorStop(0, '#fff');
        grad.addColorStop(0.35, f.colour);
        grad.addColorStop(1, 'transparent');
        g.globalAlpha = Math.min(1, glow * 0.55);
        g.fillStyle = grad;
        g.beginPath();
        g.arc(f.x, f.y, r, 0, Math.PI * 2);
        g.fill();
      }
      if (f.fx.ring) {
        g.globalAlpha = f.fx.ring.a;
        g.strokeStyle = f.colour;
        g.lineWidth = 3;
        g.beginPath();
        g.ellipse(f.x, f.y, f.fx.ring.r, f.fx.ring.r * 0.62, 0, 0, Math.PI * 2);
        g.stroke();
        g.strokeStyle = '#fff';
        g.lineWidth = 1.2;
        g.stroke();
      }
      for (const sp of f.fx.sparks) {
        g.globalAlpha = sp.a;
        g.fillStyle = '#fff';
        g.beginPath();
        g.arc(f.x + sp.x, f.y + sp.y, 1.6, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = f.colour;
        g.beginPath();
        g.arc(f.x + sp.x, f.y + sp.y, 3.2, 0, Math.PI * 2);
        g.globalAlpha = sp.a * 0.5;
        g.fill();
      }
    }
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // ---- the finger ----

  /** A press on a worn rune's stone on the board (the page found it under the finger). */
  pressWorn(e: PointerEvent, id: number): void {
    this.down(e, id, true);
  }

  private down(e: PointerEvent, id: number, worn: boolean): void {
    if (e.button > 0 || !this.hooks.canEdit()) return;
    e.preventDefault();
    e.stopPropagation();
    this.cancel();
    const timer = setTimeout(() => {
      if (!this.press || this.press.moved) return;
      this.press.held = true;
      this.letGo();
      this.openRune(id);
    }, HOLD_MS);
    this.press = { id, x: e.clientX, y: e.clientY, pid: e.pointerId, moved: false, held: false, worn, timer };
  }

  private move(e: PointerEvent): void {
    const p = this.press;
    if (!p || p.pid !== e.pointerId || p.held) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 8) return;
    const s = this.hooks.runes();
    if (!s || !this.hooks.canEdit()) return;
    if (!p.moved) {
      p.moved = true;
      clearTimeout(p.timer);
      this.letGo();
      if (!this.pickUp(s, p.id)) return;
    }
    const g = this.ghost;
    if (!g) return;
    const x = e.clientX;
    const y = e.clientY - HOLD_LIFT;
    // (snapped to a match within reach: the held rune sits over it, with what the two make)
    g.snap = snapTarget(this.bodies(s, p.id), [{ x: e.clientX, y: e.clientY }, { x, y }], g.snap, SNAP_PAD);
    const onto = g.snap !== null ? this.clusters.get(g.snap) : undefined;
    const box = onto?.el.getBoundingClientRect();
    const at = box ? { x: box.left + box.width / 2, y: box.top + box.height / 2 - 4 } : { x, y };
    g.el.style.transform = `translate(${at.x}px, ${at.y}px)`;
    for (const c of this.clusters.values()) c.el.classList.toggle('mergeHot', c.id === g.snap);
    const b = onto ? whereRune(s, onto.id)?.rune : undefined;
    g.tip.textContent = b ? runeMergePreview(b) : '';
    g.tip.hidden = !b;
    const kinds = socketKinds(s, p.id, this.hooks.kinds());
    const kind = onto ? undefined : this.hooks.heroAt(x, y);
    this.hooks.light(kinds, kind ? { kind, ok: kinds.includes(kind) } : undefined);
    g.el.classList.toggle('bad', !!kind && !kinds.includes(kind) && whereRune(s, p.id)?.kind !== kind);
  }

  private up(e: PointerEvent): void {
    const p = this.press;
    if (!p || p.pid !== e.pointerId) return;
    this.press = null;
    clearTimeout(p.timer);
    if (p.held) return;
    const s = this.hooks.runes();
    if (!s || !this.hooks.canEdit()) return this.putDown();
    if (!p.moved) {
      // (a tap: a worn stone opens its hero's stats (DEPLOY-INSPECT), else its sockets; ONE-RUNE: with a rune chosen the stone is its
      // hero, who is given it; a rune over the bar is chosen, and its card opens to a finger resting on it)
      const at = whereRune(s, p.id);
      if (at?.kind && this.held !== null) return void this.giveTo(at.kind);
      if (at?.kind && this.hooks.tapWorn?.(at.kind)) return this.putDown();
      return at?.kind ? this.openSockets(at.kind) : this.tapRune(s, p.id);
    }
    const g = this.ghost;
    const to: DropAt = {};
    if (g?.snap !== null && g?.snap !== undefined) to.rune = g.snap;
    else {
      const kind = this.hooks.heroAt(e.clientX, e.clientY - HOLD_LIFT);
      if (kind) to.kind = kind;
      else if (this.overBand(e.clientX, e.clientY)) to.band = true;
    }
    const d = dropOf(s, p.id, to, this.hooks.kinds());
    if (d.do === 'refuse') return this.reject(d.why, e);
    if (d.do === 'home') return this.putDown(true);
    const before = this.wornKey(s);
    const done = d.do === 'merge' ? dropRune(s, p.id, { rune: d.onto, anyKind: true }) : d.do === 'set' ? dropRune(s, p.id, { kind: d.kind }) : dropRune(s, p.id, { bag: true });
    this.putDown(false);
    if (done === 'merged') this.mergedAt(d.do === 'merge' ? d.onto : p.id);
    else if (done === 'set') play('runeSet');
    else if (done === 'off') play('tap');
    this.after(before);
  }

  // ---- ONE-RUNE: tap a rune, then tap a hero ----

  /** The rune chosen by a tap, waiting for a hero. */
  private held: number | null = null;
  private hint: HTMLElement | null = null;
  private hintTimer: ReturnType<typeof setTimeout> | undefined;
  private marks = new Map<string, HTMLButtonElement>();

  /** Whether a rune is chosen, waiting for a hero to be tapped. */
  get choosing(): boolean {
    return this.held !== null;
  }

  private tapRune(s: RuneState, id: number): void {
    const what = tapOf(s, this.held, id);
    if (what === 'down') {
      play('tap');
      return this.letGo();
    }
    if (what === 'merge') {
      const from = this.held!;
      const before = this.wornKey(s);
      this.letGo();
      if (dropRune(s, from, { rune: id }) !== 'merged') return;
      this.mergedAt(id);
      return this.after(before);
    }
    this.letGo();
    this.held = id;
    this.hooks.chose?.();
    play('tap');
    const kinds = this.hooks.kinds();
    const merge = new Set(runeTargets(s, id, kinds).merge);
    for (const c of this.clusters.values()) {
      c.el.classList.toggle('chosen', c.id === id);
      c.el.classList.toggle('mergeCan', merge.has(c.id));
    }
    this.clusters.get(id)?.el.setAttribute('aria-pressed', 'true');
    this.hooks.light(socketKinds(s, id, kinds));
    for (const kind of kinds) {
      if (!this.hooks.over?.(kind)) continue;
      const m = giveMark(s, id, kind);
      const b = el('button', `rfMark${m.old ? '' : ' free'}`);
      b.type = 'button';
      if (m.old) b.append(runeStone(m.old, false, 'small'), el('span', '', m.merge ? `→ ${ROMAN[m.merge]}` : '⇄'));
      else b.textContent = 'Give';
      b.setAttribute('aria-label', m.merge ? `Merge into ${heroName(kind)}'s ${runeName(m.old!)}` : m.old ? `Give to ${heroName(kind)}, in place of ${runeName(m.old)}` : `Give to ${heroName(kind)}`);
      b.addEventListener('click', () => this.giveTo(kind));
      document.body.append(b);
      this.marks.set(kind, b);
    }
    this.markSize.clear();
    // (the page's bars, read once as the rune is chosen: they do not move while it is; nor may a mark lie over the row of runes)
    const covers = this.hooks.covers?.() ?? [];
    const mid = winH() / 2;
    this.markIn = {
      lo: Math.max(4, ...covers.filter((c) => c.t <= 4 && c.b < mid).map((c) => c.b + 4)),
      hi: Math.min(winH(), ...covers.filter((c) => c.t > mid).map((c) => c.t - 4)) - this.bandBox.h - 14,
    };
    this.layMarks();
    this.say(chosenWords(s, id));
    document.body.classList.add('runeChosen');
  }

  /** A tap on the board with a rune chosen: the hero under it is given it (`also`: the hero whose tile it is, when it is on no body); on
   *  nobody, the rune is put back down. */
  giveAt(x: number, y: number, also?: string): void {
    const list = this.hooks.kinds().flatMap((kind) => {
      const at = this.hooks.over?.(kind);
      return at ? [{ kind, ...at }] : [];
    });
    const kind = heroTapped(x, y, list) ?? also;
    if (kind) this.giveTo(kind);
    else this.letGo();
  }

  /** Give the chosen rune to hero `kind`: its old rune comes back (or goes to the hero this one came from), its twin merges. */
  giveTo(kind: string): void {
    const s = this.hooks.runes();
    const id = this.held;
    if (!s || id === null || !this.hooks.canEdit()) return this.letGo();
    const why = socketBlock(s, id, kind, this.hooks.kinds());
    if (why) {
      play('miss');
      this.letGo();
      return this.say({ head: why, line: '' }, 2600);
    }
    const before = this.wornKey(s);
    const words = gaveWords(s, id, kind);
    this.letGo();
    const done = dropRune(s, id, { kind });
    if (!done) return;
    play(done === 'merged' ? 'runeMerge' : 'runeSet');
    this.after(before);
    this.say({ head: words, line: '' }, 2600);
  }

  /** The chosen rune is put back down: the marks, the lights and its words go. */
  letGo(): void {
    if (this.held === null) return;
    this.clusters.get(this.held)?.el.removeAttribute('aria-pressed');
    this.held = null;
    document.body.classList.remove('runeChosen');
    for (const c of this.clusters.values()) c.el.classList.remove('chosen', 'mergeCan');
    for (const m of this.marks.values()) m.remove();
    this.marks.clear();
    this.hooks.light(null);
    this.say(null);
  }

  /** The marks kept over their heroes as the board pans, none over another nor under the page's own bars. */
  private markSize = new Map<string, { w: number; h: number }>();
  private markIn = { lo: 4, hi: 400 };
  private layMarks(): void {
    const list = [...this.marks].map(([kind, b]) => ({ b, kind, at: this.hooks.over?.(kind) ?? null }));
    for (const x of list) x.b.hidden = !x.at;
    const on = list.filter((x) => x.at).sort((a, c) => c.at!.top - a.at!.top);
    // (each measured once, as it is made: a frame reads nothing back from the page)
    for (const x of on) if (!this.markSize.has(x.kind)) this.markSize.set(x.kind, { w: x.b.offsetWidth, h: x.b.offsetHeight });
    const at = layMarks(on.map((x) => ({ ...x.at!, ...this.markSize.get(x.kind)! })), winW(), this.markIn.lo, this.markIn.hi);
    on.forEach((x, i) => put(x.b, 'transform', `translate(${at[i].left}px, ${at[i].top}px)`));
  }

  /** The words at the panel's top edge, under the row: what the chosen rune gives, or what was just done (gone after `ms`). */
  private say(words: { head: string; line: string } | null, ms = 0): void {
    clearTimeout(this.hintTimer);
    if (!words) {
      if (this.hint) this.hint.hidden = true;
      document.body.classList.remove('runeSay');
      return;
    }
    if (!this.hint) {
      this.hint = el('div', 'rfSay');
      this.hint.setAttribute('role', 'status');
      this.hint.addEventListener('click', () => (this.letGo(), this.say(null)));
      (this.band.parentElement ?? document.body).append(this.hint);
    }
    this.hint.replaceChildren(el('b', '', words.head), ...(words.line ? [el('span', '', words.line)] : []));
    this.hint.hidden = false;
    document.body.classList.add('runeSay');
    if (ms) this.hintTimer = setTimeout(() => this.say(null), ms);
  }

  /** The chime and the flare of a merge just made in rune `id`. */
  private mergedAt(id: number): void {
    this.fresh.add(id);
    play('runeMerge');
    // (RUNE-MERGE-FLARE: a short chime as the new rune flares)
    setTimeout(() => play('sparkle'), 110);
  }

  private cancel(): void {
    if (this.press) clearTimeout(this.press.timer);
    this.press = null;
    this.putDown(false);
  }

  /** Auto merge's runes: every pair of twins merged (free, as Merge all was); returns the runes made. */
  mergeTwins(): Rune[] {
    const s = this.hooks.runes();
    if (!s || !this.hooks.canEdit()) return [];
    this.letGo();
    const before = this.wornKey(s);
    const made = mergeAll(s);
    for (const r of made) this.fresh.add(r.id);
    if (made.length) {
      play('runeMerge');
      this.after(before);
    }
    return made;
  }

  /** The other runes over the bar a held rune might be let go on: each cluster's box, a match when the two merge. */
  private bodies(s: RuneState, id: number): DropBody[] {
    const merge = new Set(runeTargets(s, id, this.hooks.kinds()).merge);
    return [...this.clusters.values()]
      .filter((c) => c.id !== id)
      .map((c) => {
        const r = c.el.getBoundingClientRect();
        return { id: c.id, box: { x: r.left, y: r.top, w: r.width, h: r.height }, match: merge.has(c.id) };
      });
  }

  /** Whether a point is over the band (the strip over the bar, a little taller than it). */
  private overBand(x: number, y: number): boolean {
    const r = this.band.getBoundingClientRect();
    return !this.band.hidden && x >= r.left - 8 && x <= r.right + 8 && y >= r.top - 20 && y <= r.bottom + 60;
  }

  private wornKey(s: RuneState): Record<string, string> {
    return Object.fromEntries(Object.entries(s.worn).map(([k, v]) => [k, v.map((r) => `${r.id}.${r.lv}`).join()]));
  }

  /** Runes moved: tell the page which heroes' runes changed, and draw again. */
  private after(before: Record<string, string>): void {
    const s = this.hooks.runes()!;
    const now = this.wornKey(s);
    const kinds = [...new Set([...Object.keys(before), ...Object.keys(now)])].filter((k) => (before[k] ?? '') !== (now[k] ?? ''));
    this.hooks.light(null);
    this.hooks.changed(kinds);
    // (the runes that moved are not new arrivals: they are seen already)
    this.seen = new Set([...s.bag.map((r) => r.id), ...Object.values(s.worn).flat().map((r) => r.id)]);
    this.sync(true);
  }

  /** Lift rune `id` over the finger: its cluster (or its stones on the hero) fade where they were, its matches over the bar glow. */
  private pickUp(s: RuneState, id: number): boolean {
    const at = whereRune(s, id);
    if (!at) return false;
    this.clusters.get(id)?.el.classList.add('dragging');
    if (at.kind) this.hooks.holding(id);
    const merge = new Set(runeTargets(s, id, this.hooks.kinds()).merge);
    for (const c of this.clusters.values()) c.el.classList.toggle('mergeCan', merge.has(c.id));
    const g = el('div', 'rfGhost');
    g.style.setProperty('--flame', RUNE_FLAME[at.rune.kind]);
    const box = el('div', 'rfGhostStones');
    const stones = Array.from({ length: at.rune.lv }, () => el('i', 'rfStone'));
    for (const st of stones) st.style.backgroundImage = `url(${RUNE_ATLAS})`;
    box.append(...stones);
    const tip = el('b', 'rfTip');
    tip.hidden = true;
    g.append(box, tip);
    document.body.append(g);
    this.ghost = { el: g, stones, rune: at.rune, snap: null, tip };
    this.hooks.light(socketKinds(s, id, this.hooks.kinds()));
    this.draw(performance.now());
    this.loop();
    play('tap');
    return true;
  }

  /** The held rune goes: back to its place (`home`, after a shake when refused), or simply away (it went where it was dropped). */
  private putDown(home = false, shake = false): void {
    const g = this.ghost;
    this.ghost = null;
    for (const c of this.clusters.values()) c.el.classList.remove('mergeCan', 'mergeHot');
    const c = g ? this.clusters.get(g.rune.id) : undefined;
    if (!g) return;
    this.hooks.light(null);
    if (!home) {
      c?.el.classList.remove('dragging');
      this.hooks.holding(null);
      return g.el.remove();
    }
    const fly = () => {
      const r = c?.el.getBoundingClientRect();
      g.el.classList.add('home');
      g.tip.hidden = true;
      if (r) g.el.style.transform = `translate(${r.left + r.width / 2}px, ${r.top + r.height / 2}px)`;
      setTimeout(
        () => {
          g.el.remove();
          c?.el.classList.remove('dragging');
          this.hooks.holding(null);
        },
        c ? 240 : 0,
      );
    };
    if (shake) {
      g.el.classList.add('refused');
      setTimeout(fly, 260);
    } else fly();
  }

  /** A drop that cannot be made: the rune shakes and floats home, and the note says why. */
  private reject(why: string, e: PointerEvent): void {
    play('miss');
    twinNote(why, e.clientX, e.clientY);
    this.putDown(true, true);
  }

  // ---- the cards ----

  /** A rune's card: its stone, what it gives, what it merges with. */
  openRune(id: number): void {
    const s = this.hooks.runes();
    const r = s && whereRune(s, id)?.rune;
    if (!r) return;
    this.putDown(false);
    const menu = ornateMenu({ asked: true, id: 'runeInfo', title: runeName(r), eyebrow: 'Rune', kind: 'card' });
    const well = menuWell(menu.body);
    well.classList.add('rbInfo');
    well.append(runeStone(r), el('p', '', runeText(r)));
    if (r.lv < 5) {
      menuNote(menu.body, `Tap it, then a hero to give it. Tap it, then another ${RUNE_NAMES[r.kind]} rune of level ${ROMAN[r.lv]} to make ${RUNE_NAMES[r.kind]} ${ROMAN[r.lv + 1]}: only two runes of one colour and level merge.`);
      menuNote(menu.body, `Its signature grows with its level; at level V it adds ${RUNE_FLOURISH[r.kind]!.name.split(': ')[1]}.`);
    } else if (RUNE_FLOURISH[r.kind]) menuNote(menu.body, `The top level: ${RUNE_FLOURISH[r.kind]!.name}.`);
    menuFoot(menu, { back: { word: 'close' } });
  }

  /** RUN-TALLY: take hero `kind`'s worn rune `id` off into the bag from the stats panel, as a drag off the hero does (the bag takes it
   *  however full, as it does there); only while runes can change. */
  takeOff(kind: string, id: number): boolean {
    const s = this.hooks.runes();
    if (!s || !this.hooks.canEdit() || !s.worn[kind]?.some((r) => r.id === id)) return false;
    const before = this.wornKey(s);
    if (dropRune(s, id, { bag: true }) !== 'off') return false;
    play('tap');
    this.after(before);
    return true;
  }

  /** A hero's sockets, each worn rune with a tap to take it off into the bag. */
  openSockets(kind: string): void {
    const s = this.hooks.runes();
    if (!s) return;
    this.putDown(false);
    const menu = ornateMenu({ asked: true, id: 'runeSockets', title: heroName(kind), eyebrow: 'Rune sockets', kind: 'card' });
    const grid = menuSection(menu.body, 'Sockets', `${s.worn[kind]?.length ?? 0} of ${slotsOf(s)}`, 2);
    const worn = s.worn[kind] ?? [];
    for (let i = 0; i < slotsOf(s); i++) {
      const r = worn[i];
      if (!r) {
        menuChoice(grid, { title: 'Empty socket', lines: ['Tap a rune over the bar, then the hero'], disabled: true });
        continue;
      }
      const b = menuChoice(grid, {
        title: runeName(r),
        lines: [runeText(r), ['Tap to take it off', 'pay']],
        disabled: !this.hooks.canEdit(),
        onPick: () => {
          const before = this.wornKey(s);
          if (dropRune(s, r.id, { bag: true })) play('tap');
          menu.close();
          this.after(before);
        },
      });
      b.prepend(runeStone(r, false, 'small'));
    }
    menuFoot(menu, { back: { word: 'close' } });
  }
}

/** The band's height, for the page's layout. */
export const RUNE_BAND_H = BAND_H;
