import { landOf } from './sim/board';
// LONG-ROAD 2 (docs/notes/long-road-2.md): the Long Road's map on the road page. One canvas: a long parchment scroll with the road inked
// up it from the foot, each stretch a band of its land's wash with its army's war-table piece beside the road and its name lettered by it,
// a pin at every stage (the road walked inked dark, the road ahead dashed), a dagger at each mid-boss, a waystone at each stretch's end
// (lit and glowing once claimed, the next one beckoning, the rest dark), the player's place and best stage, and the road past the
// furthest stretch shown fading into fog. It pans with a finger, pinches and wheels to zoom, as the war table does; a tap on a mark calls
// the page's hook. Looks only: it reads the meta and changes nothing. Its rules are `roadMapRules.ts`; the owner's paintings drop in by
// file name as they land (`artUrl`), the war table's pieces standing in until then.

import type { Meta } from './sim/meta';
import { lastWaystone, roadOf, STRETCH, waystoneStage } from './sim/road';
import { prizeKey, prizeName, prizesAt } from './sim/roadPrizes';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { loadImage } from './render/loadImage';
import { mapFps, mapRes } from './keepMapRules';
import { TABLE_PIECES } from './warTableArtData';
import { pbUrl } from './paintedButton';
import {
  artUrl, bandWords, clampRoadCam, focusStage, homeRoadCam, LAND_INK, legBand, ROAD_MAP, roadLine, roadTap, roadZoom, shownLegs, stageAt, stageKind,
  stoneGlow, stoneState, worldH, type RoadArt, type RoadCam, type RoadHit,
} from './roadMapRules';
import { mapTick } from './render/sound';

/** The paintings landed (the build's list). */
const HAVE: readonly string[] = typeof __ROAD_ART__ !== 'undefined' ? __ROAD_ART__ : [];
/** Sizes on the map, world px: a waystone, a boss's pin, an army's piece (its plinth across), the player's medallion. */
const STONE_W = 120;
const BOSS_W = 78;
const ARMY_W = 170;
const YOU_W = 104;

export interface RoadMapHooks {
  /** A mark tapped (the page shows its line, and a lit waystone becomes the place to start from). */
  pick(hit: RoadHit | null): void;
}

export class RoadMapView {
  readonly root = document.createElement('div');
  private canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private pics = new Map<string, HTMLImageElement | null>();
  private cam: RoadCam | null = null;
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
  private gesture: { moved: boolean; x: number; y: number; cam: RoadCam; dist: number; mid: [number, number] } | null = null;
  private legs = 3;
  private paid = 0;
  private best = 0;
  private going: number | null = null;
  /** LONG-ROAD 2: the prizes given already (`roadPrizes.ts`). */
  private got: string[] = [];
  private prizeAt: [number, number, number][] = [];
  /** The waystone picked to start from (lit), drawn ringed. */
  picked: number | null = null;
  /** Frames drawn (for the tools). */
  frames = 0;

  constructor(m: Meta, going: number | null, private hooks: RoadMapHooks) {
    this.root.className = 'roadMap';
    this.canvas.className = 'roadMapCanvas';
    this.canvas.setAttribute('role', 'img');
    this.root.append(this.canvas);
    this.canvas.addEventListener('pointerdown', (e) => this.down(e));
    this.canvas.addEventListener('pointermove', (e) => this.move(e));
    this.canvas.addEventListener('pointerup', (e) => this.up(e));
    this.canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    this.canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
    const r = roadOf(m);
    this.paid = lastWaystone(m);
    this.best = r.best;
    this.got = r.got ?? [];
    this.going = going;
    this.legs = shownLegs(this.paid, this.best, going);
    this.canvas.setAttribute('aria-label', `The Long Road's map. ${this.paid ? `${this.paid} waystone${this.paid === 1 ? '' : 's'} lit` : 'No waystone lit yet'}${this.best ? `, best stage ${this.best}` : ''}. Tap a lit waystone to start from it.`);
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

  /** Where a stage's mark stands on the view, px from its top left (for the tools). */
  stageOnScreen(stage: number): [number, number] | null {
    if (!this.cam) return null;
    const [x, y] = stageAt(stage, this.legs);
    return [(x - this.cam.x) * this.cam.s + this.vw / 2, (y - this.cam.y) * this.cam.s + this.vh / 2];
  }
  /** The tools' look: the whole width at the foot, or back to the opening view, or a camera of their own. */
  view(how: 'home' | 'foot' | RoadCam): void {
    if (!this.vw) return;
    this.cam = how === 'home' ? this.openCam() : how === 'foot' ? clampRoadCam({ x: ROAD_MAP.w / 2, y: worldH(this.legs), s: 0 }, this.vw, this.vh, this.legs) : clampRoadCam(how, this.vw, this.vh, this.legs);
    this.draw();
  }

  private openCam(): RoadCam {
    return homeRoadCam(this.vw, this.vh, this.legs, focusStage(this.paid, this.going));
  }

  private loop(t: number): void {
    this.raf = 0;
    if (!this.running || document.hidden || !this.root.isConnected) return;
    this.raf = requestAnimationFrame((n) => this.loop(n));
    // (COOL-RUN: 30 frames a second at rest, 60 only while a finger moves the map; for reduced motion nothing breathes, so it draws only
    //  as it is moved)
    if (this.reduced && !this.pointers.size) return void (this.last = t);
    if (!this.gate.pass(t, mapFps(this.pointers.size > 0, saverOn()))) return;
    this.now += Math.max(0, Math.min(100, t - this.last));
    this.last = t;
    this.draw();
  }

  fit(): void {
    // (FIX-UI: its laid-out size, not its box on the screen: measured while its sheet was still growing into place, the map came out a
    // little small and left a bare strip at its right and its foot)
    const vw = this.root.clientWidth;
    const vh = this.root.clientHeight;
    if (!vw || !vh) return;
    const res = mapRes(window.devicePixelRatio || 1, saverOn());
    if (vw !== this.vw || vh !== this.vh || res !== this.res) {
      [this.vw, this.vh, this.res] = [vw, vh, res];
      this.canvas.width = Math.round(vw * res);
      this.canvas.height = Math.round(vh * res);
      this.canvas.style.width = `${vw}px`;
      this.canvas.style.height = `${vh}px`;
    }
    this.cam = this.cam ? clampRoadCam(this.cam, vw, vh, this.legs) : this.openCam();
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
    try {
      this.canvas.setPointerCapture?.(e.pointerId);
    } catch {
      // (a pointer the browser no longer holds: the gesture goes on without the capture)
    }
    this.pointers.set(e.pointerId, { x: this.local(e)[0], y: this.local(e)[1] });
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
    this.cam = clampRoadCam({ x: wx - (mid[0] - this.vw / 2) / s, y: wy - (mid[1] - this.vh / 2) / s, s }, this.vw, this.vh, this.legs);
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
    // (a plain wheel scrolls the road; a pinch on a trackpad, or the wheel with Ctrl, zooms)
    if (!e.ctrlKey) {
      this.cam = clampRoadCam({ ...this.cam, y: this.cam.y + e.deltaY / this.cam.s }, this.vw, this.vh, this.legs);
    } else {
      const s = Math.max(roadZoom(this.vw).min, this.cam.s * Math.exp(-e.deltaY / 200));
      this.cam = clampRoadCam({ x: wx - (x - this.vw / 2) / s, y: wy - (y - this.vh / 2) / s, s }, this.vw, this.vh, this.legs);
    }
    this.draw();
  }
  /** A tap at a view point: the mark under it, if any (the tools call it too). */
  tap(x: number, y: number): RoadHit | null {
    const hit = roadTap(this.toWorld(x, y), this.cam!.s, this.legs);
    if (hit) mapTick();
    if (hit?.kind === 'waystone' && stoneState(hit.n, this.paid) === 'lit') this.picked = hit.n;
    this.hooks.pick(hit);
    this.draw();
    return hit;
  }

  /* ------------------------------------------------------------ pictures */

  private pic(url: string | null): HTMLImageElement | null {
    if (!url) return null;
    if (!this.pics.has(url)) {
      this.pics.set(url, null);
      void loadImage(url).then(
        (im) => {
          this.pics.set(url, im);
          this.draw();
        },
        () => undefined,
      );
    }
    return this.pics.get(url) ?? null;
  }
  private art(name: RoadArt): HTMLImageElement | null {
    return this.pic(artUrl(name, HAVE));
  }
  /** Whether a part's own painting has landed (else its stand-in is drawn, with the stand-in's own touches). */
  private painted = (name: RoadArt): boolean => HAVE.includes(name);

  /* ------------------------------------------------------------ drawing */

  private draw(): void {
    const cam = this.cam;
    if (!cam || !this.vw) return;
    this.frames++;
    const g = this.g;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#2a1d12';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    const k = this.res * cam.s;
    g.setTransform(k, 0, 0, k, (this.vw / 2 - cam.x * cam.s) * this.res, (this.vh / 2 - cam.y * cam.s) * this.res);
    // (the world rows on the view, with a margin)
    const top = cam.y - this.vh / 2 / cam.s - 120;
    const foot = cam.y + this.vh / 2 / cam.s + 120;
    this.drawScroll(top, foot);
    for (let leg = 1; leg <= this.legs; leg++) {
      const b = legBand(leg, this.legs);
      if (b.y1 < top - ROAD_MAP.band * 0.2 || b.y0 > foot + ROAD_MAP.band * 0.2) continue;
      this.drawBand(b);
    }
    this.drawRoad();
    this.prizeAt = [];
    this.drawStages(top, foot);
    for (let leg = 1; leg <= this.legs; leg++) {
      const b = legBand(leg, this.legs);
      if (b.piece[1] < top || b.piece[1] - 260 > foot) continue;
      this.drawArmy(b);
    }
    this.drawPrizes();
    this.drawYou();
    this.drawFog();
  }

  /** The parchment: the scroll's painting (repeating up the road), else the war table's map turned each other time so its seams meet. */
  private drawScroll(top: number, foot: number): void {
    const g = this.g;
    const H = worldH(this.legs);
    const im = this.art('scroll');
    if (!im) {
      g.fillStyle = '#c9b48a';
      g.fillRect(0, 0, ROAD_MAP.w, H);
      return;
    }
    // (the stand-in map has a dark border painted round it: a little of each edge is cut so the tiles meet parchment to parchment)
    const cut = this.painted('scroll') ? 0 : 0.035;
    const sx = im.width * cut;
    const sw = im.width * (1 - cut * 2);
    const sh = im.height * (1 - cut * 2);
    const th = (ROAD_MAP.w / sw) * sh;
    const n0 = Math.max(0, Math.floor((H - foot) / th));
    const n1 = Math.ceil((H - Math.max(0, top)) / th);
    for (let n = n0; n <= n1; n++) {
      const y = H - (n + 1) * th;
      if (n % 2 && !this.painted('scroll')) {
        g.save();
        g.translate(0, y + th);
        g.scale(1, -1);
        g.drawImage(im, sx, im.height * cut, sw, sh, 0, 0, ROAD_MAP.w, th);
        g.restore();
      } else g.drawImage(im, sx, im.height * cut, sw, sh, 0, y, ROAD_MAP.w, th);
    }
    // (the stand-in map is the war table's, its own roads and camps painted on it: washed back to a faint parchment, so only the road
    //  and the lands laid here read)
    if (!this.painted('scroll')) {
      g.fillStyle = 'rgba(224,204,158,0.7)';
      g.fillRect(0, Math.max(0, top), ROAD_MAP.w, foot - top);
    }
    // (the stand-in's torn edges, dark at its sides; LONG-ROAD-ART: the painted scroll has its own burnt edges)
    if (!this.painted('scroll')) for (const [x0, x1] of [[0, 60], [ROAD_MAP.w, ROAD_MAP.w - 60]]) {
      const gr = g.createLinearGradient(x0, 0, x1, 0);
      gr.addColorStop(0, 'rgba(48,30,14,0.55)');
      gr.addColorStop(1, 'rgba(48,30,14,0)');
      g.fillStyle = gr;
      g.fillRect(Math.min(x0, x1), Math.max(0, top), 60, foot - top);
    }
  }

  /** A stretch's band: its land's wash laid soft at its edges, a dotted border at its top, its name lettered beside its army. */
  private drawBand(b: ReturnType<typeof legBand>): void {
    const g = this.g;
    const ink = LAND_INK[landOf(b.land)];
    const gr = g.createLinearGradient(0, b.y0, 0, b.y1);
    gr.addColorStop(0, `${ink}00`);
    gr.addColorStop(0.18, `${ink}5c`);
    gr.addColorStop(0.82, `${ink}5c`);
    gr.addColorStop(1, `${ink}00`);
    g.fillStyle = gr;
    g.fillRect(0, b.y0, ROAD_MAP.w, b.y1 - b.y0);
    // (the border between two stretches: a dotted ink line across)
    g.save();
    g.strokeStyle = 'rgba(60,38,18,0.45)';
    g.lineWidth = 3;
    g.setLineDash([4, 14]);
    g.beginPath();
    g.moveTo(40, b.y0);
    g.lineTo(ROAD_MAP.w - 40, b.y0);
    g.stroke();
    g.restore();
    // (its name, lettered in ink under its army's piece)
    g.save();
    g.textAlign = 'center';
    g.fillStyle = 'rgba(52,32,14,0.88)';
    g.font = 'italic 600 30px Georgia, serif';
    const [px, py] = b.piece;
    const words = bandWords(b).split(' · ');
    g.fillText(words[0], px, py + 46);
    g.font = 'italic 24px Georgia, serif';
    g.fillText(words.slice(1).join(' · '), px, py + 76);
    g.restore();
  }

  /** The road: walked (to the best stage) in dark ink, ahead dashed and paler. */
  private drawRoad(): void {
    const g = this.g;
    const line = roadLine(this.legs);
    const walkedT = this.best;
    const split = line.findIndex((_, i) => -0.8 + i * 0.25 > walkedT - 0.5);
    // (nothing walked yet: no dark ink at all)
    const cut = walkedT <= 0 ? 0 : split < 0 ? line.length : Math.max(1, split);
    const path = (pts: [number, number][]) => {
      g.beginPath();
      pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    };
    g.save();
    g.lineCap = 'round';
    g.lineJoin = 'round';
    // (a soft trodden earth under the ink)
    path(line);
    g.strokeStyle = 'rgba(120,86,48,0.28)';
    g.lineWidth = 34;
    g.stroke();
    if (cut < line.length) {
      path(line.slice(Math.max(0, cut - 1)));
      g.strokeStyle = 'rgba(70,46,22,0.62)';
      g.lineWidth = 6;
      g.setLineDash([18, 14]);
      g.stroke();
      g.setLineDash([]);
    }
    if (cut > 1) {
      path(line.slice(0, cut));
      g.strokeStyle = '#3a2410';
      g.lineWidth = 10;
      g.stroke();
    }
    g.restore();
  }

  /** The stages' marks: a pin at each fight, a dagger at each mid-boss, a waystone at each stretch's end. */
  private drawStages(top: number, foot: number): void {
    const g = this.g;
    const last = this.legs * STRETCH;
    for (let st = 1; st <= last; st++) {
      const [x, y] = stageAt(st, this.legs);
      if (y < top || y > foot + 100) continue;
      const kind = stageKind(st);
      const walked = st <= this.best;
      if (kind === 'fight') {
        const pin = this.painted('pin-stage') ? this.art('pin-stage') : null;
        if (pin) g.drawImage(pin, x - 22, y - 38, 44, 44);
        else {
          g.beginPath();
          g.arc(x, y, walked ? 9 : 7, 0, Math.PI * 2);
          g.fillStyle = walked ? '#3a2410' : '#e9dcbc';
          g.fill();
          g.lineWidth = 3;
          g.strokeStyle = '#3a2410';
          g.stroke();
        }
      } else if (kind === 'boss') this.drawBoss(st, x, y, walked);
      else this.drawStone(st / STRETCH, x, y);
    }
  }

  private drawBoss(st: number, x: number, y: number, beaten: boolean): void {
    const g = this.g;
    const im = this.art('pin-boss');
    g.save();
    g.globalAlpha = beaten ? 1 : 0.85;
    if (im && this.painted('pin-boss')) g.drawImage(im, x - BOSS_W / 2, y - BOSS_W * 0.85, BOSS_W, BOSS_W);
    else if (im) {
      // (the war table's dagger stuck in the road, its point at the stage)
      const p = TABLE_PIECES.dagger;
      const k = BOSS_W / p.base;
      g.drawImage(im, x - p.foot[0] * k, y - p.foot[1] * k, im.width * k, im.height * k);
    }
    // (a wax drop where it pins the road: red ahead, dark once beaten)
    g.beginPath();
    g.arc(x, y, 12, 0, Math.PI * 2);
    g.fillStyle = beaten ? '#4a1810' : '#a02818';
    g.fill();
    g.restore();
    void st;
  }

  private drawStone(n: number, x: number, y: number): void {
    const g = this.g;
    const state = stoneState(n, this.paid);
    const glow = stoneGlow(this.now, state, this.reduced);
    if (glow > 0) {
      const r = STONE_W * (state === 'lit' ? 1.05 : 0.85) * glow;
      const gr = g.createRadialGradient(x, y - 45, 4, x, y - 45, r);
      gr.addColorStop(0, state === 'lit' ? 'rgba(255,214,120,0.85)' : 'rgba(255,214,120,0.45)');
      gr.addColorStop(0.45, state === 'lit' ? 'rgba(255,170,60,0.32)' : 'rgba(255,170,60,0.16)');
      gr.addColorStop(1, 'rgba(255,150,40,0)');
      g.fillStyle = gr;
      g.fillRect(x - r, y - 45 - r, r * 2, r * 2);
    }
    const lit = state === 'lit';
    const own = this.painted(lit ? 'waystone-lit' : 'waystone-unlit');
    const im = own ? this.art(lit ? 'waystone-lit' : 'waystone-unlit') : null;
    g.save();
    if (im && own) g.drawImage(im, x - STONE_W * 0.45, y - STONE_W * 1.1, STONE_W * 0.9, STONE_W * 1.2);
    else this.drawStandingStone(x, y, state);
    g.restore();
    // (its number lettered under it, and a gold ring round the one picked to start from)
    g.save();
    g.textAlign = 'center';
    g.font = '700 26px Georgia, serif';
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(233,220,188,0.9)';
    const label = `${waystoneStage(n)}`;
    g.strokeText(label, x, y + 36);
    g.fillStyle = lit ? '#6a3a08' : '#3a2410';
    g.fillText(label, x, y + 36);
    // (LONG-ROAD 2: a prize still to win, lettered in gold under the stage; FIX-UI: drawn after the armies' pieces, `drawPrizes`, so a
    // piece standing by the stone never hides the prize's name)
    this.prizeAt.push([n, x, y]);
    if (this.picked === n && lit) {
      g.beginPath();
      g.arc(x, y - STONE_W * 0.45, STONE_W * 0.62, 0, Math.PI * 2);
      g.lineWidth = 6;
      g.strokeStyle = '#f3c75a';
      g.stroke();
    }
    g.restore();
  }

  /** The plates of the prizes still to win, over the stones and the armies' pieces. */
  private drawPrizes(): void {
    const g = this.g;
    g.save();
    g.textAlign = 'center';
    for (const [n, x, y] of this.prizeAt) {
      const prizes = prizesAt(n).filter((p) => !this.got.includes(prizeKey(p)));
      if (prizes.length) {
        // (on a small parchment plate under the stone, "Prize" over its name, so it reads over the road)
        g.font = 'italic 700 21px Georgia, serif';
        const name = prizes.map(prizeName).join(', ');
        const w = Math.max(g.measureText(name).width, 60) + 22;
        g.fillStyle = 'rgba(238,224,190,0.94)';
        g.strokeStyle = '#8a5a08';
        g.lineWidth = 2.5;
        g.beginPath();
        g.roundRect(x - w / 2, y + 44, w, 54, 8);
        g.fill();
        g.stroke();
        g.fillStyle = '#7a1e14';
        g.font = '700 16px Georgia, serif';
        g.fillText('PRIZE', x, y + 63);
        g.fillStyle = '#6a3a08';
        g.font = 'italic 700 21px Georgia, serif';
        g.fillText(name, x, y + 88);
      }
    }
    g.restore();
    this.prizeAt = [];
  }

  /** The waystone's stand-in until its painting lands: a plain carved standing stone, grey and cold, its runes glowing gold once lit. */
  private drawStandingStone(x: number, y: number, state: ReturnType<typeof stoneState>): void {
    const g = this.g;
    const w = STONE_W * 0.42;
    const h = STONE_W * 0.95;
    g.fillStyle = 'rgba(40,24,10,0.3)';
    g.beginPath();
    g.ellipse(x + 6, y + 2, w * 0.8, w * 0.26, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(x - w / 2, y);
    g.lineTo(x - w * 0.4, y - h * 0.82);
    g.quadraticCurveTo(x, y - h * 1.08, x + w * 0.4, y - h * 0.82);
    g.lineTo(x + w / 2, y);
    g.closePath();
    const gr = g.createLinearGradient(x - w / 2, 0, x + w / 2, 0);
    const lit = state === 'lit';
    gr.addColorStop(0, lit ? '#8d8270' : '#5e5a54');
    gr.addColorStop(0.55, lit ? '#b5a88c' : '#7a766e');
    gr.addColorStop(1, lit ? '#6a5e4c' : '#46433f');
    g.fillStyle = gr;
    g.fill();
    g.lineWidth = 4;
    g.strokeStyle = '#2a1d12';
    g.stroke();
    // (its runic band: three marks, gold and glowing once lit, cut dark until then)
    g.save();
    g.lineWidth = 5;
    g.lineCap = 'round';
    g.strokeStyle = lit ? '#ffd36a' : state === 'next' ? '#a8956a' : '#34302b';
    if (lit && !this.reduced) {
      g.shadowColor = '#ffb030';
      g.shadowBlur = 14;
    }
    for (let i = 0; i < 3; i++) {
      const ry = y - h * (0.28 + i * 0.18);
      g.beginPath();
      g.moveTo(x - w * 0.18, ry + 6);
      g.lineTo(x, ry - 6);
      g.lineTo(x + w * 0.18, ry + 6);
      g.stroke();
    }
    g.restore();
  }

  /** A stretch's army: its war-table piece standing beside the road. */
  private drawArmy(b: ReturnType<typeof legBand>): void {
    const name = `army-${b.army}`;
    const p = TABLE_PIECES[name];
    const im = this.pic(`ui/war-table/${name}.webp`);
    if (!im || !p) return;
    const k = ARMY_W / p.base;
    const [x, y] = b.piece;
    const g = this.g;
    // (its shadow on the parchment)
    g.save();
    g.fillStyle = 'rgba(40,24,10,0.28)';
    g.beginPath();
    g.ellipse(x + 8, y + 4, ARMY_W * 0.55, ARMY_W * 0.16, 0, 0, Math.PI * 2);
    g.fill();
    g.restore();
    g.drawImage(im, x - p.foot[0] * k, y - p.foot[1] * k, im.width * k, im.height * k);
  }

  /** The player's place (a run under way, else the stage the road starts from) and the best stage reached. */
  private drawYou(): void {
    const g = this.g;
    if (this.best > 0) {
      const [x, y] = stageAt(this.best, this.legs);
      // (a small ink flag at the best stage)
      g.save();
      g.strokeStyle = '#3a2410';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 18, y);
      g.lineTo(x + 18, y - 70);
      g.stroke();
      g.fillStyle = '#7a1e14';
      g.beginPath();
      g.moveTo(x + 18, y - 70);
      g.lineTo(x + 66, y - 58);
      g.lineTo(x + 18, y - 46);
      g.closePath();
      g.fill();
      g.font = 'italic 700 24px Georgia, serif';
      g.lineWidth = 6;
      g.strokeStyle = 'rgba(233,220,188,0.9)';
      g.strokeText(`Best ${this.best}`, x + 26, y - 78);
      g.fillStyle = '#3a2410';
      g.fillText(`Best ${this.best}`, x + 26, y - 78);
      g.restore();
    }
    const at = this.going ?? waystoneStage(this.picked ?? this.paid) + 1;
    const [x, y] = stageAt(at, this.legs);
    const bob = this.reduced ? 0 : Math.sin(this.now / 420) * 5;
    const own = this.painted('pin-you') ? this.art('pin-you') : null;
    const im = own ?? this.pic(pbUrl('continue'));
    if (!im) return;
    g.save();
    g.fillStyle = 'rgba(40,24,10,0.3)';
    g.beginPath();
    g.ellipse(x, y + 4, YOU_W * 0.32, YOU_W * 0.1, 0, 0, Math.PI * 2);
    g.fill();
    g.drawImage(im, x - YOU_W / 2, y - YOU_W - 8 + bob, YOU_W, YOU_W);
    g.font = '700 24px Georgia, serif';
    g.textAlign = 'center';
    g.lineWidth = 6;
    g.strokeStyle = 'rgba(233,220,188,0.92)';
    const word = this.going ? 'You' : 'Start';
    g.strokeText(word, x, y - YOU_W - 16 + bob);
    g.fillStyle = '#7a1e14';
    g.fillText(word, x, y - YOU_W - 16 + bob);
    g.restore();
  }

  /** The road past the furthest stretch shown, fading into fog, and a word that it goes on. */
  private drawFog(): void {
    const g = this.g;
    const last = legBand(this.legs, this.legs);
    const y1 = last.y0 + ROAD_MAP.band * 0.55;
    const gr = g.createLinearGradient(0, y1, 0, 0);
    gr.addColorStop(0, 'rgba(36,26,16,0)');
    gr.addColorStop(0.55, 'rgba(36,26,16,0.72)');
    gr.addColorStop(1, 'rgba(24,16,10,0.94)');
    g.fillStyle = gr;
    g.fillRect(0, 0, ROAD_MAP.w, y1);
    g.save();
    g.textAlign = 'center';
    g.font = 'italic 34px Georgia, serif';
    g.fillStyle = 'rgba(233,220,188,0.82)';
    g.fillText('The road goes on…', ROAD_MAP.w / 2, ROAD_MAP.pad * 0.55);
    g.restore();
  }
}
