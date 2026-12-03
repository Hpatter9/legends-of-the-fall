// WAR-TABLE: the Armies page as a campaign map lying on a war-room table (docs/notes/war-table.md). One canvas: the oak table and the
// parchment map on it (its lands inked round each army's camp, the roads from the keep, a compass, the sea at its sides; the lands of
// armies not yet met under a wash of fog), and the table miniatures standing on it: the keep at the centre (the KEEP-MAP keep at the
// castle's stage, on a round plinth), each army's plinth with its keepsake on the plaque (a brass question mark for an army not met), a
// dagger by each army beaten, the next army's glow, candles flickering at the edge. It pans with a finger, pinches and wheels to zoom;
// a tap on a camp (or the keep) calls the page's hook. Looks only: it reads the meta and changes nothing.
//
// The table, the map and its lands are drawn here as plain stand-ins until the painting lands (docs/notes/war-table-art-prompts.md);
// the pieces are the Blender stand-ins (tools/war-table/blender/build.py), each replaced by its painting under the same name.

import type { Meta } from './sim/meta';
import { ARMIES, armyCleared, armyStars, armyUnlocked, bossOf, landsOf } from './sim/armies';
import { ARMY_STARS } from './sim/tiers';
import { BUILDING_IDS, ROOM_BUILDING_IDS, chapelLevel, maxLevel, siteLevel } from './sim/castle';
import { keepLookOf } from './sim/keepMap';
import { TROPHY_ART } from './trophyArt';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { loadImage } from './render/loadImage';
import { canvasOf } from './render/smallRig';
import { TABLE_PIECES } from './warTableArtData';
import { KEEP_ART } from './keepMapArtData';
import {
  KEEP_AT, KEEP_W, MAP, PIECE_W, TABLE, campAt, campStates, clampCam, flicker, homeCam, mapFps, mapRes, nextGlow, roadOf, tapAt,
  zoomLimits, type Cam, type CampState,
} from './warTableRules';

export interface TableHooks {
  /** An army whose camp the camera opens on, in place of the next army's (WAR-TABLE-BACK: back from its War Council). */
  centre?: string;
  /** A camp was tapped: the army's page (by the army's id). */
  camp(id: string): void;
  /** The keep was tapped: the Castle. */
  keep(): void;
}

/** A land's ink and wash on the stand-in map: its colour, and the little marks a mapmaker would draw for it. */
const LAND_INK: Record<string, { wash: string; mark: 'tent' | 'peak' | 'cross' | 'arch' | 'grass' | 'tree' | 'pine' | 'reed' | 'column' | 'snow' | 'volcano' | 'dune' | 'gate' | 'anvil' | 'gem' }> = {
  warcamp: { wash: 'rgba(150,90,50,.20)', mark: 'tent' },
  highlands: { wash: 'rgba(110,100,80,.20)', mark: 'peak' },
  graveyard: { wash: 'rgba(80,90,90,.22)', mark: 'cross' },
  dungeon: { wash: 'rgba(70,60,70,.22)', mark: 'arch' },
  plains: { wash: 'rgba(150,150,70,.18)', mark: 'grass' },
  autumn: { wash: 'rgba(180,110,40,.20)', mark: 'tree' },
  forest: { wash: 'rgba(60,110,60,.22)', mark: 'pine' },
  swamp: { wash: 'rgba(80,110,80,.22)', mark: 'reed' },
  temple: { wash: 'rgba(170,150,100,.20)', mark: 'column' },
  ruins: { wash: 'rgba(130,120,100,.20)', mark: 'column' },
  snow: { wash: 'rgba(170,190,210,.26)', mark: 'snow' },
  volcano: { wash: 'rgba(170,60,30,.22)', mark: 'volcano' },
  desert: { wash: 'rgba(200,160,80,.22)', mark: 'dune' },
  shrine: { wash: 'rgba(170,70,60,.18)', mark: 'gate' },
  forge: { wash: 'rgba(100,80,60,.22)', mark: 'anvil' },
  crystal: { wash: 'rgba(120,120,190,.20)', mark: 'gem' },
};

/** A deterministic scatter (the same map every visit). */
function scatter(seed: number) {
  let s = seed >>> 0;
  return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
}

export class WarTableView {
  readonly root = document.createElement('div');
  private canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private meta: Meta | null = null;
  private camps = ARMIES.map((_, i) => campAt(i));
  private states: CampState[] = [];
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
  private pics = new Map<string, HTMLImageElement | null>();
  /** Each army's plinth with its keepsake painted on its plaque, made once its pictures have loaded. */
  private plinths = new Map<string, HTMLCanvasElement>();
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

  private pic(url: string): HTMLImageElement | null {
    if (!this.pics.has(url)) {
      this.pics.set(url, null);
      void loadImage(url).then(
        (im) => {
          this.pics.set(url, im);
          this.plinths.clear();
          this.draw();
        },
        () => undefined,
      );
    }
    return this.pics.get(url) ?? null;
  }
  private piece(name: string): HTMLImageElement | null {
    return this.pic(`ui/war-table/${name}.webp`);
  }

  /** An army's plinth with its keepsake on the plaque's face (made once its pictures are in). */
  private plinthOf(id: string, boss: string): HTMLCanvasElement | HTMLImageElement | null {
    const made = this.plinths.get(id);
    if (made) return made;
    const base = this.piece('plinth');
    if (!base) return null;
    const trophy = this.pic(TROPHY_ART[boss] ?? TROPHY_ART.locked);
    if (!trophy) return base;
    const info = TABLE_PIECES.plinth;
    const c = canvasOf(base.width, base.height);
    const g = c.getContext('2d')!;
    g.drawImage(base, 0, 0);
    const [[x0, y0], [x1], , [, y3]] = info.face!;
    const fw = x1 - x0;
    const fh = y3 - y0;
    // (the keepsake fitted in the face, a little inset, with a dark ink border as if painted on)
    const k = Math.min((fw - 10) / trophy.width, (fh - 8) / trophy.height);
    const w = trophy.width * k;
    const h = trophy.height * k;
    g.drawImage(trophy, x0 + (fw - w) / 2, y0 + (fh - h) / 2, w, h);
    g.strokeStyle = 'rgba(40,25,10,.55)';
    g.lineWidth = 2;
    g.strokeRect(x0 + 3, y0 + 3, fw - 6, fh - 6);
    this.plinths.set(id, c);
    return c;
  }

  /* ------------------------------------------------------------ drawing */

  /** The table and the map, painted once a state (which lands are met, which roads are drawn). */
  private paintBase(): void {
    const c = (this.base ??= canvasOf(TABLE.w, TABLE.h));
    const g = c.getContext('2d')!;
    const r = scatter(11);
    // (the oak table: dark planks with their grain)
    g.fillStyle = '#2a1a0f';
    g.fillRect(0, 0, TABLE.w, TABLE.h);
    for (let x = 0; x < TABLE.w; x += 150) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,36,20,.55)' : 'rgba(36,22,12,.55)';
      g.fillRect(x, 0, 148, TABLE.h);
      g.strokeStyle = 'rgba(15,8,4,.8)';
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, TABLE.h);
      g.stroke();
      for (let i = 0; i < 26; i++) {
        g.strokeStyle = `rgba(${r() < 0.5 ? '90,60,35' : '20,12,6'},${0.15 + r() * 0.2})`;
        g.lineWidth = 1 + r() * 2;
        const gx = x + 8 + r() * 134;
        g.beginPath();
        g.moveTo(gx, 0);
        for (let y = 0; y <= TABLE.h; y += 200) g.lineTo(gx + Math.sin(y / 300 + i) * 6, y);
        g.stroke();
      }
    }
    // (the map's shadow on the table, then the parchment: warm, blotched, its edges darkened and a little ragged)
    g.save();
    g.shadowColor = 'rgba(0,0,0,.7)';
    g.shadowBlur = 40;
    g.shadowOffsetY = 12;
    g.fillStyle = '#d9c49a';
    g.beginPath();
    const edge = (x: number, y: number) => [x + (r() - 0.5) * 8, y + (r() - 0.5) * 8] as const;
    g.moveTo(...edge(MAP.x, MAP.y));
    for (let x = MAP.x; x <= MAP.x + MAP.w; x += 40) g.lineTo(...edge(x, MAP.y));
    for (let y = MAP.y; y <= MAP.y + MAP.h; y += 40) g.lineTo(...edge(MAP.x + MAP.w, y));
    for (let x = MAP.x + MAP.w; x >= MAP.x; x -= 40) g.lineTo(...edge(x, MAP.y + MAP.h));
    for (let y = MAP.y + MAP.h; y >= MAP.y; y -= 40) g.lineTo(...edge(MAP.x, y));
    g.closePath();
    g.fill();
    g.restore();
    g.save();
    g.clip();
    for (let i = 0; i < 90; i++) {
      const x = MAP.x + r() * MAP.w;
      const y = MAP.y + r() * MAP.h;
      const rad = 40 + r() * 160;
      const bl = g.createRadialGradient(x, y, 0, x, y, rad);
      bl.addColorStop(0, `rgba(${r() < 0.5 ? '150,110,60' : '240,225,190'},${0.08 + r() * 0.1})`);
      bl.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = bl;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // (the sea at the map's sides: a grey-blue wash with ink waves)
    for (const side of [0, 1]) {
      const x0 = side ? MAP.x + MAP.w - 120 : MAP.x;
      const sea = g.createLinearGradient(side ? x0 : x0 + 120, 0, side ? x0 + 120 : x0, 0);
      sea.addColorStop(0, 'rgba(90,110,120,0)');
      sea.addColorStop(1, 'rgba(90,110,120,.35)');
      g.fillStyle = sea;
      g.fillRect(x0, MAP.y, 120, MAP.h);
      g.strokeStyle = 'rgba(50,60,70,.45)';
      g.lineWidth = 2;
      for (let y = MAP.y + 30; y < MAP.y + MAP.h; y += 46 + r() * 20) {
        const wx = side ? MAP.x + MAP.w - 30 - r() * 70 : MAP.x + 20 + r() * 70;
        g.beginPath();
        g.arc(wx, y, 8, Math.PI * 1.1, Math.PI * 1.9);
        g.arc(wx + 16, y, 8, Math.PI * 1.1, Math.PI * 1.9);
        g.stroke();
      }
    }
    // (each army's land round its camp: a wash of its colour and the marks of its land; under fog until met)
    ARMIES.forEach((a, i) => {
      const [cx, cy] = this.camps[i];
      const lands = landsOf(a);
      const rr = scatter(100 + i * 7);
      lands.forEach((land, k) => {
        const ink = LAND_INK[land] ?? LAND_INK.plains;
        const ox = cx + (k ? 70 : -50);
        const oy = cy + (k ? -40 : 30);
        const wash = g.createRadialGradient(ox, oy, 20, ox, oy, 230);
        wash.addColorStop(0, ink.wash);
        wash.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = wash;
        g.fillRect(ox - 230, oy - 230, 460, 460);
        for (let n = 0; n < 11; n++) {
          const ang = rr() * Math.PI * 2;
          const d = 70 + rr() * 140;
          this.mark(g, ink.mark, ox + Math.cos(ang) * d, oy + Math.sin(ang) * d * 0.85, 0.8 + rr() * 0.5);
        }
      });
    });
    // (the roads: an ink line from the keep to each camp met, dashed where it nears the camp)
    g.lineCap = 'round';
    ARMIES.forEach((_, i) => {
      if (this.states[i] === 'unmet') return;
      const road = roadOf(this.camps[i], i);
      g.strokeStyle = 'rgba(60,35,15,.75)';
      g.lineWidth = 4;
      g.setLineDash([16, 10]);
      g.beginPath();
      g.moveTo(...road.from);
      g.quadraticCurveTo(...road.via, ...road.to);
      g.stroke();
      g.setLineDash([]);
    });
    // (fog over the lands not met: a pale, cloudy wash)
    ARMIES.forEach((_, i) => {
      if (this.states[i] !== 'unmet') return;
      const [cx, cy] = this.camps[i];
      const rr = scatter(300 + i);
      for (let n = 0; n < 14; n++) {
        const x = cx + (rr() - 0.5) * 340;
        const y = cy + (rr() - 0.5) * 300;
        const rad = 90 + rr() * 90;
        const fog = g.createRadialGradient(x, y, 0, x, y, rad);
        fog.addColorStop(0, 'rgba(236,228,210,.55)');
        fog.addColorStop(1, 'rgba(236,228,210,0)');
        g.fillStyle = fog;
        g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      }
    });
    // (the compass rose, low on the left)
    this.compass(g, MAP.x + 210, MAP.y + MAP.h - 200, 95);
    // (age: a darkened, burnt edge all round)
    const vg = g.createRadialGradient(KEEP_AT[0], KEEP_AT[1], MAP.w * 0.45, KEEP_AT[0], KEEP_AT[1], MAP.h * 0.62);
    vg.addColorStop(0, 'rgba(90,55,20,0)');
    vg.addColorStop(1, 'rgba(90,55,20,.38)');
    g.fillStyle = vg;
    g.fillRect(MAP.x, MAP.y, MAP.w, MAP.h);
    g.restore();
    g.strokeStyle = 'rgba(70,40,15,.6)';
    g.lineWidth = 3;
    g.strokeRect(MAP.x + 24, MAP.y + 24, MAP.w - 48, MAP.h - 48);
  }

  /** A mapmaker's mark for a land, in ink. */
  private mark(g: CanvasRenderingContext2D, kind: string, x: number, y: number, k: number): void {
    g.save();
    g.translate(x, y);
    g.scale(k, k);
    g.strokeStyle = 'rgba(55,35,18,.75)';
    g.fillStyle = 'rgba(55,35,18,.18)';
    g.lineWidth = 2;
    g.lineJoin = 'round';
    g.beginPath();
    switch (kind) {
      case 'tent': g.moveTo(-12, 8); g.lineTo(0, -12); g.lineTo(12, 8); g.closePath(); g.moveTo(0, -12); g.lineTo(0, -18); break;
      case 'peak': g.moveTo(-18, 10); g.lineTo(-4, -14); g.lineTo(4, -2); g.lineTo(10, -10); g.lineTo(20, 10); break;
      case 'cross': g.moveTo(0, -14); g.lineTo(0, 10); g.moveTo(-7, -6); g.lineTo(7, -6); break;
      case 'arch': g.moveTo(-10, 10); g.lineTo(-10, -2); g.arc(0, -2, 10, Math.PI, 0); g.lineTo(10, 10); break;
      case 'grass': for (const dx of [-8, 0, 8]) { g.moveTo(dx, 6); g.lineTo(dx + 3, -6); } break;
      case 'tree': g.arc(0, -6, 9, 0, Math.PI * 2); g.moveTo(0, 3); g.lineTo(0, 12); break;
      case 'pine': g.moveTo(-9, 8); g.lineTo(0, -14); g.lineTo(9, 8); g.closePath(); g.moveTo(0, 8); g.lineTo(0, 13); break;
      case 'reed': for (const dx of [-6, 0, 6]) { g.moveTo(dx, 8); g.quadraticCurveTo(dx + 2, -2, dx - 2, -12); } g.moveTo(-14, 10); g.lineTo(14, 10); break;
      case 'column': g.rect(-5, -12, 10, 22); g.moveTo(-9, -12); g.lineTo(9, -12); g.moveTo(-9, 10); g.lineTo(9, 10); break;
      case 'snow': g.moveTo(-18, 10); g.lineTo(0, -14); g.lineTo(18, 10); g.moveTo(-7, -4); g.lineTo(0, 0); g.lineTo(7, -4); break;
      case 'volcano': g.moveTo(-18, 10); g.lineTo(-6, -8); g.lineTo(6, -8); g.lineTo(18, 10); g.moveTo(0, -10); g.quadraticCurveTo(6, -18, 2, -26); break;
      case 'dune': g.moveTo(-18, 6); g.quadraticCurveTo(-6, -8, 4, 6); g.moveTo(0, 10); g.quadraticCurveTo(10, -2, 18, 10); break;
      case 'gate': g.moveTo(-12, 10); g.lineTo(-10, -10); g.moveTo(12, 10); g.lineTo(10, -10); g.moveTo(-16, -10); g.lineTo(16, -10); g.moveTo(-12, -4); g.lineTo(12, -4); break;
      case 'anvil': g.moveTo(-12, -4); g.lineTo(12, -4); g.lineTo(6, 2); g.lineTo(6, 8); g.lineTo(-6, 8); g.lineTo(-6, 2); g.closePath(); break;
      case 'gem': g.moveTo(0, -14); g.lineTo(9, -2); g.lineTo(0, 12); g.lineTo(-9, -2); g.closePath(); break;
    }
    g.fill();
    g.stroke();
    g.restore();
  }

  private compass(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
    g.save();
    g.translate(x, y);
    g.strokeStyle = 'rgba(60,35,15,.8)';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(0, 0, r, 0, Math.PI * 2);
    g.arc(0, 0, r * 0.82, 0, Math.PI * 2);
    g.stroke();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const long = i % 2 === 0;
      const len = long ? r * 0.95 : r * 0.55;
      g.fillStyle = i % 2 ? 'rgba(60,35,15,.35)' : i === 0 ? 'rgba(150,40,25,.85)' : 'rgba(60,35,15,.75)';
      g.beginPath();
      g.moveTo(Math.sin(a) * len, -Math.cos(a) * len);
      g.lineTo(Math.sin(a + 0.35) * r * 0.16, -Math.cos(a + 0.35) * r * 0.16);
      g.lineTo(0, 0);
      g.lineTo(Math.sin(a - 0.35) * r * 0.16, -Math.cos(a - 0.35) * r * 0.16);
      g.closePath();
      g.fill();
    }
    g.restore();
  }

  /** A piece drawn standing at a world point, `w` world px across (its picture's foot on the point). */
  private stand(im: CanvasImageSource & { width: number; height: number }, x: number, y: number, w: number, foot: [number, number], native: number): void {
    const k = w / native;
    this.g.drawImage(im, x - foot[0] * k, y - foot[1] * k, im.width * k, im.height * k);
  }

  draw(): void {
    const cam = this.cam;
    const m = this.meta;
    if (!cam || !this.vw || !m) return;
    this.frames++;
    const key = this.states.join(',');
    if (key !== this.baseKey || !this.base) {
      this.paintBase();
      this.baseKey = key;
    }
    const g = this.g;
    const k = this.res * cam.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#1a0f08';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(k, 0, 0, k, this.res * (this.vw / 2 - cam.x * cam.s), this.res * (this.vh / 2 - cam.y * cam.s));
    g.drawImage(this.base!, 0, 0);
    const P = TABLE_PIECES;
    const PL = P.plinth;
    // (the pieces, back to front)
    const items: { y: number; d: () => void }[] = [];
    const keepbase = this.piece('keepbase');
    const stage = this.keepStage(m);
    const keepPic = this.pic(`ui/keep-map/keep-${stage}.webp`);
    items.push({
      y: KEEP_AT[1],
      d: () => {
        if (keepbase) this.stand(keepbase, KEEP_AT[0], KEEP_AT[1], KEEP_W * 1.2, P.keepbase.foot, P.keepbase.w);
        if (keepPic) {
          // (the keep's render stands on the plinth's top, sized to it)
          const kw = KEEP_W * 0.72;
          const kh = (keepPic.height / keepPic.width) * kw;
          g.drawImage(keepPic, KEEP_AT[0] - kw / 2, KEEP_AT[1] - kh * 0.86, kw, kh);
        }
      },
    });
    ARMIES.forEach((a, i) => {
      const [x, y] = this.camps[i];
      const st = this.states[i];
      items.push({
        y,
        d: () => {
          if (st === 'next') {
            // (the next army glows: a warm pool of light under its plinth)
            const p = nextGlow(this.now, this.reduced);
            const rad = PIECE_W * 0.75 * p;
            const glow = g.createRadialGradient(x, y - 10, 0, x, y - 10, rad);
            glow.addColorStop(0, 'rgba(255,200,90,.65)');
            glow.addColorStop(1, 'rgba(255,200,90,0)');
            g.fillStyle = glow;
            g.beginPath();
            g.ellipse(x, y - 10, rad, rad * 0.62, 0, 0, Math.PI * 2);
            g.fill();
          }
          const im = st === 'unmet' ? this.piece('mystery') : this.plinthOf(a.id, bossOf(a));
          if (im) this.stand(im, x, y, PIECE_W, st === 'unmet' ? P.mystery.foot : PL.foot, st === 'unmet' ? P.mystery.w : PL.w);
          if (st === 'beaten') {
            const dg = this.piece('dagger');
            if (dg) this.stand(dg, x + PIECE_W * 0.42, y + 18, PIECE_W * 0.42, P.dagger.foot, P.dagger.w);
          }
        },
      });
    });
    // (the table's things at the map's edge: weights on its corners, a dagger pinning one, candles)
    const wt = this.piece('weight');
    for (const [x, y] of [[MAP.x + 10, MAP.y + 30], [MAP.x + 10, MAP.y + MAP.h - 10], [MAP.x + MAP.w - 10, MAP.y + MAP.h - 10]] as const)
      if (wt) items.push({ y, d: () => this.stand(wt, x, y, 90, P.weight.foot, P.weight.w) });
    const pin = this.piece('dagger');
    if (pin) items.push({ y: MAP.y + 40, d: () => this.stand(pin, MAP.x + MAP.w - 30, MAP.y + 40, 120, P.dagger.foot, P.dagger.w) });
    const candles: [number, number, number][] = [[80, 420, 0], [TABLE.w - 80, 1250, 2.1], [90, 1900, 4.2]];
    const cn = this.piece('candle');
    for (const [x, y, ph] of candles) if (cn) items.push({ y, d: () => this.candle(cn, x, y, ph) });
    items.sort((p, q) => p.y - q.y);
    for (const it of items) it.d();
    // (the words, at the screen's own size: a beaten or met army's name and stars under its plinth, once zoomed in enough to read)
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    if (cam.s >= 0.55) this.labels(m);
  }

  private candle(im: HTMLImageElement, x: number, y: number, phase: number): void {
    const P = TABLE_PIECES.candle;
    const w = 70;
    this.stand(im, x, y, w, P.foot, P.w);
    const k = w / P.w;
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
