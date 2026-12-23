// WAR-TABLE: the Armies page as a campaign map lying on a war-room table (docs/notes/war-table.md). One canvas: the owner's painted oak
// table and parchment map on it (each army's lands painted round its camp; fine ink roads from the keep to the camps met; the lands of
// armies not yet met under a wash of fog), and the owner's painted table miniatures standing on it: the keep at the centre (the KEEP-MAP
// keep at the castle's stage, on its round plinth), each army's miniature (a brass question mark for an army not met) on a base of the
// metal its stars have earned, a defeated army's toppled (WAR-TABLE-RANKS), the next army's glow, a dagger pinning the map's corner,
// weights on the others, candles flickering at the edge. It pans with a finger, pinches and wheels to zoom; a tap on a camp (or the keep) calls the page's hook. Looks only: it
// reads the meta and changes nothing. The paintings are packed by tools/war-table/pack.py (src/art/war-table/, src/warTableArtData.ts).

import type { Meta } from './sim/meta';
import { ARMIES, armyCleared, armyStars, armyUnlocked } from './sim/armies';
import { ARMY_STARS } from './sim/tiers';
import { castleRank, castleTopRank, keepLookOf } from './sim/keepMap';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { loadImage } from './render/loadImage';
import { canvasOf } from './render/smallRig';
import { decodeApart } from './render/decodeApart';
import { BASE_RES, TABLE_PIECES, type TablePiece } from './warTableArtData';
import { KEEP_ART } from './keepMapArtData';
import { FLAME } from './warTableFlameData';
import { mapTick, play, playAll } from './render/sound';
import { questsWaiting } from './sim/quests';
import { BUNDLE_W, bundleGlow, layBundle, onBundle, type Laid } from './warTableQuestRules';
import { QUEST_ART } from './heroFieldArtData';
import {
  KEEP_AT, KEEP_W, MAP, PIECE_W, TABLE, baseRank, campAt, campStates, clampCam, flicker, frameCam, glintAt, homeCam, mapFps, mapRes, nextGlow,
  rankMoment, rankUps, roadOf, sheenAt, tapAt, zoomLimits, type BaseRank, type Cam, type CampState,
} from './warTableRules';
import { pointedArmy } from './nextFightRules';

/** A candle's base across, world px. */
const CANDLE_W = 46;
/** How far past each edge of the screen the pieces' layer reaches, as a share of the screen. */
const LAYER_MARGIN = 0.4;

/** WAR-TABLE-RANKS: where the table keeps the bases it last showed (looks only, on this device), so a rank-up's moment plays once. */
const SHOWN_KEY = 'legends.tableRanks';
function readShown(): Record<string, BaseRank> | undefined {
  try {
    const v = localStorage.getItem(SHOWN_KEY);
    return v ? (JSON.parse(v) as Record<string, BaseRank>) : undefined;
  } catch {
    return undefined;
  }
}
function writeShown(v: Record<string, BaseRank>): void {
  try {
    localStorage.setItem(SHOWN_KEY, JSON.stringify(v));
  } catch {
    // (no storage: the moment may play again next time; nothing else is lost)
  }
}
/** The picture a base's metal is drawn with (the legend's base is gold, its flame drawn over it). */
const metalOf = (r: BaseRank): 'copper' | 'silver' | 'gold' => (r === 'legend' || r === 'fallen' ? 'gold' : r);
/** How long the camera takes to glide to an army whose rank-up waits (ms). */
const GLIDE_MS = 900;
/** How far a defeated army's broken piece leans (radians), where it was knocked. */
const FALL_LEAN = (7 * Math.PI) / 180;

/** A picture the table draws: a loaded picture, or the canvas it was copied into. */
type Pic = HTMLImageElement | HTMLCanvasElement;

export interface TableHooks {
  /** An army whose camp the camera opens on, in place of the next army's (WAR-TABLE-BACK: back from its War Council). */
  centre?: string;
  /** A camp was tapped: the army's page (by the army's id). */
  camp(id: string): void;
  /** The keep was tapped: the Castle. */
  keep(): void;
  /** HERO-FIELD: the quest board's bundle by the keep was tapped: the full list. */
  board?(): void;
}

/** FIX-SPEED (docs/notes/fix-speed.md): the table's and the map's paintings, kept once fetched, so every opening of the War Room has
 *  them from its first frame and lays the table once. (Each opening used to fetch them afresh and lay the table three times: bare, with
 *  the table, with the map; each a full painting with a soft shadow, most of a second on a mid-range phone.) */
const KEPT = new Map<string, HTMLImageElement>();
/** The laid table (the paintings, the roads, the fog) of the last state drawn, with that state: let go as the home screen closes
 *  (`dropWarTable`), so a fight never carries its 14 MB. */
let BASE_KEPT: { key: string; canvas: HTMLCanvasElement; whole: boolean } | null = null;
export function dropWarTable(): void {
  BASE_KEPT = null;
  LAYING = null;
}
/** The two paintings fetched ahead at the camp, and the table laid with them in idle moments: opened, it is there. */
export function warmWarTable(m: Meta): void {
  void layTable(statesOf(m), false);
}
const statesOf = (m: Meta): CampState[] => {
  const ready = pointedArmy(m);
  return campStates(ARMIES.map((a) => armyUnlocked(m, a.id)), ARMIES.map((a) => armyCleared(m, a.id)), ready ? ARMIES.indexOf(ready) : -1);
};

/** The laying under way: for which state, and whether somebody waits for it (then it no longer keeps to idle moments). */
let LAYING: { key: string; hurry: boolean; done: Promise<void> } | null = null;
/** FIX-SPEED 3: the table laid for these states, a step to a turn, its paintings decoded off the page's thread: laid in one go on the first frame
 *  of the War Room it held a mid-range phone for a second. Done once it is in `BASE_KEPT` (or the home screen has closed meanwhile). */
function layTable(states: readonly CampState[], hurry: boolean): Promise<void> {
  const key = states.join(',');
  if (BASE_KEPT?.key === key) return Promise.resolve();
  if (LAYING?.key === key) {
    LAYING.hurry ||= hurry;
    return LAYING.done;
  }
  const mine = (LAYING = { key, hurry, done: Promise.resolve() });
  const turn = (): Promise<void> => new Promise((ok) => (!mine.hurry && 'requestIdleCallback' in window ? requestIdleCallback(() => ok(), { timeout: 400 }) : setTimeout(ok, 0)));
  const painting = async (name: string): Promise<HTMLImageElement | ImageBitmap | null> => {
    const url = `ui/war-table/${name}.webp`;
    try {
      const im = KEPT.get(url) ?? (await loadImage(url));
      KEPT.set(url, im);
      return LAYING === mine ? (await decodeApart(im)) ?? im : null;
    } catch {
      return null; // (it did not come: the plain colours of `laySteps`, and asked for again at the next opening)
    }
  };
  mine.done = (async () => {
    const table = await painting('table');
    const map = await painting('map');
    if (LAYING === mine) {
      const canvas = canvasOf(Math.round(TABLE.w * BASE_RES), Math.round(TABLE.h * BASE_RES));
      for (const step of laySteps(canvas, states, table, map)) {
        await turn();
        if (LAYING !== mine) break;
        step();
      }
      if (LAYING === mine) {
        BASE_KEPT = { key, canvas, whole: !!table && !!map };
        LAYING = null;
      }
    }
    for (const p of [table, map]) if (p && 'close' in p) p.close();
  })();
  return mine.done;
}

/** The table and the map, painted once a state (which roads are drawn, which lands are under fog), as the steps it is laid in: the owner's oak
 *  table, the parchment map laid on it with its shadow, the ink roads from the keep to the camps met, and fog over the lands not met. On a
 *  canvas `BASE_RES` times the world's px, the paintings' own scale (`tools/war-table/pack.py`). */
function laySteps(c: HTMLCanvasElement, states: readonly CampState[], table: CanvasImageSource | null, map: CanvasImageSource | null): (() => void)[] {
  const g = c.getContext('2d')!;
  return [
    () => {
      if (table) return g.drawImage(table, 0, 0, c.width, c.height);
      g.fillStyle = '#2a1a0f';
      g.fillRect(0, 0, c.width, c.height);
    },
    () => {
      g.setTransform(BASE_RES, 0, 0, BASE_RES, 0, 0);
      // (the map laid on the table, its shadow under it)
      g.save();
      g.shadowColor = 'rgba(0,0,0,.65)';
      g.shadowBlur = 36;
      g.shadowOffsetY = 12;
      if (map) g.drawImage(map, MAP.x, MAP.y, MAP.w, MAP.h);
      else {
        g.fillStyle = '#d9c49a';
        g.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
      }
      g.restore();
    },
    () => {
      // (the roads: a fine ink line from the keep to each camp met, over the painted roads)
      g.lineCap = 'round';
      ARMIES.forEach((_, i) => {
        if (states[i] === 'unmet') return;
        const road = roadOf(campAt(i), i);
        g.strokeStyle = 'rgba(60,32,12,.6)';
        g.lineWidth = 3;
        g.setLineDash([12, 9]);
        g.beginPath();
        g.moveTo(...road.from);
        g.quadraticCurveTo(...road.via, ...road.to);
        g.stroke();
        g.setLineDash([]);
      });
      // (fog over the lands not met: a pale, cloudy wash, the same each visit)
      ARMIES.forEach((_, i) => {
        if (states[i] !== 'unmet') return;
        const [cx, cy] = campAt(i);
        let seed = 300 + i;
        const r = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
        for (let n = 0; n < 16; n++) {
          const x = cx + (r() - 0.5) * 360;
          const y = cy + (r() - 0.5) * 320;
          const rad = 90 + r() * 100;
          const fog = g.createRadialGradient(x, y, 0, x, y, rad);
          fog.addColorStop(0, 'rgba(214,204,184,.42)');
          fog.addColorStop(1, 'rgba(214,204,184,0)');
          g.fillStyle = fog;
          g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
        }
      });
    },
  ];
}

/** The longest the War Room's first picture waits for a piece (ms). */
const FIRST_WAIT_MS = 1200;

export class WarTableView {
  readonly root = document.createElement('div');
  private canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  /** The standing pieces, drawn at the screen's size once a camera (`layerKey`); `layerDraws` counts its redraws (for the tools). */
  private layer: HTMLCanvasElement | null = null;
  private layerKey = '';
  private layerCam: Cam | null = null;
  layerDraws = 0;
  private meta: Meta | null = null;
  private camps = ARMIES.map((_, i) => campAt(i));
  private states: CampState[] = [];
  /** WAR-TABLE-RANKS: each army's base by its stars (null for an army not met, whose "?" keeps its brass). */
  private ranks: (BaseRank | null)[] = [];
  /** The rank-ups to play, one after another: the army, its base before and after, and when its moment began (null: waiting). */
  private moments: { i: number; from: BaseRank; to: BaseRank; t0: number | null }[] = [];
  /** The bases as last shown (written as each moment begins). */
  private shown: Record<string, BaseRank> = {};
  /** The camera gliding to the next army whose rank-up waits (from, to, when it began, ms). */
  private glide: { from: Cam; to: Cam; t0: number } | null = null;
  /** A canvas a sheen is laid on before it is added to the table. */
  private sheenPad: HTMLCanvasElement | null = null;
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
  /** The state the table was last asked to be laid for, the pictures still on their way, and when the first drawing began to wait. */
  private asked = '';
  private coming = 0;
  private since = 0;
  /** The pictures, each copied into a canvas once it has loaded (a canvas is drawn from as it is; a picture may be decoded again). */
  private pics = new Map<string, Pic | null>();
  private cam: Cam | null = null;
  private vw = 0;
  private vh = 0;
  private res = 1;
  private raf = 0;
  private running = false;
  private gate = new FrameGate();
  private now = 0;
  private last = 0;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private pointers = new Map<number, { x: number; y: number }>();
  private gesture: { moved: boolean; x: number; y: number; cam: Cam; dist: number; mid: [number, number] } | null = null;
  /** Frames drawn (for the tools). */
  frames = 0;
  /** HERO-FIELD: the quest board's bundle by the keep, where it lies (none without the board's hook); WAR-TABLE-NOTES: the only quest
   *  piece on the map. */
  private bundle: Laid | null = null;
  private boardLit = false;

  constructor(private hooks: TableHooks) {
    this.root.className = 'wtWrap';
    this.canvas.className = 'wtCanvas';
    this.canvas.setAttribute('role', 'img');
    this.root.append(this.canvas);
    this.canvas.addEventListener('pointerdown', (e) => this.down(e));
    this.canvas.addEventListener('pointermove', (e) => this.move(e));
    this.canvas.addEventListener('pointerup', (e) => this.up(e));
    this.canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    this.canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit(true)).observe(this.root);
  }

  /** The meta read afresh: each camp's state, the keep's stage. */
  update(m: Meta): void {
    this.meta = m;
    this.states = statesOf(m);
    // (WAR-TABLE-RANKS: each met army's base by its stars, and the bases risen since the table last showed them)
    this.ranks = ARMIES.map((a, i) => (this.states[i] === 'unmet' ? null : baseRank(armyStars(m, a).got, armyStars(m, a).max)));
    const now: Record<string, BaseRank> = {};
    ARMIES.forEach((a, i) => {
      const r = this.ranks[i];
      if (r) now[a.id] = r;
    });
    const before = readShown();
    const ups = rankUps(before, now);
    this.moments = ups.map((id) => {
      const i = ARMIES.findIndex((a) => a.id === id);
      return { i, from: before![id], to: now[id], t0: null };
    });
    // (the bases noted as they stand, but for those whose moment is still to play: each is noted as its moment begins)
    this.shown = { ...now };
    for (const id of ups) this.shown[id] = before![id];
    writeShown(this.shown);
    // (HERO-FIELD: the quest board's bundle, beside the keep where it covers no piece; WAR-TABLE-NOTES: no note for each quest)
    this.bundle = this.hooks.board ? layBundle(this.camps) : null;
    // (QUEST-BOARD: the bundle's seal glows while the board has something to do: a paper unread or stamped, or a place to fill)
    this.boardLit = questsWaiting(m);
    const met = ARMIES.filter((_, i) => this.states[i] !== 'unmet');
    this.canvas.setAttribute('aria-label', `The campaign map on the war table. ${met.length} of ${ARMIES.length} armies met. Tap an army's camp for its page.${this.bundle ? ' The quest board is the bundle of notes by the keep.' : ''}`);
    this.draw();
  }

  /** The army whose camp the camera opens on: the one asked for, else one whose base has just risen, else the one to fight next. */
  /** LOOSE-ENDS: the opening view: on the army asked for, or (a visit of its own) framed on the armies beaten and the next (`frameCam`). */
  private openCam(): Cam {
    if (this.hooks.centre && ARMIES.some((a) => a.id === this.hooks.centre)) return homeCam(this.vw, this.vh, this.focus());
    return frameCam(this.vw, this.vh, this.focus(), this.camps.filter((_, i) => this.states[i] === 'beaten'));
  }

  private focus(): [number, number] | null {
    const asked = ARMIES.findIndex((a) => a.id === this.hooks.centre);
    if (asked >= 0) return this.camps[asked];
    if (this.moments.length) return this.camps[this.moments[0].i];
    const i = this.states.indexOf('next');
    return i >= 0 ? this.camps[i] : null;
  }

  /** The tools' look: the whole table, or back to the opening view. */
  view(how: 'whole' | 'home' | { x: number; y: number; s: number }): void {
    if (!this.vw) return;
    this.cam = how === 'whole' ? clampCam({ x: TABLE.w / 2, y: TABLE.h / 2, s: 0 }, this.vw, this.vh) : how === 'home' ? this.openCam() : clampCam(how, this.vw, this.vh);
    this.draw();
  }

  /** Where a camp's foot stands on the view, px from its top left (for the tools), and the army's id. */
  campOnScreen(i: number): [number, number] | null {
    if (!this.cam) return null;
    const [x, y] = this.camps[i];
    return [(x - this.cam.x) * this.cam.s + this.vw / 2, (y - this.cam.y) * this.cam.s + this.vh / 2];
  }

  start(): void {
    this.running = true;
    this.fit();
    if (this.raf || document.hidden) return;
    this.last = performance.now();
    this.gate.reset();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  stop(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  private loop(t: number): void {
    this.raf = 0;
    if (!this.running || document.hidden || !this.root.isConnected) return;
    this.raf = requestAnimationFrame((n) => this.loop(n));
    // (WAR-TABLE-FIX: the home screen hidden under another screen (the War Council, a run): the table rests until it shows again)
    if (!this.root.offsetParent) {
      this.last = t;
      return;
    }
    // (COOL-RUN: 30 frames a second at rest, 60 only while a finger moves the map; the saver 30 throughout)
    if (!this.gate.pass(t, mapFps(this.pointers.size > 0, saverOn()))) return;
    this.now += Math.max(0, Math.min(100, t - this.last));
    this.last = t;
    this.draw();
  }

  /** The canvas made the view's size, and drawn; `watched`: only told by the watcher, which speaks once for a size already taken too. */
  fit(watched = false): void {
    const r = this.root.getBoundingClientRect();
    const vw = Math.round(r.width);
    const vh = Math.round(r.height);
    if (!vw || !vh) return;
    const res = mapRes(window.devicePixelRatio || 1, saverOn());
    const same = vw === this.vw && vh === this.vh && res === this.res;
    if (watched && same && this.cam) return;
    if (!same) {
      [this.vw, this.vh, this.res] = [vw, vh, res];
      this.canvas.width = Math.round(vw * res);
      this.canvas.height = Math.round(vh * res);
      this.canvas.style.width = `${vw}px`;
      this.canvas.style.height = `${vh}px`;
    }
    this.cam = this.cam ? clampCam(this.cam, vw, vh) : this.openCam();
    this.draw();
  }

  /* ------------------------------------------------------------ input */

  private local(e: { clientX: number; clientY: number }): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }
  private toWorld(x: number, y: number): [number, number] {
    const c = this.cam!;
    return [(x - this.vw / 2) / c.s + c.x, (y - this.vh / 2) / c.s + c.y];
  }
  private down(e: PointerEvent): void {
    if (!this.cam) return;
    this.glide = null;
    this.canvas.setPointerCapture?.(e.pointerId);
    const [x, y] = this.local(e);
    this.pointers.set(e.pointerId, { x, y });
    this.restart();
  }
  private restart(): void {
    const ps = [...this.pointers.values()];
    if (!ps.length) return;
    const mid: [number, number] = [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length];
    const dist = ps.length > 1 ? Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) : 0;
    this.gesture = { moved: this.gesture?.moved ?? false, x: mid[0], y: mid[1], cam: { ...this.cam! }, dist, mid };
  }
  private move(e: PointerEvent): void {
    if (!this.pointers.has(e.pointerId) || !this.gesture || !this.cam) return;
    const [x, y] = this.local(e);
    this.pointers.set(e.pointerId, { x, y });
    const ps = [...this.pointers.values()];
    const g = this.gesture;
    const mid: [number, number] = [ps.reduce((a, p) => a + p.x, 0) / ps.length, ps.reduce((a, p) => a + p.y, 0) / ps.length];
    if (Math.hypot(mid[0] - g.x, mid[1] - g.y) > 6) g.moved = true;
    let s = g.cam.s;
    if (ps.length > 1 && g.dist > 0) {
      s = g.cam.s * (Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) / g.dist);
      g.moved = true;
    }
    // (the world point under the gesture's start stays under the fingers)
    const wx = (g.mid[0] - this.vw / 2) / g.cam.s + g.cam.x;
    const wy = (g.mid[1] - this.vh / 2) / g.cam.s + g.cam.y;
    this.cam = clampCam({ x: wx - (mid[0] - this.vw / 2) / s, y: wy - (mid[1] - this.vh / 2) / s, s }, this.vw, this.vh);
    this.draw();
  }
  private up(e: PointerEvent, cancelled = false): void {
    if (!this.pointers.has(e.pointerId)) return;
    const [x, y] = this.local(e);
    this.pointers.delete(e.pointerId);
    const g = this.gesture;
    if (!this.pointers.size) {
      this.gesture = null;
      if (g && !g.moved && !cancelled) this.tap(x, y);
    } else this.restart();
  }
  private wheel(e: WheelEvent): void {
    if (!this.cam) return;
    e.preventDefault();
    const [x, y] = this.local(e);
    const [wx, wy] = this.toWorld(x, y);
    const s = Math.max(zoomLimits(this.vw, this.vh).min, this.cam.s * Math.exp(-e.deltaY / 400));
    this.cam = clampCam({ x: wx - (x - this.vw / 2) / s, y: wy - (y - this.vh / 2) / s, s }, this.vw, this.vh);
    this.draw();
  }
  private tap(x: number, y: number): void {
    const p = this.toWorld(x, y);
    // (HERO-FIELD: the board's bundle first: it lies clear of the pieces, so a tap on it is meant for it)
    if (this.bundle && onBundle(p, this.cam!.s, this.bundle)) {
      this.hooks.board?.();
      mapTick();
      return;
    }
    const hit = tapAt(p, this.cam!.s, this.camps);
    if (hit) mapTick();
    if (hit?.kind === 'camp') this.hooks.camp(ARMIES[hit.i].id);
    else if (hit?.kind === 'keep') this.hooks.keep();
  }

  /* ------------------------------------------------------------ pictures */

  /** FIX-SPEED (docs/notes/fix-speed.md): a picture has arrived: the table is drawn once on the next frame, however many arrived in this
   *  one (the loop's own next frame, while it runs). Each of the table's pieces used to draw the whole table as it landed, so the War
   *  Room's opening held the page for a second and more on a mid-range phone. */
  private soon = 0;
  private drawSoon(): void {
    if ((this.running && this.raf) || this.soon) return;
    this.soon = requestAnimationFrame(() => {
      this.soon = 0;
      this.draw();
    });
  }

  private pic(url: string): Pic | null {
    if (!this.pics.has(url)) {
      this.pics.set(url, null);
      this.coming++;
      void loadImage(url)
        // (every piece is drawn again and again: a canvas, decoded off the page's thread)
        .then(async (im) => {
          const pic = await decodeApart(im);
          const c = canvasOf(im.width, im.height);
          c.getContext('2d')!.drawImage(pic ?? im, 0, 0);
          pic?.close();
          this.pics.set(url, c);
        })
        .catch(() => undefined)
        .then(() => {
          this.coming--;
          this.drawSoon();
        });
    }
    return this.pics.get(url) ?? null;
  }
  private piece(name: string): Pic | null {
    return this.pic(`ui/war-table/${name}.webp`);
  }

  /* ------------------------------------------------------------ drawing */

  /** A piece drawn standing at a world point, its base `w` world px across (its picture's foot on the point). */
  private stand(im: Pic, x: number, y: number, w: number, p: TablePiece): void {
    const k = w / p.base;
    this.g.drawImage(im, x - p.foot[0] * k, y - p.foot[1] * k, im.width * k, im.height * k);
  }

  draw(): void {
    // (WAR-TABLE-RANKS: the camera gliding to the next army whose rank-up waits, eased; a finger on the map stops it)
    if (this.glide) {
      const t = Math.min(1, (this.now - this.glide.t0) / GLIDE_MS);
      const e = t * t * (3 - 2 * t);
      const { from, to } = this.glide;
      this.cam = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, s: from.s + (to.s - from.s) * e };
      if (t >= 1) this.glide = null;
    }
    const cam = this.cam;
    const m = this.meta;
    if (!cam || !this.vw || !m) return;
    this.frames++;
    // (FIX-SPEED 3: the laid table, there already from the camp's idle moments or asked for now; the old one stays until the new is laid)
    const key = this.states.join(',');
    if (key !== this.baseKey || !this.base) {
      if (BASE_KEPT?.key === key) {
        [this.base, this.baseKey] = [BASE_KEPT.canvas, key];
        // (laid without one of its paintings: good for this opening, and laid afresh at the next)
        if (!BASE_KEPT.whole) BASE_KEPT = null;
      }
      else if (this.asked !== key) {
        this.asked = key;
        void layTable(this.states, true).then(() => {
          // (given up as the home screen closed: asked for again if this table is ever drawn again)
          if (BASE_KEPT?.key !== key) this.asked = '';
          if (this.root.offsetParent) this.drawSoon();
        });
      }
    }
    const g = this.g;
    const k = this.res * cam.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1a0f08';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(k, 0, 0, k, this.res * (this.vw / 2 - cam.x * cam.s), this.res * (this.vh / 2 - cam.y * cam.s));
    // (the first picture waits for the table and its pieces, so they come together; never long for a piece)
    if (!this.layer && (!this.base || (this.coming > 0 && performance.now() - this.since < FIRST_WAIT_MS))) {
      this.since ||= performance.now();
      for (const name of ['keepbase', 'candle', 'weight', 'dagger', ...ARMIES.map((a, i) => (this.states[i] === 'unmet' ? 'mystery' : `army-${a.id}`))]) this.piece(name);
      return;
    }
    // (only the part of the table in view is laid down: the canvas is large, and a phone pays for every pixel it is asked to scale)
    const vx0 = Math.max(0, cam.x - this.vw / 2 / cam.s);
    const vy0 = Math.max(0, cam.y - this.vh / 2 / cam.s);
    const vx1 = Math.min(TABLE.w, cam.x + this.vw / 2 / cam.s);
    const vy1 = Math.min(TABLE.h, cam.y + this.vh / 2 / cam.s);
    if (vx1 > vx0 && vy1 > vy0)
      g.drawImage(this.base!, vx0 * BASE_RES, vy0 * BASE_RES, (vx1 - vx0) * BASE_RES, (vy1 - vy0) * BASE_RES, vx0, vy0, vx1 - vx0, vy1 - vy0);
    /** A piece standing at (x, y) is drawn only if some of it can be in view (`reach` world px round its foot). */
    const seen = (x: number, y: number, reach: number) => x + reach > vx0 && x - reach < vx1 && y + reach * 0.5 > vy0 && y - reach * 1.5 < vy1;
    const P = TABLE_PIECES;
    // (the pieces, back to front)
    // (the next army glows: a warm pool of light under its plinth, pulsing; drawn under the pieces' layer)
    const next = this.states.indexOf('next');
    if (next >= 0 && seen(this.camps[next][0], this.camps[next][1], PIECE_W * 1.1)) {
      const [x, y] = this.camps[next];
      const p = nextGlow(this.now, this.reduced);
      // (wide and bright enough to show round the painted miniature's base)
      const rad = PIECE_W * 1.05 * p;
      const glow = g.createRadialGradient(x, y - 10, PIECE_W * 0.3, x, y - 10, rad);
      glow.addColorStop(0, 'rgba(255,214,110,.85)');
      glow.addColorStop(0.55, 'rgba(255,190,80,.45)');
      glow.addColorStop(1, 'rgba(255,190,80,0)');
      g.fillStyle = glow;
      g.beginPath();
      g.ellipse(x, y - 10, rad, rad * 0.62, 0, 0, Math.PI * 2);
      g.fill();
    }
    // (WAR-TABLE-RANKS: under the pieces, each legend's glow on the map and the flames behind its rim)
    ARMIES.forEach((_, i) => {
      const [x, y] = this.camps[i];
      if (this.ranks[i] === 'legend' && !this.flameInLayer(i) && seen(x, y, PIECE_W * 1.2)) this.legendFlame(i, 'back');
    });
    const items: { y: number; d: () => void }[] = [];
    const keepbase = this.piece('keepbase');
    const stage = this.keepStage(m);
    const keepPic = this.piece(`keep-${stage}`) ?? this.pic(`ui/keep-map/keep-${stage}.webp`);
    const candles: [number, number, number][] = [[80, 420, 0], [TABLE.w - 80, 1250, 2.1], [90, 1900, 4.2]];
    const cn = this.piece('candle');
    /** The pieces standing within `seen`'s reach, each with its depth, to be drawn back to front. */
    const gather = (seen: (x: number, y: number, reach: number) => boolean) => {
      if (seen(KEEP_AT[0], KEEP_AT[1], KEEP_W)) items.push({
        y: KEEP_AT[1],
        d: () => {
          // (the owner's round plinth inside the map's painted walls, and the keep's render standing on the middle of its top)
          const kb = P.keepbase;
          const k = KEEP_W / kb.base;
          if (keepbase) this.stand(keepbase, KEEP_AT[0], KEEP_AT[1], KEEP_W, kb);
          if (keepPic) {
            const tx = KEEP_AT[0] + (kb.top![0] - kb.foot[0]) * k;
            const ty = KEEP_AT[1] + (kb.top![1] - kb.foot[1]) * k;
            const kw = KEEP_W * 0.86;
            const kh = (keepPic.height / keepPic.width) * kw;
            // (the render's shadow is cut to the plinth's top: below the middle of the top only the wooden ellipse shows it, so its
            //  square edge never falls on the plinth's rim or the map)
            this.g.save();
            this.g.beginPath();
            this.g.rect(tx - KEEP_W, ty - KEEP_W * 2, KEEP_W * 2, KEEP_W * 2);
            this.g.ellipse(tx, ty, 300 * k, 178 * k, 0, 0, Math.PI * 2);
            this.g.clip();
            this.g.drawImage(keepPic, tx - kw / 2, ty - kh * 0.66, kw, kh);
            this.g.restore();
          }
        },
      });
      ARMIES.forEach((a, i) => {
        const [x, y] = this.camps[i];
        const st = this.states[i];
        if (!seen(x, y, PIECE_W * 1.1)) return;
        items.push({
          y,
          d: () => {
            // (WAR-TABLE-RANKS: a piece toppling is drawn each frame through its moment, not here)
            if (this.moments.some((o) => o.i === i && o.to === 'fallen')) return;
            const r = this.layerRank(i);
            // (an army defeated, every star won: its piece toppled and cracked, a dagger planted by it; the one look of an army beaten)
            if (r === 'fallen') {
              this.drawFallen(i, 1);
              return;
            }
            // (a still flame (motion reduced, the saver) is laid in the layer with its piece, behind it and before it)
            const still = this.flameInLayer(i);
            if (still) this.legendFlame(i, 'back');
            // (the army's painted miniature, or the brass "?" while it is not met)
            const name = st === 'unmet' ? 'mystery' : `army-${a.id}`;
            const im = this.piece(name);
            if (im) this.stand(im, x, y, PIECE_W, P[name]);
            // (WAR-TABLE-RANKS: its plinth in the metal its stars have earned (the old one while its rank-up waits), and its star pips)
            if (r) {
              this.drawMetal(i, r);
              if (cam.s >= 0.5) this.drawPips(i, armyStars(m, a).got);
            }
            if (still && cam.s >= 0.6) this.legendFlame(i, 'front');
          },
        });
      });
      // (the table's things at the map's edge: weights on its corners, a dagger pinning one, candles)
      const wt = this.piece('weight');
      for (const [x, y] of [[MAP.x + 10, MAP.y + 30], [MAP.x + 10, MAP.y + MAP.h - 10], [MAP.x + MAP.w - 10, MAP.y + MAP.h - 10]] as const)
        if (wt && seen(x, y, 80)) items.push({ y, d: () => this.stand(wt, x, y, 62, P.weight) });
      const pin = this.piece('dagger');
      if (pin && seen(MAP.x + MAP.w - 40, MAP.y + 44, 100)) items.push({ y: MAP.y + 40, d: () => this.stand(pin, MAP.x + MAP.w - 40, MAP.y + 44, 64, P.dagger) });
      // (a candle's light reaches about 270 world px round it)
      for (const [x, y] of candles) if (cn && seen(x, y - 60, 300)) items.push({ y, d: () => this.stand(cn, x, y, CANDLE_W, P.candle) });
      // (HERO-FIELD: the quest board's bundle, lying flat on the map: under every piece standing on it)
      const b = this.bundle;
      if (b && seen(b.x, b.y + b.h / 2, Math.max(b.w, b.h))) items.push({ y: -1e6, d: () => this.drawBundle(b) });
    };
    const lit = candles.filter(([x, y]) => cn && seen(x, y - 60, 300));
    // (the pieces stand still: they are drawn once into a layer reaching `LAYER_MARGIN` of a screen past each edge, and that layer is
    //  laid down each frame, slid with a pan; drawn again only when the view nears its edge, the zoom, the camps or the pictures
    //  change. A phone's frame is then the table, the glow, one layer, the flames and the words)
    const lc = this.layerCam;
    const layerKey = `${!!this.bundle},${this.boardLit},${cam.s.toFixed(5)},${this.canvas.width}x${this.canvas.height},${this.states.join('')},${this.pics.size},${[...this.pics.values()].filter(Boolean).length},${stage},${ARMIES.map((_, i) => this.layerRank(i)).join('')},${this.calm()},${this.pics.has('ui/war-table/legend-flame.webp') && !!this.pics.get('ui/war-table/legend-flame.webp')}`;
    const slid = !lc || Math.abs(lc.x - cam.x) * cam.s > this.vw * LAYER_MARGIN * 0.85 || Math.abs(lc.y - cam.y) * cam.s > this.vh * LAYER_MARGIN * 0.85;
    if (layerKey !== this.layerKey || slid) {
      const lw = Math.round(this.canvas.width * (1 + 2 * LAYER_MARGIN));
      const lh = Math.round(this.canvas.height * (1 + 2 * LAYER_MARGIN));
      const L = (this.layer ??= canvasOf(lw, lh));
      if (L.width !== lw || L.height !== lh) [L.width, L.height] = [lw, lh];
      const lg = L.getContext('2d')!;
      lg.setTransform(1, 0, 0, 1, 0, 0);
      lg.clearRect(0, 0, L.width, L.height);
      lg.setTransform(k, 0, 0, k, this.res * ((this.vw * (1 + 2 * LAYER_MARGIN)) / 2 - cam.x * cam.s), this.res * ((this.vh * (1 + 2 * LAYER_MARGIN)) / 2 - cam.y * cam.s));
      // (the pieces past the view's edge are wanted too: the whole layer)
      gather((x, y, r) => Math.abs(x - cam.x) < (this.vw * (0.5 + LAYER_MARGIN)) / cam.s + r && y - cam.y < (this.vh * (0.5 + LAYER_MARGIN)) / cam.s + r * 0.5 && cam.y - y < (this.vh * (0.5 + LAYER_MARGIN)) / cam.s + r * 1.5);
      this.layerCam = { ...cam };
      const main = this.g;
      this.g = lg;
      items.sort((p, q) => p.y - q.y);
      for (const it of items) it.d();
      this.g = main;
      this.layerKey = layerKey;
      this.layerDraws++;
    }
    // (the layer slid to where the camera is now, on whole device px so the pieces stay crisp)
    const at = this.layerCam!;
    const dx = Math.round(-this.res * this.vw * LAYER_MARGIN + this.res * (at.x - cam.x) * cam.s);
    const dy = Math.round(-this.res * this.vh * LAYER_MARGIN + this.res * (at.y - cam.y) * cam.s);
    // (only the part of the layer on the screen is copied)
    const L = this.layer!;
    const sx = Math.max(0, -dx);
    const sy = Math.max(0, -dy);
    const sw = Math.min(L.width - sx, this.canvas.width - Math.max(0, dx));
    const sh = Math.min(L.height - sy, this.canvas.height - Math.max(0, dy));
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (sw > 0 && sh > 0) g.drawImage(L, sx, sy, sw, sh, sx + dx, sy + dy, sw, sh);
    g.restore();
    // (WAR-TABLE-RANKS: over the pieces, the flames before each legend's rim and its embers, the silver and gold sheens, the gold
    //  glints, and a rank-up's moment)
    this.rankLife(seen);
    // (the candles' flames and the light they throw, flickering)
    for (const [x, y, ph] of lit) this.candleLight(x, y, ph);
    // (HERO-FIELD: the bundle's seal glows while the board has something to do)
    this.sealLight(seen);
    // (the words, at the screen's own size: a beaten or met army's name and stars under its plinth, once zoomed in enough to read)
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    if (cam.s >= 0.55) this.labels(m);
  }

  /** A candle's flame and the light it throws, flickering (its body is drawn with the pieces). */
  private candleLight(x: number, y: number, phase: number): void {
    const P = TABLE_PIECES.candle;
    const k = CANDLE_W / P.base;
    const tx = x + (P.tip![0] - P.foot[0]) * k;
    const ty = y + (P.tip![1] - P.foot[1]) * k;
    const f = flicker(this.now, phase, this.reduced);
    const g = this.g;
    // (the light it throws on the table and the map's edge, then its flame)
    const pool = g.createRadialGradient(tx, ty + 40, 0, tx, ty + 40, 260 * f);
    pool.addColorStop(0, 'rgba(255,190,100,.32)');
    pool.addColorStop(1, 'rgba(255,190,100,0)');
    g.fillStyle = pool;
    g.fillRect(tx - 270, ty - 230, 540, 540);
    g.save();
    g.translate(tx, ty);
    g.scale(1, f);
    const flame = g.createRadialGradient(0, -4, 0, 0, -4, 12);
    flame.addColorStop(0, 'rgba(255,250,220,1)');
    flame.addColorStop(0.5, 'rgba(255,190,80,.9)');
    flame.addColorStop(1, 'rgba(255,120,30,0)');
    g.fillStyle = flame;
    g.beginPath();
    g.ellipse(0, -6, 6, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
  }

  /* ------------------------------------------------------------ WAR-TABLE-RANKS */

  /** The base the pieces' layer shows for an army: its rank, or the one before while its rank-up's moment has yet to finish. */
  private layerRank(i: number): BaseRank | null {
    const mo = this.moments.find((o) => o.i === i);
    return mo ? mo.from : (this.ranks[i] ?? null);
  }
  /** A point of an army's painted piece (its picture's px) on the table (world px), as the piece stands at its camp. */
  private pieceAt(i: number, px: number, py: number): [number, number] {
    const p = TABLE_PIECES[`army-${ARMIES[i].id}`];
    const k = PIECE_W / p.base;
    const [x, y] = this.camps[i];
    return [x + (px - p.foot[0]) * k, y + (py - p.foot[1]) * k];
  }
  /** An army's plinth in a metal: the side faces' picture laid over the piece (`shown`, 0..1: how much of it, from the bottom up, for a
   *  rank-up's wash). */
  private drawMetal(i: number, r: BaseRank, shown = 1): void {
    const id = ARMIES[i].id;
    const p = TABLE_PIECES[`army-${id}`];
    const im = this.piece(`${id}-${metalOf(r)}`);
    if (!im || !p.metal || shown <= 0) return;
    const k = PIECE_W / p.base;
    const [x, y] = this.pieceAt(i, p.metal[0], p.metal[1]);
    if (shown >= 1) {
      this.g.drawImage(im, x, y, im.width * k, im.height * k);
      return;
    }
    const cut = im.height * (1 - shown);
    this.g.drawImage(im, 0, cut, im.width, im.height - cut, x, y + cut * k, im.width * k, (im.height - cut) * k);
  }
  /** An army's star pips along its plinth's front: one a star, lit for each won. */
  private drawPips(i: number, got: number): void {
    const p = TABLE_PIECES[`army-${ARMIES[i].id}`];
    const line = p.pips;
    if (!line) return;
    const k = PIECE_W / p.base;
    const g = this.g;
    // (the line's length, so the pips are spaced evenly along it)
    const seg = line.slice(1).map((q, j) => Math.hypot(q[0] - line[j][0], q[1] - line[j][1]));
    const total = seg.reduce((a, b) => a + b, 0);
    const r = 4.4 * k;
    for (let n = 0; n < ARMY_STARS; n++) {
      let d = ((n + 0.5) / ARMY_STARS) * total;
      let j = 0;
      while (j < seg.length - 1 && d > seg[j]) d -= seg[j++];
      const f = seg[j] ? d / seg[j] : 0;
      const [x, y] = this.pieceAt(i, line[j][0] + (line[j + 1][0] - line[j][0]) * f, line[j][1] + (line[j + 1][1] - line[j][1]) * f);
      g.fillStyle = 'rgba(22,12,4,.72)';
      g.beginPath();
      g.arc(x, y, r * 1.3, 0, Math.PI * 2);
      g.fill();
      star(g, x, y, r, n < got ? '#ffd970' : 'rgba(140,118,90,.55)', n < got ? '#7a5210' : null);
    }
  }
  /** How far a legend's flame has caught (0..1): out while its rank-up waits, catching through its moment. */
  private ignite(i: number): number {
    const mo = this.moments.find((o) => o.i === i);
    if (!mo) return this.ranks[i] === 'legend' ? 1 : 0;
    if (mo.t0 === null) return mo.from === 'legend' ? 1 : 0;
    const t = rankMoment(this.now - mo.t0, this.reduced);
    // (the last star won: the flame gutters out as the piece cracks)
    if (mo.to === 'fallen') return mo.from === 'legend' ? t.gutter : 0;
    return mo.to === 'legend' ? t.ignite : mo.from === 'legend' ? 1 : 0;
  }
  /** A defeated army's piece, every star won: broken on its gold base, the figure and plaque gone ashen grey and cracked, leaning a
   *  little where it was knocked (`f`: how far through its fall, 0..1), and a dagger planted beside it once it is still. A stand-in until
   *  the owner's painted toppled pieces land: `fallen-<army>` in the art, once packed (`tools/war-table/pack.py`), is drawn in its place. */
  private drawFallen(i: number, f: number, paint = f >= 1 ? 1 : 0): void {
    const id = ARMIES[i].id;
    const [x, y] = this.camps[i];
    const P = TABLE_PIECES;
    const g = this.g;
    // (ART-WIRE-5: the owner's toppled piece, once packed: a topple ends on it, crossfading from the cracking, falling piece (`paint`, how
    //  much of the painting shows, 0..1))
    const painted = P[`fallen-${id}`];
    const pim = painted && paint > 0 ? this.piece(`fallen-${id}`) : null;
    const was = g.globalAlpha;
    if (painted && pim && paint < 1) g.globalAlpha = was * (1 - paint);
    if (!(painted && pim && paint >= 1)) {
      const p = P[`army-${id}`];
      const im = this.piece(`army-${id}`);
      const metal = this.piece(`${id}-gold`);
      if (im && p.rim) {
        const ash = this.ashen(id, im);
        const k = PIECE_W / p.base;
        // (it leans over about its plinth's lower left corner, as if knocked)
        const px = p.rim[0] - p.rim[2];
        const py = p.foot[1];
        const [wx, wy] = this.pieceAt(i, px, py);
        g.save();
        g.translate(wx, wy + 3 * f);
        g.rotate(-FALL_LEAN * f);
        g.scale(k, k);
        g.translate(-px, -py);
        // (the painting turning to ash as it falls; its gold base stays gold)
        if (f < 1) g.drawImage(im, 0, 0);
        if (f > 0) {
          g.globalAlpha = Math.min(1, f);
          g.drawImage(ash, 0, 0);
          g.globalAlpha = 1;
        }
        if (metal && p.metal) g.drawImage(metal, p.metal[0], p.metal[1]);
        // (cracks: through the plinth's side and up the plaque and the figure, dark with a pale lip, spreading as it goes)
        if (f > 0.2) {
          const a = Math.min(1, (f - 0.2) / 0.5);
          const [cx, front, rx] = p.rim;
          const cracks: [number, number][][] = [
            [[cx - rx * 0.1, front - 6], [cx - rx * 0.02, front + 14], [cx - rx * 0.14, front + 30], [cx - rx * 0.04, front + 52], [cx - rx * 0.12, front + 66]],
            [[cx + rx * 0.45, front - 2], [cx + rx * 0.38, front + 22], [cx + rx * 0.5, front + 38]],
            [[cx - rx * 0.55, front - 150], [cx - rx * 0.47, front - 120], [cx - rx * 0.58, front - 86], [cx - rx * 0.5, front - 56], [cx - rx * 0.56, front - 30]],
            [[cx + rx * 0.3, front - 210], [cx + rx * 0.24, front - 170], [cx + rx * 0.33, front - 140], [cx + rx * 0.27, front - 100]],
          ];
          g.lineJoin = 'round';
          for (const [w, col, dy] of [[4.5, `rgba(255,236,190,${(0.3 * a).toFixed(3)})`, 1.5], [3, `rgba(20,10,4,${(0.9 * a).toFixed(3)})`, 0]] as const) {
            g.strokeStyle = col;
            g.lineWidth = w;
            for (const c of cracks) {
              g.beginPath();
              const n = Math.max(2, Math.ceil(c.length * a));
              c.slice(0, n).forEach(([cx2, cy2], m) => (m ? g.lineTo(cx2, cy2 + dy) : g.moveTo(cx2, cy2 + dy)));
              g.stroke();
            }
          }
        }
        g.restore();
      }
    }
    g.globalAlpha = was;
    if (painted && pim) {
      g.globalAlpha = was * Math.min(1, paint);
      this.stand(pim, x, y, PIECE_W, painted);
      g.globalAlpha = was;
    }
    // (the dagger planted by it, the army's end)
    const dagger = f >= 1 ? this.piece('dagger') : null;
    if (dagger) this.stand(dagger, x + PIECE_W * 0.55, y + 10, 58, P.dagger);
  }
  /** A piece's painting gone ashen (greyed, darkened, cooled), made once an army and kept. */
  private ashes = new Map<string, HTMLCanvasElement>();
  private ashen(id: string, im: Pic): HTMLCanvasElement {
    let c = this.ashes.get(id);
    if (c) return c;
    c = canvasOf(im.width, im.height);
    const q = c.getContext('2d')!;
    q.drawImage(im, 0, 0);
    q.globalCompositeOperation = 'saturation';
    q.fillStyle = 'rgb(128,128,128)';
    q.fillRect(0, 0, c.width, c.height);
    q.globalCompositeOperation = 'multiply';
    q.fillStyle = 'rgb(150,148,152)';
    q.fillRect(0, 0, c.width, c.height);
    q.globalCompositeOperation = 'destination-in';
    q.drawImage(im, 0, 0);
    this.ashes.set(id, c);
    return c;
  }
  /** A legend's ghostly flame round its plinth's rim: `back` the glow on the map under it and the flames behind the rim (drawn under the
   *  pieces), `front` those before it and the embers rising (drawn over them). Looks only; still with motion reduced. */
  private legendFlame(i: number, side: 'back' | 'front'): void {
    const p = TABLE_PIECES[`army-${ARMIES[i].id}`];
    const sheet = this.piece('legend-flame');
    const on = this.ignite(i);
    if (!p.rim || on <= 0) return;
    const k = PIECE_W / p.base;
    const rx = p.rim[2] * k;
    const ry = rx * (FLAME.ring.ry / FLAME.ring.rx);
    const [x, front] = this.pieceAt(i, p.rim[0], p.rim[1]);
    const y = front - ry;
    const g = this.g;
    const slow = this.calm() ? 1 : 1 + 0.12 * Math.sin(this.now / 900 + i);
    g.save();
    g.globalAlpha = on;
    if (side === 'back') {
      // (a soft pale-blue pool of light on the map round the plinth)
      this.soft('150,200,255', x, front + ry * 0.6, rx * 1.3 * slow, rx * 0.66 * slow, 0.42);
    }
    if (sheet) {
      // (the flame is packed with its light as its cover (`tools/blender-fx/ranks/pack.py`): laid down plainly, it brightens what is under
      //  it and never lays a grey film over the wood; a plain blend is far cheaper on a phone than an added one)
      const f = rx / FLAME.ring.rx;
      const frame = this.calm() ? 0 : Math.floor(this.now / FLAME.ms + i * 5) % FLAME.frames;
      const c = FLAME.cell;
      // (only the row's painted part of the cell is copied: most of a cell is empty, and a phone pays for every pixel laid down)
      const [x0, y0, x1, y1] = FLAME.box[side === 'back' ? 0 : 1];
      g.drawImage(sheet, frame * c + x0, (side === 'back' ? 0 : c) + y0, x1 - x0, y1 - y0, x - (FLAME.ring.x - x0) * f, y - (FLAME.ring.y - y0) * f, (x1 - x0) * f, (y1 - y0) * f);
    }
    if (side === 'front' && !this.still()) {
      // (faint embers drifting up off the rim, each on its own slow rise)
      g.globalCompositeOperation = 'lighter';
      for (let n = 0; n < 7; n++) {
        const every = 2600 + n * 310;
        const t = ((this.now + n * 577 + i * 911) % every) / every;
        const a = (n / 7) * Math.PI * 2 + i;
        const ex = x + Math.cos(a) * rx * 0.85 + Math.sin(t * 6 + n) * 6;
        const ey = y + Math.sin(a) * ry * 0.85 - t * rx * 1.3;
        g.fillStyle = `rgba(200,230,255,${(Math.sin(t * Math.PI) * 0.75).toFixed(3)})`;
        g.beginPath();
        g.arc(ex, ey, 2.2 * (1 - t * 0.5), 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
  }
  /** Over the pieces, each frame: the legends' front flames and embers, the silver and gold sheens, the gold glints, and the rank-up
   *  moments (a flash, the new metal washing up the plinth, the chime; the legend's flame catching). Only what is in view. */
  private rankLife(seen: (x: number, y: number, reach: number) => boolean): void {
    const g = this.g;
    // (a moment begins once the table is on show with nothing over it: the next waiting one, its chime, and its base noted as shown)
    const mo = this.moments[0];
    // (its army out of view (a second rank-up after the first): the camera glides to it first)
    if (mo && mo.t0 === null && !this.glide && this.cam && !this.pointers.size) {
      const [x, y] = this.camps[mo.i];
      const c = this.cam;
      const off = Math.abs(x - c.x) * c.s > this.vw * 0.3 || Math.abs(y - PIECE_W * 0.45 - c.y) * c.s > this.vh * 0.3;
      if (off) this.glide = { from: { ...c }, to: clampCam({ x, y: y - PIECE_W * 0.45, s: Math.max(c.s, 0.9) }, this.vw, this.vh), t0: this.now };
    }
    if (mo && mo.t0 === null && !this.glide && this.root.offsetParent && !document.getElementById('armyPage')) {
      mo.t0 = this.now;
      // (a chime for a new metal or the flame; for the fall, the flame's hiss going out and the crash as the piece lands)
      if (mo.to === 'fallen') playAll([{ cue: 'crackle', gain: 0.5 }, { cue: 'deathStone', delay: this.reduced ? 0 : 1300 }]);
      else play(mo.to === 'legend' ? 'setChime3' : 'setChime2');
      this.shown[ARMIES[mo.i].id] = mo.to;
      writeShown(this.shown);
    }
    ARMIES.forEach((_, i) => {
      const [x, y] = this.camps[i];
      const r = this.ranks[i];
      if (!r || !seen(x, y, PIECE_W * 1.2)) return;
      const shown = this.layerRank(i);
      // (the flames before the rim are faint: drawn once zoomed in enough to see them)
      if ((r === 'legend' || shown === 'legend') && this.cam!.s >= 0.6 && !this.flameInLayer(i)) this.legendFlame(i, 'front');
      if (shown === 'silver' || shown === 'gold' || shown === 'legend') this.sheen(i, shown);
      if (shown === 'gold' || shown === 'legend') this.glints(i);
      if (shown === 'fallen') this.smoke(i);
    });
    // (the moment playing: its flash, and the new metal washing up over the old)
    // (a piece waiting to topple stands as it was until its moment begins)
    if (mo && mo.to === 'fallen' && mo.t0 === null) this.drawFallen(mo.i, 0);
    if (mo && mo.t0 !== null) {
      const t = rankMoment(this.now - mo.t0, this.reduced);
      if (mo.to === 'fallen') {
        // (the last star won: the flame gutters out (`legendFlame` reads it), the piece cracks and falls, the dust puffs where it lands)
        // (the owner's toppled painting fading in as the dust rises; at once with motion reduced)
        this.drawFallen(mo.i, Math.max(0, Math.min(1, t.fall)), this.reduced ? 1 : t.dust);
        if (t.dust > 0) this.dust(mo.i, t.dust);
      } else if (metalOf(mo.to) !== metalOf(mo.from)) this.drawMetal(mo.i, mo.to, t.wash);
      if (t.flash > 0 && mo.to !== 'fallen') {
        const [x, y] = this.camps[mo.i];
        const cy = y - PIECE_W * 0.45;
        g.save();
        g.globalCompositeOperation = 'lighter';
        const fl = g.createRadialGradient(x, cy, 0, x, cy, PIECE_W * 0.95);
        const tint = mo.to === 'legend' ? '200,230,255' : mo.to === 'gold' ? '255,224,140' : mo.to === 'silver' ? '226,234,250' : '255,190,140';
        fl.addColorStop(0, `rgba(${tint},${(0.85 * t.flash).toFixed(3)})`);
        fl.addColorStop(1, `rgba(${tint},0)`);
        g.fillStyle = fl;
        g.fillRect(x - PIECE_W, cy - PIECE_W, PIECE_W * 2, PIECE_W * 2);
        g.restore();
      }
      if (t.done) {
        this.moments.shift();
        this.layerKey = '';
      }
    }
  }
  /** The bases' life held still: with motion reduced, or on the battery saver or the automatic cool mode (COOL-RUN: a phone running
   *  hot or low), the legend's flame stands on one frame and its glow does not breathe. */
  private calm(): boolean {
    return this.reduced || saverOn();
  }
  /** A legend's flame standing still (calm, no moment of its own playing): laid in the pieces' layer once, not drawn each frame. */
  private flameInLayer(i: number): boolean {
    return this.calm() && this.ranks[i] === 'legend' && !this.moments.some((o) => o.i === i);
  }
  /** And the small life (embers, smoke, sheens, glints) left out: when calm, and while a finger moves the map. */
  private still(): boolean {
    return this.calm() || this.pointers.size > 0;
  }
  /** A soft round light or puff of a colour ("r,g,b"), `rx` by `ry` round a point, at a strength: a dot made once a colour and laid
   *  down scaled (far cheaper on a phone than a gradient made and filled each frame). */
  private dots = new Map<string, HTMLCanvasElement>();
  private soft(rgb: string, x: number, y: number, rx: number, ry: number, alpha: number): void {
    if (alpha <= 0.004 || rx <= 0 || ry <= 0) return;
    let d = this.dots.get(rgb);
    if (!d) {
      d = canvasOf(64, 64);
      const q = d.getContext('2d')!;
      const grad = q.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${rgb},1)`);
      grad.addColorStop(0.55, `rgba(${rgb},.4)`);
      grad.addColorStop(1, `rgba(${rgb},0)`);
      q.fillStyle = grad;
      q.fillRect(0, 0, 64, 64);
      this.dots.set(rgb, d);
    }
    const g = this.g;
    const was = g.globalAlpha;
    g.globalAlpha = was * Math.min(1, alpha);
    g.drawImage(d, x - rx, y - ry, rx * 2, ry * 2);
    g.globalAlpha = was;
  }
  /** A wisp of smoke curling up off a fallen piece; none with motion reduced. */
  private smoke(i: number): void {
    if (this.still()) return;
    const [x, y] = this.camps[i];
    for (let n = 0; n < 5; n++) {
      const every = 3400 + n * 260;
      const t = ((this.now + n * 700 + i * 433) % every) / every;
      const sx = x - PIECE_W * 0.12 + Math.sin(t * 4 + n) * 10 + t * 26;
      const sy = y - 46 - t * 120;
      const r = 10 + t * 26;
      this.soft('104,98,92', sx, sy, r, r, Math.sin(t * Math.PI) * 0.3);
    }
  }
  /** Dust puffing up where a toppling piece lands (`d`: 0..1 through the puff). */
  private dust(i: number, d: number): void {
    const [x, y] = this.camps[i];
    for (let n = 0; n < 9; n++) {
      const a = (n / 9) * Math.PI * 2;
      const dx = x - PIECE_W * 0.1 + Math.cos(a) * (40 + d * 110);
      const dy = y - 10 + Math.sin(a) * (12 + d * 34) - d * 26;
      const r = 14 + d * 26;
      this.soft('196,176,138', dx, dy, r, r, (1 - d) * 0.6);
    }
  }
  /** A slow band of light sweeping across a silver or gold plinth now and then. */
  private sheen(i: number, r: BaseRank): void {
    const at = sheenAt(this.now, (i * 0.37) % 1, this.still());
    const id = ARMIES[i].id;
    const p = TABLE_PIECES[`army-${id}`];
    const im = at === null ? null : this.piece(`${id}-${metalOf(r)}`);
    if (at === null || !im || !p.metal) return;
    const pad = (this.sheenPad ??= canvasOf(im.width, im.height));
    if (pad.width !== im.width || pad.height !== im.height) [pad.width, pad.height] = [im.width, im.height];
    const q = pad.getContext('2d')!;
    q.globalCompositeOperation = 'source-over';
    q.clearRect(0, 0, pad.width, pad.height);
    q.drawImage(im, 0, 0);
    q.globalCompositeOperation = 'source-in';
    const bx = (-0.25 + 1.5 * at) * im.width;
    const band = q.createLinearGradient(bx - im.width * 0.12, 0, bx + im.width * 0.12, im.height * 0.4);
    band.addColorStop(0, 'rgba(255,255,255,0)');
    band.addColorStop(0.5, r === 'silver' ? 'rgba(255,255,255,.85)' : 'rgba(255,240,190,.8)');
    band.addColorStop(1, 'rgba(255,255,255,0)');
    q.fillStyle = band;
    q.fillRect(0, 0, pad.width, pad.height);
    const k = PIECE_W / p.base;
    const [x, y] = this.pieceAt(i, p.metal[0], p.metal[1]);
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.globalAlpha = 0.7;
    g.drawImage(pad, x, y, im.width * k, im.height * k);
    g.restore();
  }
  /** A few gold glints twinkling round a gold plinth. */
  private glints(i: number): void {
    const p = TABLE_PIECES[`army-${ARMIES[i].id}`];
    if (!p.rim) return;
    const [cx, front, rx] = p.rim;
    const spots: [number, number][] = [[cx - rx * 0.92, front - 8], [cx + rx * 0.62, front + 26], [cx - rx * 0.35, front + 40], [cx + rx * 0.96, front - 4]];
    const g = this.g;
    g.save();
    g.globalCompositeOperation = 'lighter';
    spots.forEach(([px, py], n) => {
      const s = glintAt(this.now, i * 4 + n, this.still());
      if (s <= 0) return;
      const [x, y] = this.pieceAt(i, px, py);
      const r = 11 * s;
      g.fillStyle = `rgba(255,236,170,${(0.9 * s).toFixed(3)})`;
      g.beginPath();
      g.moveTo(x, y - r);
      g.quadraticCurveTo(x, y, x + r * 0.7, y);
      g.quadraticCurveTo(x, y, x, y + r);
      g.quadraticCurveTo(x, y, x - r * 0.7, y);
      g.quadraticCurveTo(x, y, x, y - r);
      g.fill();
      this.soft('255,240,190', x, y, r * 0.9, r * 0.9, 0.6 * s);
    });
    g.restore();
  }

  /* ------------------------------------------------------------ HERO-FIELD: the quest board's bundle */

  /** The quest board's bundle: the owner's painted bundle of notes, its seal wearing a "!" while the board has something to do; a bundle
   *  drawn in code stands in until it has loaded. */
  private drawBundle(l: Laid): void {
    const g = this.g;
    const painted = this.pic('ui/war-table/quest-bundle.webp');
    if (painted) {
      const a = QUEST_ART['quest-bundle'];
      const pw = BUNDLE_W * (a.w / 230);
      const ph = pw * (a.h / a.w);
      g.drawImage(painted, l.x - pw / 2, l.y - ph / 2, pw, ph);
      if (this.boardLit) {
        const [sx, sy] = this.bundleSeal(l);
        drawMark(g, sx, sy, 12, 'new');
      }
      return;
    }
    // (the stand-in: three plain papers fanned, tied with twine, a seal on the top one)
    for (const [dx, dy, tilt] of [[-14, 4, -0.22], [16, 2, 0.16], [0, -4, -0.03]] as const) this.drawPaper(l.x + dx, l.y + dy, tilt);
    g.save();
    g.translate(l.x, l.y);
    g.strokeStyle = '#7a5530';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(-BUNDLE_W / 2 + 4, 10);
    g.quadraticCurveTo(0, 18, BUNDLE_W / 2 - 4, 6);
    g.stroke();
    g.strokeStyle = 'rgba(255,230,190,.35)';
    g.lineWidth = 1;
    g.stroke();
    drawSeal(g, 0, 14, 16, this.boardLit ? 'new' : 'going');
    g.restore();
  }

  /** One plain parchment paper of the stand-in bundle, a little ragged, a corner turned down, lines of ink too small to read. */
  private drawPaper(x: number, y: number, tilt: number): void {
    const g = this.g;
    const w = PAPER_W;
    const h = PAPER_H;
    g.save();
    g.translate(x, y);
    g.rotate(tilt);
    // (its shadow, down and to the right, as the candles light it)
    g.fillStyle = 'rgba(40,22,8,.35)';
    g.fillRect(-w / 2 + 5, -h / 2 + 6, w, h);
    const paper = g.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2);
    paper.addColorStop(0, '#f1e2bf');
    paper.addColorStop(1, '#d9c194');
    g.fillStyle = paper;
    g.beginPath();
    g.moveTo(-w / 2, -h / 2 + 2);
    g.lineTo(w / 2 - 2, -h / 2);
    g.lineTo(w / 2, h / 2 - 16);
    g.lineTo(w / 2 - 16, h / 2);
    g.lineTo(-w / 2 + 2, h / 2 - 1);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(110,72,30,.55)';
    g.lineWidth = 1.5;
    g.stroke();
    g.fillStyle = '#bfa06a';
    g.beginPath();
    g.moveTo(w / 2, h / 2 - 16);
    g.lineTo(w / 2 - 16, h / 2);
    g.lineTo(w / 2 - 14, h / 2 - 14);
    g.closePath();
    g.fill();
    g.strokeStyle = 'rgba(70,45,20,.55)';
    g.lineWidth = 2;
    for (let r = 0; r < 5; r++) {
      const ly = -h / 2 + 22 + r * 10;
      g.beginPath();
      g.moveTo(-w / 2 + 10, ly);
      g.lineTo(w / 2 - 12 - ((r * 7) % 18), ly + (r % 2 ? 1 : -1));
      g.stroke();
    }
    g.restore();
  }

  /** The glow over the bundle's seal while the board has something to do: drawn each frame over the pieces' layer. */
  private sealLight(seen: (x: number, y: number, reach: number) => boolean): void {
    const l = this.bundle;
    const k = l ? bundleGlow(this.now, this.boardLit, this.reduced) : 0;
    if (!l || !k || !seen(l.x, l.y + l.h / 2, Math.max(l.w, l.h))) return;
    const g = this.g;
    const [x, y] = this.bundleSeal(l);
    const seal = this.pics.get('ui/war-table/quest-bundle.webp') ? 13 : 16;
    g.save();
    // (a warm halo round the seal, never smaller than about 26 px on the screen so it reads with the map zoomed out, and a gold ring)
    const r = Math.max(seal * 2.6, 26 / this.cam!.s) * (0.9 + 0.1 * k);
    const glow = g.createRadialGradient(x, y, seal * 0.8, x, y, r);
    glow.addColorStop(0, `rgba(255,170,60,${0.62 * k})`);
    glow.addColorStop(1, 'rgba(255,170,60,0)');
    g.globalCompositeOperation = 'source-over';
    g.fillStyle = glow;
    // (a ring: the seal itself is left as it is)
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.arc(x, y, seal, 0, Math.PI * 2, true);
    g.fill();
    g.strokeStyle = `rgba(255,214,120,${0.8 * k})`;
    g.lineWidth = Math.max(2.5, 2.5 / this.cam!.s);
    g.beginPath();
    g.arc(x, y, seal + 3 + 2 * k, 0, Math.PI * 2);
    g.stroke();
    g.restore();
  }

  /** Where the bundle's seal is (world px): the painted one's, or the stand-in's. */
  private bundleSeal(l: Laid): [number, number] {
    if (!this.pics.get('ui/war-table/quest-bundle.webp')) return [l.x, l.y + 14];
    const a = QUEST_ART['quest-bundle'];
    const k = (BUNDLE_W * (a.w / 230)) / a.w;
    return [l.x + (a.seal![0] - a.w / 2) * k, l.y + (a.seal![1] - a.h / 2) * k];
  }

  /** For the tools: what quest pieces lie on the map, where on the view (px): the quest board's bundle alone (WAR-TABLE-NOTES). */
  notesOnScreen(): { kind: 'board'; id: string; at: [number, number] }[] {
    const l = this.bundle;
    if (!this.cam || !l) return [];
    return [{ kind: 'board', id: 'board', at: [(l.x - this.cam.x) * this.cam.s + this.vw / 2, (l.y - this.cam.y) * this.cam.s + this.vh / 2] }];
  }

  private labels(m: Meta): void {
    const cam = this.cam!;
    const g = this.g;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    ARMIES.forEach((a, i) => {
      const st = this.states[i];
      const [x, y] = this.camps[i];
      const sx = (x - cam.x) * cam.s + this.vw / 2;
      const sy = (y - cam.y) * cam.s + this.vh / 2 + 16;
      if (sx < -80 || sx > this.vw + 80 || sy < -40 || sy > this.vh + 40) return;
      const text = st === 'unmet' ? 'Unknown army' : a.name;
      const sub = st === 'unmet' ? '' : `★ ${armyStars(m, a).got}/${ARMY_STARS}`;
      g.font = '600 12px Georgia, serif';
      const tw = Math.max(g.measureText(text).width, 40) + 16;
      g.fillStyle = st === 'unmet' ? 'rgba(40,36,30,.78)' : 'rgba(34,24,14,.88)';
      g.strokeStyle = st === 'next' ? '#ffd27a' : st === 'beaten' ? '#9fb98a' : '#b89a62';
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect?.(sx - tw / 2, sy - 9, tw, sub ? 30 : 18, 4);
      g.fill();
      g.stroke();
      g.fillStyle = st === 'unmet' ? '#cfc6b4' : '#f6e2b0';
      g.fillText(text, sx, sy);
      if (sub) {
        g.font = '11px Georgia, serif';
        g.fillStyle = st === 'beaten' ? '#c9e3b3' : '#ffd98a';
        g.fillText(sub, sx, sy + 13);
      }
    });
  }

  /** The keep's stage, as the Castle's map shows it (KEEP-MAP 3). */
  private keepStage(m: Meta): number {
    // (a keep the map has no render for falls back to the first)
    const s = keepLookOf(castleRank(m), castleTopRank());
    return KEEP_ART[`keep-${s}`] ? s : 0;
  }
}

/** A five-pointed star (a star pip), filled, with an outline when one is given. */
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, line: string | null): void {
  g.beginPath();
  for (let n = 0; n < 10; n++) {
    const a = -Math.PI / 2 + (n * Math.PI) / 5;
    const d = n % 2 ? r * 0.45 : r;
    if (n) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fillStyle = fill;
  g.fill();
  if (line) {
    g.strokeStyle = line;
    g.lineWidth = r * 0.22;
    g.stroke();
  }
}

/** A red wax seal pressed with a cross, and on it a gold "!" while the board has something to do. */
function drawSeal(g: CanvasRenderingContext2D, x: number, y: number, r: number, state: SealMark): void {
  g.save();
  g.fillStyle = 'rgba(40,10,6,.35)';
  g.beginPath();
  g.arc(x + 2, y + 3, r, 0, Math.PI * 2);
  g.fill();
  const wax = g.createRadialGradient(x - r * 0.35, y - r * 0.35, 1, x, y, r);
  wax.addColorStop(0, '#e0594a');
  wax.addColorStop(0.6, '#a5221b');
  wax.addColorStop(1, '#6a120e');
  g.fillStyle = wax;
  g.beginPath();
  for (let k = 0; k < 12; k++) {
    const a = (k / 12) * Math.PI * 2;
    const d = r * (k % 2 ? 0.92 : 1);
    if (k) g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    else g.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath();
  g.fill();
  g.strokeStyle = 'rgba(70,10,6,.6)';
  g.lineWidth = 1.2;
  g.beginPath();
  g.arc(x, y, r * 0.66, 0, Math.PI * 2);
  g.stroke();
  drawMark(g, x, y, r, state, true);
  g.restore();
}

/** What a seal wears: a "!" while the board has something to do, else (the stand-in's own seal) a small pressed diamond. */
type SealMark = 'new' | 'going';

/** The paper size of the stand-in bundle's notes (world px). */
const PAPER_W = 74;
const PAPER_H = 84;

/** The mark pressed on a seal: a gold "!" while the board has something to do, a small diamond otherwise (on the stand-in seal only: the
 *  painted seal has its own emblem). */
function drawMark(g: CanvasRenderingContext2D, x: number, y: number, r: number, state: SealMark, plain = false): void {
  if (state === 'going' && !plain) return;
  g.save();
  g.strokeStyle = '#ffd36a';
  g.fillStyle = '#ffd36a';
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.shadowColor = 'rgba(40,6,2,.9)';
  g.shadowBlur = 3;
  g.lineWidth = Math.max(1.6, r * 0.2);
  g.beginPath();
  if (state === 'new') {
    g.moveTo(x, y - r * 0.45);
    g.lineTo(x, y + r * 0.12);
    g.stroke();
    g.beginPath();
    g.arc(x, y + r * 0.38, g.lineWidth * 0.6, 0, Math.PI * 2);
    g.fill();
  } else {
    g.fillStyle = 'rgba(70,10,6,.55)';
    g.moveTo(x, y - r * 0.32);
    g.lineTo(x + r * 0.26, y);
    g.lineTo(x, y + r * 0.32);
    g.lineTo(x - r * 0.26, y);
    g.closePath();
    g.fill();
  }
  g.restore();
}
