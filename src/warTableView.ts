// WAR-TABLE: the Armies page as a campaign map lying on a war-room table (docs/notes/war-table.md). One canvas: the owner's painted oak
// table and parchment map on it (each army's lands painted round its camp; fine ink roads from the keep to the camps met; the lands of
// armies not yet met under a wash of fog), and the owner's painted table miniatures standing on it: the keep at the centre (the KEEP-MAP
// keep at the castle's stage, on its round plinth), each army's miniature (a brass question mark for an army not met), a crossed-out
// wax seal by each army beaten, the next army's glow, a dagger pinning the map's corner, weights on the others, candles flickering at
// the edge. It pans with a finger, pinches and wheels to zoom; a tap on a camp (or the keep) calls the page's hook. Looks only: it
// reads the meta and changes nothing. The paintings are packed by tools/war-table/pack.py (src/art/war-table/, src/warTableArtData.ts).

import type { Meta } from './sim/meta';
import { ARMIES, armyCleared, armyStars, armyUnlocked } from './sim/armies';
import { ARMY_STARS } from './sim/tiers';
import { BUILDING_IDS, ROOM_BUILDING_IDS, chapelLevel, maxLevel, siteLevel } from './sim/castle';
import { keepLookOf } from './sim/keepMap';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { loadImage } from './render/loadImage';
import { canvasOf } from './render/smallRig';
import { BASE_RES, TABLE_PIECES, type TablePiece } from './warTableArtData';
import { KEEP_ART } from './keepMapArtData';
import {
  KEEP_AT, KEEP_W, MAP, PIECE_W, TABLE, campAt, campStates, clampCam, flicker, homeCam, mapFps, mapRes, nextGlow, roadOf, tapAt,
  zoomLimits, type Cam, type CampState,
} from './warTableRules';

/** A candle's base across, world px. */
const CANDLE_W = 46;
/** How far past each edge of the screen the pieces' layer reaches, as a share of the screen. */
const LAYER_MARGIN = 0.4;

/** A picture the table draws: a loaded picture, or the canvas it was copied into. */
type Pic = HTMLImageElement | HTMLCanvasElement;

export interface TableHooks {
  /** An army whose camp the camera opens on, in place of the next army's (WAR-TABLE-BACK: back from its War Council). */
  centre?: string;
  /** A camp was tapped: the army's page (by the army's id). */
  camp(id: string): void;
  /** The keep was tapped: the Castle. */
  keep(): void;
}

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
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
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
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
  }

  /** The meta read afresh: each camp's state, the keep's stage. */
  update(m: Meta): void {
    this.meta = m;
    this.states = campStates(ARMIES.map((a) => armyUnlocked(m, a.id)), ARMIES.map((a) => armyCleared(m, a.id)));
    const met = ARMIES.filter((_, i) => this.states[i] !== 'unmet');
    this.canvas.setAttribute('aria-label', `The campaign map on the war table. ${met.length} of ${ARMIES.length} armies met. Tap an army's camp for its page.`);
    this.draw();
  }

  /** The army whose camp the camera opens on: the one asked for, else the one to fight next. */
  private focus(): [number, number] | null {
    const asked = ARMIES.findIndex((a) => a.id === this.hooks.centre);
    if (asked >= 0) return this.camps[asked];
    const i = this.states.indexOf('next');
    return i >= 0 ? this.camps[i] : null;
  }

  /** The tools' look: the whole table, or back to the opening view. */
  view(how: 'whole' | 'home' | { x: number; y: number; s: number }): void {
    if (!this.vw) return;
    this.cam = how === 'whole' ? clampCam({ x: TABLE.w / 2, y: TABLE.h / 2, s: 0 }, this.vw, this.vh) : how === 'home' ? homeCam(this.vw, this.vh, this.focus()) : clampCam(how, this.vw, this.vh);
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

  fit(): void {
    const r = this.root.getBoundingClientRect();
    const vw = Math.round(r.width);
    const vh = Math.round(r.height);
    if (!vw || !vh) return;
    const res = mapRes(window.devicePixelRatio || 1, saverOn());
    if (vw !== this.vw || vh !== this.vh || res !== this.res) {
      [this.vw, this.vh, this.res] = [vw, vh, res];
      this.canvas.width = Math.round(vw * res);
      this.canvas.height = Math.round(vh * res);
      this.canvas.style.width = `${vw}px`;
      this.canvas.style.height = `${vh}px`;
    }
    this.cam = this.cam ? clampCam(this.cam, vw, vh) : homeCam(vw, vh, this.focus());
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
    const hit = tapAt(this.toWorld(x, y), this.cam!.s, this.camps);
    if (hit?.kind === 'camp') this.hooks.camp(ARMIES[hit.i].id);
    else if (hit?.kind === 'keep') this.hooks.keep();
  }

  /* ------------------------------------------------------------ pictures */

  private pic(url: string): Pic | null {
    if (!this.pics.has(url)) {
      this.pics.set(url, null);
      void loadImage(url).then(
        (im) => {
          // (the table and the map are laid once on the base canvas: they stay pictures; every piece is drawn each frame: a canvas)
          if (/\/(table|map)\.webp$/.test(url)) this.pics.set(url, im);
          else {
            const c = canvasOf(im.width, im.height);
            c.getContext('2d')!.drawImage(im, 0, 0);
            this.pics.set(url, c);
          }
          this.draw();
        },
        () => undefined,
      );
    }
    return this.pics.get(url) ?? null;
  }
  private piece(name: string): Pic | null {
    return this.pic(`ui/war-table/${name}.webp`);
  }

  /* ------------------------------------------------------------ drawing */

  /** The table and the map, painted once a state (which roads are drawn, which lands are under fog) and once their paintings are in:
   *  the owner's oak table, the parchment map laid on it with its shadow, the ink roads from the keep to the camps met, and fog over the
   *  lands not met. On a canvas `BASE_RES` times the world's px, the paintings' own scale (`tools/war-table/pack.py`). */
  private paintBase(table: Pic | null, map: Pic | null): void {
    const c = (this.base ??= canvasOf(Math.round(TABLE.w * BASE_RES), Math.round(TABLE.h * BASE_RES)));
    const g = c.getContext('2d')!;
    g.setTransform(1, 0, 0, 1, 0, 0);
    if (table) g.drawImage(table, 0, 0, c.width, c.height);
    else {
      g.fillStyle = '#2a1a0f';
      g.fillRect(0, 0, c.width, c.height);
    }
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
    // (the roads: a fine ink line from the keep to each camp met, over the painted roads)
    g.lineCap = 'round';
    ARMIES.forEach((_, i) => {
      if (this.states[i] === 'unmet') return;
      const road = roadOf(this.camps[i], i);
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
      if (this.states[i] !== 'unmet') return;
      const [cx, cy] = this.camps[i];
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
  }

  /** A piece drawn standing at a world point, its base `w` world px across (its picture's foot on the point). */
  private stand(im: Pic, x: number, y: number, w: number, p: TablePiece): void {
    const k = w / p.base;
    this.g.drawImage(im, x - p.foot[0] * k, y - p.foot[1] * k, im.width * k, im.height * k);
  }

  draw(): void {
    const cam = this.cam;
    const m = this.meta;
    if (!cam || !this.vw || !m) return;
    this.frames++;
    const table = this.piece('table');
    const map = this.piece('map');
    const key = `${this.states.join(',')}|${table ? 1 : 0}${map ? 1 : 0}`;
    if (key !== this.baseKey || !this.base) {
      this.paintBase(table, map);
      this.baseKey = key;
    }
    const g = this.g;
    const k = this.res * cam.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1a0f08';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(k, 0, 0, k, this.res * (this.vw / 2 - cam.x * cam.s), this.res * (this.vh / 2 - cam.y * cam.s));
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
    const items: { y: number; d: () => void }[] = [];
    const keepbase = this.piece('keepbase');
    const stage = this.keepStage(m);
    const keepPic = this.pic(`ui/keep-map/keep-${stage}.webp`);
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
            // (the army's painted miniature, or the brass "?" while it is not met)
            const name = st === 'unmet' ? 'mystery' : `army-${a.id}`;
            const im = this.piece(name);
            if (im) this.stand(im, x, y, PIECE_W, P[name]);
            // (a beaten army: the general's crossed-out wax seal pressed on the map at its plinth's foot)
            if (st === 'beaten') {
              const seal = this.piece('seal');
              if (seal) this.stand(seal, x + PIECE_W * 0.5, y + 14, 58, P.seal);
            }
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
    };
    const lit = candles.filter(([x, y]) => cn && seen(x, y - 60, 300));
    // (the pieces stand still: they are drawn once into a layer reaching `LAYER_MARGIN` of a screen past each edge, and that layer is
    //  laid down each frame, slid with a pan; drawn again only when the view nears its edge, the zoom, the camps or the pictures
    //  change. A phone's frame is then the table, the glow, one layer, the flames and the words)
    const lc = this.layerCam;
    const layerKey = `${cam.s.toFixed(5)},${this.canvas.width}x${this.canvas.height},${this.states.join('')},${this.pics.size},${[...this.pics.values()].filter(Boolean).length},${stage}`;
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
    // (the candles' flames and the light they throw, flickering)
    for (const [x, y, ph] of lit) this.candleLight(x, y, ph);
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
    const sites = [...BUILDING_IDS, ...ROOM_BUILDING_IDS] as const;
    const rank = sites.reduce((n, id) => n + siteLevel(m.castle, id), 0) + chapelLevel(m);
    const most = [...sites, 'chapel' as const].reduce((n, id) => n + maxLevel(id), 0);
    // (a keep the map has no render for falls back to the first)
    const s = keepLookOf(rank, most);
    return KEEP_ART[`keep-${s}`] ? s : 0;
  }
}
