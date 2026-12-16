// HERO-FIELD (docs/notes/hero-field.md): the Heroes tab, in place of the Tavern. The owner: "an ethereal field with all the heroes
// lined up ... shadowed figures representing the heroes we don't have yet ... pan left or right and be zoomed ... 2 screens wide ... idle
// pose ... ethereal background animated ... clicking them would bring up the card."
//
// One canvas, a screen or more wide (`heroFieldRules.ts`): the owner's painted spirit plain with drifting motes, breathing light
// shafts, glowing runes and mist; every hero in the game on it. HERO-FIELD 2 (docs/notes/hero-field-2.md): the owned stand in two or
// three rows along its front, each playing its battle sheet's idle with its name and level under its feet (no plate behind the words);
// HERO-ROW (docs/notes/hero-row.md): each hero still locked is a stone statue on a plinth, in a distant crowd behind them all (where the
// shaded blobs stood), nearest to joining in front and in the middle, its plinth showing how far on it is; the field is as wide as the rows
// need, panned sideways. A tap on an owned hero opens its sheet, its gold chevron opens its next step, a tap on a statue opens its small
// card. When a hero joins, the next time the field is opened its statue cracks and the hero steps down and walks to its place in the rows,
// once (what was last shown is kept in the browser's storage, `STATUES_KEY`). The row of buttons
// is gone. Looks only: it reads the meta and changes nothing.
//
// Cheap on a phone (COOL-RUN): only heroes on the screen are drawn and move; the plain is drawn once and copied; the loop runs at 30 frames
// a second at rest and 60 only while a finger moves the field (30 on the saver), not at all while the page is hidden; a statue's stone and
// plinth and a plate are made once, a few a frame, as they first come into view. With reduced motion nothing moves: the field is drawn once a change.

import { MAX_RANK, heroRank, takenRank, type Meta } from './sim/meta';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { levelOfKind } from './sim/levels';
import { kindPower } from './sim/power';
import { markReady } from './sim/upgradesReady';
import { lookSheet } from './render/awakenLook';
import { gradeOfRank } from './render/tavernSpots';
import { idleBox, loadAwakenedSheets, loadSomeSheets, sheetInfo } from './render/sheets';
import { breath, idleFrameAt } from './render/calmIdleRules';
import { canvasOf } from './render/smallRig';
import { loadImage } from './render/loadImage';
import { FIELD_ART } from './heroFieldArtData';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import {
  boxOnScreen, seeded, chevronAt, clampCam, clumpField, paintingTiles, PLAIN_PX, PLINTH_H, PLINTH_W, plateWidth, fieldFps, fieldOrder, fieldRes, homeCam,
  onScreen, SKY_SHARE, statueBox, tapChevron, tapHero, tapStatue, type Cam, type Spot, type StatueSpot,
} from './heroFieldRules';
import { BURST, CLOSE_MS, CRACK_MS, GLIDE_MS, fragmentsOf, revealAt, revealsDue, STATUES_KEY, statueOrder, statueWords, type StatueWords } from './heroStatueRules';
import { secretFigure } from './secretView';
import { STATUE_ART } from './heroStatueArtData';
import { isMythic } from './sim/mythicRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

/** What the field's taps lead to (the page's own screens). HERO-FIELD 2: the row of buttons is gone (the owner, "they're not needed
 *  now"). */
export interface FieldHooks {
  /** An owned hero tapped: its sheet. */
  onPick(kind: string): void;
  /** A hero's gold chevron: its next step (a Rank up, or its talents). */
  onRise(kind: string): void;
  /** The Recruit tab (a statue's card, for a hero joined by its shards). */
  onRecruit?(): void;
}

/** An owned hero's name and level under its feet, at the screen's size (CSS px). */
const PLATE_H = 20;
/** The title's room (CSS px, as heroField.css lays it). */
const HEAD_PX = 40;
/** The veiled statue's size as it is kept (px): about twice the largest the crowd draws it, so it stays crisp pinched in. */
const VEILED_W = 72;
const VEILED_H = Math.round((VEILED_W * STATUE_ART.veiled.h) / STATUE_ART.veiled.w);
/** How many statues' stones, plinths or plates are made in one frame at most, so a first look never stops the page. */
const MAKE_PER_FRAME = 4;
/** The plain's motes and runes (world positions as shares of the field, made once). */
const MOTES = 46;
/** The plain's slow life (its shafts, mist and runes) is laid again a stripe a frame, in this many stripes: the whole field about four
 *  times a second at rest. */
const STRIPES = 8;
const RUNES = 14;

interface Hero {
  kind: string;
  owned: boolean;
  spot: Spot;
  ready: boolean;
  /** The sheet it is drawn from (its look at its rank). */
  sheet: string;
}

/** HERO-ROW: a locked hero's statue: its place in the crowd (`spot`, the plinth's foot), what it says, and, while the crowd closes up
 *  after a reveal, where it stood before (`from`). */
interface Statue {
  kind: string;
  spot: StatueSpot;
  words: StatueWords;
  from?: [number, number];
}

/** A reveal playing: the hero joined, the statue it stood as, when it began (the field's clock), the camera's x as it began, and the walk's
 *  length. */
interface Reveal {
  kind: string;
  statue: StatueSpot;
  start: number;
  /** The camera as the reveal began: it leans in on the statue (`REVEAL_ZOOM`) for the crack and eases back out as the hero walks down. */
  camX: number;
  camY: number;
  camS: number;
  dist: number;
  closed: boolean;
}

/** What the field last showed as statues (`STATUES_KEY`), or null on a first look or with no storage. */
function readStatues(): string[] | null {
  try {
    const v = localStorage.getItem(STATUES_KEY);
    return v ? (JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}
function writeStatues(kinds: readonly string[]): void {
  try {
    localStorage.setItem(STATUES_KEY, JSON.stringify(kinds));
  } catch {
    // (no storage: a reveal may not play, or play again; nothing else is lost)
  }
}
/** How near the camera leans in on a statue for its crack (the zoom; the field's own is 1 to 2.4). */
const REVEAL_ZOOM = 1.9;
const ease = (k: number) => (k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2);

export class HeroField {
  readonly root = el('div', 'hfRoot');
  /** The plain with its life, at the field's size, under the heroes: moved and scaled by the compositor (a CSS transform), never copied. */
  private back = el('canvas', 'hfBack');
  private canvas = el('canvas', 'hfCanvas');
  private g = this.canvas.getContext('2d')!;
  private count = el('small', 'hfCount');
  private meta: Meta | null = null;
  /** The owned heroes, strongest first, and one statue for each hero still locked (HERO-ROW part 2), nearest to joining first. */
  private heroes: Hero[] = [];
  private statues: Statue[] = [];
  /** The heroes still locked, by kind, in the statues' order. */
  private lockedKinds: string[] = [];
  /** HERO-ROW part 2: the reveals still to play (heroes joined since the statues were last shown), the one playing, and when the line's
   *  closing up began. */
  private due: string[] = [];
  private reveal: Reveal | null = null;
  private closeAt = 0;

  /** Where the page opens across the field: the strongest heroes' place. */
  private homeX = 0;
  private w = 0;
  private h = 0;
  private vw = 0;
  private vh = 0;
  private res = 1;
  private cam: Cam | null = null;
  private raf = 0;
  private active = false;
  private gate = new FrameGate();
  private now = 0;
  private last = 0;
  private dirty = true;
  private reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  private pointers = new Map<number, { x: number; y: number }>();
  private gesture: { moved: boolean; x: number; y: number; cam: Cam; dist: number; mid: [number, number] } | null = null;
  /** The plain, drawn once at the field's size (world px times `res`). */
  private plain: HTMLCanvasElement | null = null;
  private plainKey = '';
  /** The plain with its slow life laid on it, the part laid and when (`paintBack`); `backDraws` counts the layings (for the tools). */
  private backKey = '';
  private backCam = '';
  private backG: CanvasRenderingContext2D | null = null;
  /** The owner's painted plain (null until it has loaded: the stand-in drawn in code is shown meanwhile). */
  private painting: HTMLImageElement | null = null;
  /** HERO-ROW: the owner's paintings for the statues (`STATUE_ART`): the plinth, the stone (its pixels, laid over each statue) and the veiled
   *  statue; null until each has loaded, the stand-ins drawn in code meanwhile. */
  private plinthArt: HTMLImageElement | null = null;
  private stoneArt: ImageData | null = null;
  private veiledArt: HTMLImageElement | null = null;
  private veiledStatue: Pic | null = null;
  private stripe = 0;
  backDraws = 0;
  /** Each statue's stone picture (a hero's first idle frame turned to stone, or the one veiled figure every secret shares), by kind; and
   *  each plinth's face at its size on the screen. */
  private stones = new Map<string, { pic: Pic; box: { x: number; y: number; w: number; h: number } } | null>();
  private plinths = new Map<string, Pic>();

  /** Each owned hero's idle frames cut once into a strip of their own, cropped to the figure (`stripOf`): drawn from in place of its whole
   *  battle sheet, as a phone's graphics card holds a strip of a few hundred kilobytes far more readily than a dozen sheets of megabytes
   *  each (with the whole party on the screen it was swapping the sheets in and out every frame). Keyed by the sheet. */
  private strips = new Map<string, { pic: Pic; box: { x: number; y: number; w: number; h: number }; count: number } | null>();
  private plates = new Map<string, Pic>();
  private asked = new Set<string>();
  private motes: { x: number; y: number; r: number; sp: number; ph: number }[] = [];
  private runes: { x: number; y: number; k: number; ph: number }[] = [];
  /** For the tools: frames drawn, heroes drawn in the last frame. */
  frames = 0;
  drawn = 0;
  statuesDrawn = 0;

  constructor(private hooks: FieldHooks) {
    this.canvas.setAttribute('role', 'img');
    this.canvas.addEventListener('pointerdown', (e) => this.down(e));
    this.canvas.addEventListener('pointermove', (e) => this.move(e));
    this.canvas.addEventListener('pointerup', (e) => this.up(e));
    this.canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    this.canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    const head = el('header', 'hfHead');
    head.append(el('h2', '', 'The Hero Field'), this.count);
    this.back.setAttribute('aria-hidden', 'true');
    this.root.append(this.back, this.canvas, head);
    // (the motes and runes, laid the same each time: a small hash, no randomness)
    const hash = (i: number, s: number) => {
      const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    this.motes = Array.from({ length: MOTES }, (_, i) => ({ x: hash(i, 1), y: hash(i, 2), r: 0.8 + hash(i, 3) * 1.8, sp: 0.4 + hash(i, 4), ph: hash(i, 5) * Math.PI * 2 }));
    this.runes = Array.from({ length: RUNES }, (_, i) => ({ x: 0.04 + 0.92 * hash(i, 6), y: SKY_SHARE * 0.9 + (1 - SKY_SHARE) * 0.85 * hash(i, 7), k: Math.floor(hash(i, 8) * 6), ph: hash(i, 9) * Math.PI * 2 }));
    document.addEventListener('visibilitychange', () => this.kick());
    // (the owner's painting of the plain, laid as it loads in place of the stand-in)
    void loadImage('ui/hero-field/field.webp').then(
      (im) => {
        this.painting = im;
        this.plainKey = '';
        this.kick();
      },
      () => {},
    );
    // (HERO-ROW: the statues' paintings, each laid as it loads: the statues and plinths made so far are made again with it)
    const relay = () => {
      this.stones.clear();
      this.plinths.clear();
      this.kick();
    };
    void loadImage(STATUE_ART.plinth.url).then((im) => ((this.plinthArt = im), relay()), () => {});
    void loadImage(STATUE_ART.veiled.url).then((im) => ((this.veiledArt = im), (this.veiledStatue = null), relay()), () => {});
    void loadImage(STATUE_ART.stone.url).then(
      (im) => {
        const c = canvasOf(im.naturalWidth, im.naturalHeight);
        const g = c.getContext('2d', { willReadFrequently: true })!;
        g.drawImage(im, 0, 0);
        this.stoneArt = g.getImageData(0, 0, c.width, c.height);
        relay();
      },
      () => {},
    );
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
  }

  update(meta: Meta): void {
    this.meta = meta;
    const owned = new Set(ALL_HEROES.filter((k) => meta.unlocked.includes(k)));
    this.count.textContent = `${owned.size} of ${ALL_HEROES.length} heroes`;
    const order = fieldOrder(ALL_HEROES, owned, (k) => kindPower(meta, k)).filter((k) => owned.has(k));
    this.heroes = order.map((kind) => ({ kind, owned: true, spot: { x: 0, y: 0, fig: 0, row: 0, slot: 0 }, ready: markReady(meta, kind), sheet: UNITS[kind].sheet }));
    this.lockedKinds = statueOrder(meta, ALL_HEROES);
    // (HERO-ROW: the heroes joined since the statues were last shown are revealed, once, the next time the field is seen; on a first look
    //  there is nothing to reveal, and what is shown is noted)
    const shown = readStatues();
    const due = revealsDue(shown, owned).filter((k) => k !== this.reveal?.kind && !this.due.includes(k));
    if (!shown) writeStatues(this.lockedKinds);
    this.due.push(...due);
    // (each owned hero's plate and each plinth are made again: a level, stars or shards may have moved)
    this.plates.clear();
    this.plinths.clear();
    const n = this.lockedKinds.length;
    this.canvas.setAttribute('aria-label', `The Hero Field: ${owned.size} of ${ALL_HEROES.length} heroes. Tap a hero for its card.${n ? ` ${n} stone ${n === 1 ? 'statue stands' : 'statues stand'} behind them for the heroes still to unlock: tap one for how it joins.` : ''}`);
    this.lay();
    this.kick();
    if (this.active) this.nextReveal();
  }

  /** The owned heroes not standing in the rows now: one being revealed until it has walked in, and those still to be revealed (a statue still). */
  private awayFromRow(): Set<string> {
    const r = this.reveal;
    const at = r ? revealAt(this.now - r.start, r.dist, this.reduced) : null;
    return new Set([...this.due, ...(r && at && at.phase !== 'close' && at.phase !== 'done' ? [r.kind] : [])]);
  }

  /** For the tools: how many heroes are still locked (one statue each). */
  get locked(): number {
    return this.lockedKinds.length;
  }

  /** The heroes standing as statues now: those still locked, and (in front of them) any whose reveal is still to play or playing, so the
   *  statue is there to crack. */
  private statueKinds(): string[] {
    const r = this.reveal && !this.reveal.closed ? [this.reveal.kind] : [];
    return [...r, ...this.due, ...this.lockedKinds];
  }



  /** The field's size and the heroes' places, for the page's size now. */
  private lay(): void {
    if (!this.vw || !this.meta) return;
    // (HERO-FIELD 2: the owned in two or three rows, the statues a distant crowd behind them (HERO-ROW), the field as wide as the rows need; the title over the
    //  sky by its size in heroField.css: measured, it reads 0 on a page not yet laid out)
    // (a statue for each hero still locked, and in front of them for each still to be revealed, so it is there to crack)
    const kinds = this.statueKinds();
    const lay = clumpField(this.heroes.length, kinds.length, this.vw, this.vh, Math.max(this.vh * SKY_SHARE, HEAD_PX + 34), this.meta.seed ?? 1);
    ({ w: this.w, h: this.h } = lay);
    const was = new Map(this.statues.map((st) => [st.kind, [st.spot.x, st.spot.y] as [number, number]]));
    this.statues = kinds.map((kind, i) => ({ kind, spot: lay.statues[i], words: statueWords(this.meta!, kind), ...(was.has(kind) ? { from: was.get(kind) } : {}) }));
    this.heroes.forEach((hero, i) => {
      hero.spot = lay.owned[i];
      // (an owned hero in its look at its rank, once that sheet is loaded)
      if (hero.owned && this.meta) {
        const full = heroRank(this.meta, hero.kind);
        const look = lookSheet(hero.kind, full, gradeOfRank(full));
        hero.sheet = look;
      }
    });
    // (it opens on the strongest heroes, in the front row's middle)
    this.homeX = lay.owned[0]?.x ?? lay.w / 2;
    this.cam = this.cam ? clampCam(this.cam, this.vw, this.vh, this.w, this.h) : homeCam(this.vw, this.vh, this.w, this.h, this.homeX);
    this.dirty = true;
  }

  private fit(): void {
    const r = this.root.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const res = fieldRes(devicePixelRatio, saverOn());
    if (Math.round(r.width) === this.vw && Math.round(r.height) === this.vh && res === this.res) return;
    const was = this.vw;
    // (the plates and chevrons are made at the canvas's resolution: made again at a new one)
    if (res !== this.res) {
      this.plates.clear();
      this.chevrons.clear();
    }
    this.vw = Math.round(r.width);
    this.vh = Math.round(r.height);
    this.res = res;
    this.canvas.width = Math.round(this.vw * res);
    this.canvas.height = Math.round(this.vh * res);
    // (a new size: the camera opens centred again only the first time; after, it keeps its place)
    if (!was) this.cam = null;
    this.lay();
    this.kick();
  }

  /** The tools' look: the opening view, either end, or a camera of their own. */
  view(how: 'home' | 'left' | 'right' | Cam): void {
    if (!this.vw) return;
    const c = how === 'home' ? homeCam(this.vw, this.vh, this.w, this.h, this.homeX) : how === 'left' ? { x: 0, y: this.h / 2, s: this.cam?.s ?? 1 } : how === 'right' ? { x: this.w, y: this.h / 2, s: this.cam?.s ?? 1 } : how;
    this.cam = clampCam(c, this.vw, this.vh, this.w, this.h);
    this.kick();
  }
  /** For the tools: where a hero's feet are on the view, px, or null if it is not on the field. */
  heroOnScreen(kind: string): [number, number] | null {
    const h = this.heroes.find((x) => x.kind === kind);
    if (!h || !this.cam) return null;
    return [(h.spot.x - this.cam.x) * this.cam.s + this.vw / 2, (h.spot.y - this.cam.y) * this.cam.s + this.vh / 2];
  }
  camNow(): Cam | null {
    return this.cam ? { ...this.cam } : null;
  }

  start(): void {
    this.active = true;
    this.fit();
    this.kick();
    this.nextReveal();
  }
  stop(): void {
    this.active = false;
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
  /** Draw once now, at rest (the page is about to slide in or out). */
  paintOnce(): void {
    this.fit();
    if (this.cam) this.draw();
  }

  /** Something changed: draw again (and, unless motion is reduced, keep the loop going while the page shows). */
  private kick(): void {
    this.dirty = true;
    if (!this.active || this.raf || document.hidden) return;
    this.last = performance.now();
    this.gate.reset();
    this.raf = requestAnimationFrame((t) => this.loop(t));
  }

  private loop(t: number): void {
    this.raf = 0;
    if (!this.active || document.hidden || !this.root.isConnected) return;
    // (with motion reduced the field moves only under a finger or through a reveal: drawn once a change, then the loop rests)
    const moving = !this.reduced || this.pointers.size > 0 || !!this.reveal;
    if (moving || this.dirty) this.raf = requestAnimationFrame((n) => this.loop(n));
    if (!this.root.offsetParent) {
      this.last = t;
      return;
    }
    if (!this.gate.pass(t, fieldFps(this.pointers.size > 0, saverOn()))) return;
    this.now += Math.max(0, Math.min(100, t - this.last));
    this.last = t;
    if (!moving && !this.dirty) return;
    this.stepReveal();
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
    // (a finger on the field during a reveal: the hero takes its place at once)
    if (this.reveal) this.skipReveal();
    this.canvas.setPointerCapture?.(e.pointerId);
    this.pointers.set(e.pointerId, { x: this.local(e)[0], y: this.local(e)[1] });
    this.restart();
    this.kick();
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
    this.cam = clampCam({ x: wx - (mid[0] - this.vw / 2) / s, y: wy - (mid[1] - this.vh / 2) / s, s }, this.vw, this.vh, this.w, this.h);
    this.dirty = true;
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
    this.kick();
  }
  private wheel(e: WheelEvent): void {
    if (!this.cam) return;
    e.preventDefault();
    const [x, y] = this.local(e);
    const [wx, wy] = this.toWorld(x, y);
    // (a sideways wheel or a trackpad's swipe pans; an upright wheel zooms about the pointer)
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
      this.cam = clampCam({ ...this.cam, x: this.cam.x + e.deltaX / this.cam.s }, this.vw, this.vh, this.w, this.h);
    } else {
      const s = this.cam.s * Math.exp(-e.deltaY / 400);
      this.cam = clampCam({ x: wx - (x - this.vw / 2) / s, y: wy - (y - this.vh / 2) / s, s }, this.vw, this.vh, this.w, this.h);
    }
    this.kick();
  }
  private tap(x: number, y: number): void {
    const p = this.toWorld(x, y);
    const s = this.cam!.s;
    const chev = this.heroes.find((h) => h.ready && tapChevron(p, s, h.spot));
    if (chev) return this.hooks.onRise(chev.kind);
    // (an owned hero first: they stand in front of the statues)
    const away = this.awayFromRow();
    const inRows = this.heroes.filter((h) => !away.has(h.kind));
    const i = tapHero(p, s, inRows.map((h) => h.spot));
    if (i >= 0) return this.hooks.onPick(inRows[i].kind);
    const j = tapStatue(p, s, this.statues.map((st) => st.spot));
    if (j >= 0 && this.statues[j].kind !== this.reveal?.kind && !this.due.includes(this.statues[j].kind)) this.openStatue(this.statues[j].words);
  }

  /** Cut a sheet's idle frames into a strip, each frame cropped to the figure's box, and keep it (a bitmap once the browser has made one). */
  private stripOf(sheet: string, info: NonNullable<ReturnType<typeof sheetInfo>>): { pic: Pic; box: { x: number; y: number; w: number; h: number }; count: number } | null {
    const box = idleBox(sheet);
    if (!box) {
      this.strips.set(sheet, null);
      return null;
    }
    const idle = Math.max(0, info.rows.indexOf('idle'));
    const count = info.counts.idle ?? 1;
    const c = canvasOf(box.w * count, box.h);
    const g = c.getContext('2d')!;
    for (let i = 0; i < count; i++) g.drawImage(info.img, i * info.w + box.x, idle * info.h + box.y, box.w, box.h, i * box.w, 0, box.w, box.h);
    const strip = { pic: c as Pic, box, count };
    this.strips.set(sheet, strip);
    if (typeof createImageBitmap === 'function') void createImageBitmap(c).then((b) => (strip.pic = b), () => {});
    return strip;
  }

  /** HERO-ROW part 2: a statue's card, a standard ornate card: the hero's class, how it joins and how far on it is (a secret hero's: its
   *  veiled figure, "???" and its hint, nothing more). Its one button is the way it joins where there is one (the Recruit tab, for a hero
   *  joined by its shards); a secret's has none. */
  private openStatue(w: StatueWords): void {
    const menu = ornateMenu({ id: 'hfStatue', eyebrow: w.secret ? 'A secret hero' : 'A hero still to join', title: w.name, asked: true });
    const well = menuWell(menu.body);
    well.classList.add('hfStatueWell');
    if (w.secret) well.append(secretFigure(48));
    const lines = el('div', 'hfStatueLines');
    if (w.cls) lines.append(el('p', 'hfStatueCls', w.cls));
    lines.append(el('p', '', w.how));
    if (w.progress && w.need) {
      const bar = el('div', 'hfStatueBar');
      const fill = el('i');
      fill.style.width = `${Math.round((100 * Math.min(w.now, w.need)) / w.need)}%`;
      bar.append(fill);
      lines.append(el('p', 'hfStatueProg', w.progress), bar);
    }
    well.append(lines);
    // (a tale's hero is met at the end of its tale; a mythic's own hint says enough)
    if (w.secret && !isMythic(w.kind)) menuNote(menu.body, 'A secret, for now: it is met at the end of a tale.');
    menuFoot(menu, {
      back: { word: 'close' },
      ...(!w.secret && this.hooks.onRecruit ? { primary: { label: 'To the Recruit tab', onClick: () => { menu.close(); this.hooks.onRecruit!(); } } } : {}),
    });
  }

  /* ------------------------------------------------------------ the reveal (HERO-ROW part 2) */

  /** Start the next reveal due, if none is playing: the statue it stands as is laid in front of the others, and the field's statues are
   *  noted at once as shown (so it plays once, even if the page is left half way). */
  private nextReveal(): void {
    if (this.reveal || !this.due.length || !this.cam || !this.vw) return;
    const kind = this.due.shift()!;
    // (its statue laid in front of the others: the reveal is set first, so the layout stands it there)
    const rv: Reveal = { kind, statue: { x: 0, y: 0, fig: 0, slot: 0, row: 0, far: 0 }, start: this.now, camX: this.cam.x, camY: this.cam.y, camS: this.cam.s, dist: 0, closed: false };
    this.reveal = rv;
    this.lay();
    const st = this.statues.find((x) => x.kind === kind);
    const hero = this.heroes.find((h) => h.kind === kind);
    if (!st || !hero) {
      this.reveal = null;
      return this.nextReveal();
    }
    // (the walk's length down the plain to its place, signed by which way it walks across)
    const [dx, dy] = [hero.spot.x - st.spot.x, hero.spot.y - st.spot.y];
    Object.assign(rv, { statue: { ...st.spot }, dist: (dx < 0 ? -1 : 1) * Math.hypot(dx, dy) });
    writeStatues([...this.due, ...this.lockedKinds]);
    this.kick();
  }

  /** For the tools: the reveal playing, its phase and how far through. */
  revealNow(): { kind: string; phase: string; k: number } | null {
    if (!this.reveal) return null;
    const r = revealAt(this.now - this.reveal.start, this.reveal.dist, this.reduced);
    return { kind: this.reveal.kind, ...r };
  }

  /** A reveal skipped (a finger on the field): the hero takes its place at once. */
  private skipReveal(): void {
    if (!this.reveal) return;
    this.due = [];
    this.reveal = null;
    writeStatues(this.lockedKinds);
    this.lay();
    for (const st of this.statues) delete st.from;
    this.kick();
  }

  /** Move the reveal on: the camera with it, the line closing up as its close begins, and the next one after. */
  private stepReveal(): void {
    const r = this.reveal;
    if (!r || !this.cam) return;
    const at = revealAt(this.now - r.start, r.dist, this.reduced);
    const hero = this.heroes.find((h) => h.kind === r.kind);
    const sp = r.statue;
    // (the camera glides to the statue and leans in on it, holds through the crack and the step down, then follows the hero down the plain
    //  as it eases back out to the field's whole height; with motion reduced it simply looks at the hero's place)
    const z = REVEAL_ZOOM;
    const sy = sp.y - sp.fig * 0.6;
    let [x, y, s] = [this.cam.x, this.cam.y, this.cam.s];
    if (at.phase === 'glide') [x, y, s] = [r.camX + (sp.x - r.camX) * ease(at.k), r.camY + (sy - r.camY) * ease(at.k), r.camS + (z - r.camS) * ease(at.k)];
    else if (at.phase === 'crack' || at.phase === 'step') [x, y, s] = [sp.x, sy, z];
    else if (at.phase === 'walk' && hero) {
      const [wx, wy, wf] = this.walkAt(r, at.k, hero.spot);
      [x, y, s] = [wx, wy - wf * 0.5, z + (r.camS - z) * ease(at.k)];
    } else if (hero) [x, y, s] = [hero.spot.x, at.phase === 'fade' ? this.h / 2 : hero.spot.y, at.phase === 'fade' ? this.cam.s : r.camS];
    this.cam = clampCam({ x, y, s }, this.vw, this.vh, this.w, this.h);
    if ((at.phase === 'close' || at.phase === 'done') && !r.closed) {
      r.closed = true;
      this.lay();
      this.closeAt = this.now;
    }
    if (at.phase === 'done') {
      this.reveal = null;
      for (const st of this.statues) delete st.from;
      if (this.due.length) this.nextReveal();
      else writeStatues(this.lockedKinds);
    }
    this.dirty = true;
  }

  /** Where the walking hero is, and how tall: from the foot of its plinth in the crowd (a step down to one side) down the plain to its place
   *  in the rows, growing from the statue's size to its own as it comes nearer. */
  private walkAt(r: Reveal, k: number, to: Spot): [number, number, number] {
    const x0 = r.statue.x + (Math.sign(r.dist) || 1) * r.statue.slot * 0.3;
    const y0 = r.statue.y;
    const f0 = r.statue.fig * (1 + PLINTH_H);
    return [x0 + (to.x - x0) * k, y0 + (to.y - y0) * k, f0 + (to.fig - f0) * k];
  }

  /* ------------------------------------------------------------ drawing */

  private draw(): void {
    const cam = this.cam;
    if (!cam || !this.vw) return;
    this.dirty = false;
    this.frames++;
    const g = this.g;
    const res = this.res;
    const t = this.reduced ? 0 : this.now;
    this.paintPlain();
    const vx0 = cam.x - this.vw / 2 / cam.s;
    const vy0 = cam.y - this.vh / 2 / cam.s;
    const vwW = this.vw / cam.s;
    const vhW = this.vh / cam.s;
    // (the plain's slow life (its shafts of light, its mist, its runes) is laid on a copy of the plain a stripe a frame; each frame copies
    //  the view of it. A finger moving the field copies only, so a drag costs a blit and the heroes)
    this.layBack(t);
    // (the plain moved to the camera by the compositor: only when the camera moved)
    const bc = `${cam.x.toFixed(2)},${cam.y.toFixed(2)},${cam.s.toFixed(4)}`;
    if (bc !== this.backCam) {
      this.backCam = bc;
      const br = this.bgRes();
      this.back.style.transform = `translate(${this.vw / 2 - cam.x * cam.s}px, ${this.vh / 2 - cam.y * cam.s}px) scale(${cam.s / br})`;
    }
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const k = res * cam.s;
    const ox = res * (this.vw / 2 - cam.x * cam.s);
    const oy = res * (this.vh / 2 - cam.y * cam.s);
    g.setTransform(k, 0, 0, k, ox, oy);
    g.imageSmoothingEnabled = true;
    this.drawMotes(t, vx0, vy0, vwW, vhW);
    let made = 0;
    let n = 0;
    // (HERO-ROW: the statues, behind the owned, back to front, each the hero's stone on its plinth; the farther back, the fainter, as if
    //  through the plain's haze; only those on the screen. The crowd closing up after a reveal slides them to their new places)
    const r = this.reveal;
    const at = r ? revealAt(this.now - r.start, r.dist, this.reduced) : null;
    const slide = this.statues.some((st) => st.from) ? ease(Math.min(1, (this.now - this.closeAt) / CLOSE_MS)) : 1;
    const order = this.statues.map((st) => ({ st, sp: st.from && slide < 1 ? { ...st.spot, x: st.from[0] + (st.spot.x - st.from[0]) * slide, y: st.from[1] + (st.spot.y - st.from[1]) * slide } : st.spot }));
    order.sort((a, b) => a.sp.y - b.sp.y || a.sp.x - b.sp.x);
    this.statuesDrawn = 0;
    for (const { st, sp } of order) {
      if (!boxOnScreen(statueBox(sp), cam, this.vw, this.vh)) continue;
      // (the statue being revealed: whole until it bursts, then only its plinth, crumbling as the hero walks off)
      let alpha = 1;
      let plinth = 1;
      if (r && st.kind === r.kind && at) {
        if (at.phase === 'fade') [alpha, plinth] = [1 - at.k, 1 - at.k];
        else if ((at.phase === 'crack' && at.k >= BURST) || at.phase === 'step') alpha = 0;
        else if (at.phase === 'walk' || at.phase === 'close' || at.phase === 'done') [alpha, plinth] = [0, at.phase === 'walk' ? 1 - at.k : 0];
      }
      const haze = 1 - 0.45 * sp.far;
      const feet = sp.y - sp.fig * PLINTH_H;
      g.globalAlpha = 0.6 * haze * plinth;
      g.drawImage(this.sprites().shadow, sp.x - sp.fig * 0.45, sp.y - sp.fig * 0.06, sp.fig * 0.9, sp.fig * 0.14);
      // (the plinth, at the screen's own size so its words and bar stay crisp, then back to the world)
      if (plinth > 0) {
        const pw = Math.max(8, Math.round((sp.fig * PLINTH_W * cam.s) / 2) * 2);
        const ph = Math.max(4, Math.round(sp.fig * PLINTH_H * cam.s));
        const pk = `${st.kind}@${pw}x${ph}`;
        let face = this.plinths.get(pk);
        if (!face && made < MAKE_PER_FRAME) {
          face = bake(this.plinths, pk, this.plinthOf(st.words, pw, ph));
          made++;
        }
        if (face) {
          g.globalAlpha = haze * plinth;
          g.setTransform(res, 0, 0, res, 0, 0);
          g.drawImage(face, Math.round((sp.x - cam.x) * cam.s + this.vw / 2 - pw / 2), Math.round((sp.y - cam.y) * cam.s + this.vh / 2 - ph), pw, ph);
          g.setTransform(k, 0, 0, k, ox, oy);
        } else this.dirty = true;
      }
      if (alpha > 0) {
        let stone = this.stones.get(st.kind);
        if (stone === undefined && made < MAKE_PER_FRAME) {
          stone = this.makeStone(st.kind);
          made++;
        }
        if (stone) {
          // (a crack's shudder before it bursts)
          const shake = r && st.kind === r.kind && at?.phase === 'crack' ? Math.sin(this.now / 18) * at.k * sp.fig * 0.02 : 0;
          g.globalAlpha = alpha * haze;
          const sc = sp.fig / stone.box.h;
          g.drawImage(stone.pic, sp.x - (stone.box.w * sc) / 2 + shake, feet - sp.fig, stone.box.w * sc, sp.fig);
          this.statuesDrawn++;
          if (r && st.kind === r.kind && at?.phase === 'crack') this.drawCracks(g, st.kind, sp, feet, at.k / BURST);
        } else this.dirty = true;
      }
      g.globalAlpha = 1;
    }
    g.imageSmoothingEnabled = false;
    // (the owned heroes on the screen, back to front; the rest are not drawn at all)
    // (a hero being revealed is drawn by the reveal until it has walked in, and one still to be revealed stands only as its statue)
    const away = this.awayFromRow();
    const seen = this.heroes.filter((h) => !away.has(h.kind) && onScreen(h.spot, cam, this.vw, this.vh));
    seen.sort((a, b) => a.spot.y - b.spot.y || a.spot.x - b.spot.x);
    const want: string[] = [];
    for (const hero of seen) {
      // (a look not loaded yet is asked for, and the hero's own sheet stands in meanwhile)
      let info = sheetInfo(hero.sheet);
      if (!info) {
        want.push(hero.sheet);
        info = sheetInfo(UNITS[hero.kind].sheet);
        if (!info) continue;
      }
      const sp = hero.spot;
      // (a soft shadow at its feet)
      g.globalAlpha = 0.75;
      g.drawImage(this.sprites().shadow, sp.x - sp.fig * 0.32, sp.y - sp.fig * 0.09, sp.fig * 0.64, sp.fig * 0.18);
      g.globalAlpha = 1;
      const scale = sp.fig / info.figure;
      const dw = info.w * scale;
      const dh = info.h * scale;
      // (each faces the middle of the field; placed by the transform alone, no save and restore)
      const mirror = (sp.x > this.w / 2) === info.facesRight;
      // (CALM-IDLES: the cast's one idle tempo, a restless idle on its steady frames with a breath about its feet)
      const br = breath(hero.sheet, t, hero.kind, this.reduced);
      g.setTransform((mirror ? -k : k) * br.sx, 0, 0, k * br.sy, ox + k * sp.x, oy + k * (sp.y + sp.fig * 0.04));
      const idle = Math.max(0, info.rows.indexOf('idle'));
      const count = info.counts.idle ?? 1;
      const f = idleFrameAt(hero.sheet, count, t, hero.kind, this.reduced);
      // (from its strip once cut; from the sheet itself until then)
      let strip = this.strips.get(hero.sheet);
      if (strip === undefined && made < MAKE_PER_FRAME) {
        strip = this.stripOf(hero.sheet, info);
        made++;
      }
      if (strip) g.drawImage(strip.pic, f * strip.box.w, 0, strip.box.w, strip.box.h, -dw / 2 + strip.box.x * scale, -dh + strip.box.y * scale, strip.box.w * scale, strip.box.h * scale);
      else g.drawImage(info.img, f * info.w, idle * info.h, info.w, info.h, -dw / 2, -dh, dw, dh);
      g.setTransform(k, 0, 0, k, ox, oy);
      n++;
    }
    if (r && at) this.drawReveal(g, r, at, want);
    this.drawn = n;
    // (the plates and chevrons, at the screen's own size so the words stay crisp at any zoom)
    g.setTransform(res, 0, 0, res, 0, 0);
    for (const hero of seen) {
      if (!this.meta) continue;
      const sp = hero.spot;
      const sx = (sp.x - cam.x) * cam.s + this.vw / 2;
      const sy = (sp.y - cam.y) * cam.s + this.vh / 2;
      const pw = plateWidth(sp.slot, cam.s);
      const key = `${hero.kind}@${pw}`;
      let plate = this.plates.get(key);
      if (!plate && made < MAKE_PER_FRAME) {
        plate = bake(this.plates, key, this.plateOf(hero.kind, pw));
        made++;
      }
      if (plate) g.drawImage(plate, Math.round(sx - pw / 2), Math.round(sy + 1), pw, PLATE_H);
      else this.dirty = true;
      if (hero.ready) {
        const [cx, cy] = chevronAt(sp);
        const bob = this.reduced ? 0 : Math.sin(t / 300 + sp.x) * 1.5;
        const r = Math.round(Math.max(6, Math.min(10, sp.fig * cam.s * 0.11)));
        const chev = this.chevron(r);
        g.drawImage(chev, (cx - cam.x) * cam.s + this.vw / 2 - r - 4, (cy - cam.y) * cam.s + this.vh / 2 + bob - r - 4, 2 * r + 8, 2 * r + 8);
      }
    }
    // (sheets not loaded yet (a look at a new rank), asked for once as they come into view)
    const ask = want.filter((s) => !this.asked.has(s));
    if (ask.length) {
      for (const s of ask) this.asked.add(s);
      const kinds = this.heroes.filter((h) => ask.includes(h.sheet)).map((h) => h.kind);
      void Promise.all([loadSomeSheets(ask), loadAwakenedSheets(kinds)]).then(() => {
        // (a statue waiting on its hero's sheet is made now)
        for (const [k, v] of [...this.stones]) if (v === null) this.stones.delete(k);
        this.lay();
        this.kick();
      });
    }
  }

  /** The plain's still picture, drawn once at the field's size: a stand-in in code until the painting lands. */
  private paintPlain(): void {
    const res = this.bgRes();
    const key = `${this.w}x${this.h}@${res}${this.painting ? ':painted' : ''}`;
    if (this.plain && this.plainKey === key) return;
    const c = (this.plain ??= canvasOf(1, 1));
    c.width = Math.round(this.w * res);
    c.height = Math.round(this.h * res);
    const g = c.getContext('2d')!;
    g.setTransform(res, 0, 0, res, 0, 0);
    if (this.painting) {
      // (HERO-FIELD 2: the field may be several screens wide: the painting is repeated along it, every other copy mirrored)
      g.imageSmoothingQuality = 'high';
      for (const f of paintingTiles(this.w, this.h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon, this.vw * 2)) {
        if (f.x + f.w <= 0 || f.x >= this.w) continue;
        if (f.flip) {
          g.setTransform(-res, 0, 0, res, res * (f.x + f.w), 0);
          g.drawImage(this.painting, 0, f.y, f.w, f.h);
          g.setTransform(res, 0, 0, res, 0, 0);
        } else g.drawImage(this.painting, f.x, f.y, f.w, f.h);
      }
    } else paintPlain(g, this.w, this.h);
    this.plainKey = key;
  }

  /** Where the painting lies on the field (world px). */
  private artFit(): { x: number; y: number; w: number; h: number } {
    // (the middle copy of the painting: its runes and stones are laid on that one)
    const t = paintingTiles(this.w, this.h, FIELD_ART.w, FIELD_ART.h, FIELD_ART.horizon, this.vw * 2);
    return t[t.length >> 1];
  }

  /** The plain's resolution: soft light and mist lose nothing drawn at a little over a pixel a CSS pixel and stretched, and the two
   *  canvases of the field's size cost a quarter of the memory they would at a phone's two. */
  private bgRes(): number {
    // (HERO-FIELD 2: a field of many screens is laid a little softer, so its two canvases cost no more than `PLAIN_PX` each)
    return Math.min(this.res, 1.25, Math.sqrt(PLAIN_PX / Math.max(1, this.w * this.h)));
  }

  /** Keep the plain's life laid: the whole field at once when it is new (or the size changed), else one stripe of `STRIPES` a frame in
   *  turn, so the laying's cost is spread thin; none while a finger moves the field (the drag copies only), and none again once laid
   *  with motion reduced. */
  private layBack(t: number): void {
    const H = this.h;
    if (this.backKey !== this.plainKey) {
      for (let i = 0; i < STRIPES; i++) this.paintBack(t, (i * H) / STRIPES, ((i + 1) * H) / STRIPES);
      this.backKey = this.plainKey;
      this.stripe = 0;
      return;
    }
    if (this.reduced || this.pointers.size > 0) return;
    const i = this.stripe;
    this.paintBack(t, (i * H) / STRIPES, ((i + 1) * H) / STRIPES);
    this.stripe = (i + 1) % STRIPES;
  }

  /** Lay the plain's life on its copy, across the field between `y0` and `y1` (world px): three shafts of pale gold light from the upper
   *  left, breathing slowly; two banks of mist drifting, one each way; the runes floating over the grass, glowing in turn. */
  private paintBack(t: number, y0: number, y1: number): void {
    const W = this.w;
    const H = this.h;
    const res = this.bgRes();
    const back = this.back;
    if (back.width !== this.plain!.width || back.height !== this.plain!.height) {
      [back.width, back.height] = [this.plain!.width, this.plain!.height];
      back.style.width = `${back.width}px`;
      back.style.height = `${back.height}px`;
      this.backCam = '';
    }
    const g = (this.backG ??= back.getContext('2d')!);
    const x0 = 0;
    const x1 = W;
    // (whole device pixels, so two stripes meet without a seam)
    const py0 = Math.floor(y0 * res);
    const py1 = Math.min(back.height, Math.ceil(y1 * res));
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.drawImage(this.plain!, 0, py0, back.width, py1 - py0, 0, py0, back.width, py1 - py0);
    g.save();
    g.beginPath();
    g.rect(0, py0, back.width, py1 - py0);
    g.clip();
    g.setTransform(res, 0, 0, res, 0, 0);
    const sp = this.sprites();
    const horizon = H * SKY_SHARE;
    // (ALIVE: on the painting, its own shafts in the upper left breathe, the stars of its rune ring glow in turn and its far stones
    //  glint; on the stand-in, three shafts across the field and runes scattered over the grass)
    const art = this.painting ? this.artFit() : null;
    const shafts = art ? FIELD_ART.shafts.map(([sx]) => art.x + sx * art.w) : [0, 1, 2].map((i) => W * (0.12 + i * 0.33));
    shafts.forEach((x, i) => {
      if (x + H * 0.7 < x0 || x - 40 > x1) return;
      g.globalAlpha = Math.max(0, Math.min(1, (art ? 0.45 : 0.65) + 0.35 * Math.sin(t / 2600 + i * 2.1)));
      if (art) g.drawImage(sp.shaft, x - 30, 0, H * 0.4 + 100, H * 0.62);
      else g.drawImage(sp.shaft, x - 40, 0, H * 0.55 + 140, H);
    });
    for (let i = 0; i < 2; i++) {
      const y = horizon + (H - horizon) * (0.25 + i * 0.45);
      if (y + 50 < y0 || y - 50 > y1) continue;
      const drift = this.reduced ? 0 : (((t / 1000) * (i ? -6 : 4)) % W + W) % W;
      g.globalAlpha = i ? 1 : 0.8;
      // (the bank is two field-widths of mist, drawn twice so it wraps)
      for (const off of [drift - W, drift]) g.drawImage(sp.mist, off, y - 50, W, 100);
    }
    if (art) {
      FIELD_ART.runes.forEach(([rx, ry], i) => {
        const x = art.x + rx * art.w;
        const y = art.y + ry * art.h;
        if (y < y0 - 40 || y > y1 + 40) return;
        const big = i === FIELD_ART.bigRune ? 1.6 : 1;
        // (each star in its turn round the ring, a slow wave of light passing round it)
        g.globalAlpha = this.reduced ? 0.55 : 0.3 + 0.6 * Math.max(0, Math.sin(t / 900 - (i / FIELD_ART.runes.length) * Math.PI * 2));
        const size = 44 * big;
        g.drawImage(sp.star, x - size / 2, y - size / 2, size, size);
      });
      FIELD_ART.stones.forEach(([rx, ry], i) => {
        const x = art.x + rx * art.w;
        const y = art.y + ry * art.h;
        if (y < y0 - 30 || y > y1 + 30) return;
        const tw = this.reduced ? 0.4 : Math.max(0, Math.sin(t / 700 + i * 2.3)) ** 3;
        g.globalAlpha = tw;
        g.drawImage(sp.star, x - 12, y - 12, 24, 24);
      });
    }
    for (const r of art ? [] : this.runes) {
      const x = r.x * W;
      const y = r.y * H + (this.reduced ? 0 : Math.sin(t / 1700 + r.ph) * 3);
      if (x < x0 - 30 || x > x1 + 30 || y < y0 - 30 || y > y1 + 30) continue;
      g.globalAlpha = this.reduced ? 0.6 : 0.35 + 0.55 * (0.5 + 0.5 * Math.sin(t / 1300 + r.ph));
      const size = (7 + (y / H) * 5) * 3.2;
      g.drawImage(sp.runes[r.k % sp.runes.length], x - size / 2, y - size / 2, size, size);
    }
    g.restore();
    this.backDraws++;
  }

  /** The motes, rising and swaying over the plain and twinkling, fading as they near the sky. Still with motion reduced. */
  private drawMotes(t: number, vx0: number, vy0: number, vw: number, vh: number): void {
    const g = this.g;
    const W = this.w;
    const H = this.h;
    const horizon = H * SKY_SHARE;
    const dot = this.sprites().mote;
    for (const m of this.motes) {
      const rise = this.reduced ? 0 : (t / 1000) * 9 * m.sp;
      const y = horizon + ((((m.y * (H - horizon) - rise) % (H - horizon)) + (H - horizon)) % (H - horizon));
      const x = m.x * W + (this.reduced ? 0 : Math.sin(t / 1500 + m.ph) * 8);
      if (x < vx0 - 10 || x > vx0 + vw + 10 || y < vy0 - 10 || y > vy0 + vh + 10) continue;
      const fade = Math.min(1, (y - horizon) / 80);
      const tw = this.reduced ? 0.7 : 0.5 + 0.5 * Math.sin(t / 400 + m.ph * 3);
      g.globalAlpha = fade * tw;
      const r = m.r * 2.4;
      g.drawImage(dot, x - r, y - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
  }

  /** The small pictures the plain's life is drawn with, made once: a mote, a shaft of light, a bank of mist, the six runes, a shadow. */
  private kit: { mote: Pic; shaft: Pic; mist: Pic; runes: Pic[]; shadow: Pic; star: Pic } | null = null;
  private sprites(): NonNullable<HeroField['kit']> {
    if (this.kit) return this.kit;
    const mote = canvasOf(24, 24);
    {
      const g = mote.getContext('2d')!;
      const r = g.createRadialGradient(12, 12, 0, 12, 12, 12);
      r.addColorStop(0, 'rgba(255,255,240,1)');
      r.addColorStop(0.25, 'rgba(230,245,255,.85)');
      r.addColorStop(0.6, 'rgba(190,225,255,.25)');
      r.addColorStop(1, 'rgba(190,225,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 24, 24);
    }
    // (a shaft, drawn small and stretched: soft-edged, pale gold, fading to nothing at its foot)
    const shaft = canvasOf(64, 128);
    {
      const g = shaft.getContext('2d')!;
      const grad = g.createLinearGradient(0, 0, 0, 128);
      grad.addColorStop(0, 'rgba(255,226,160,.3)');
      grad.addColorStop(0.6, 'rgba(255,226,160,.14)');
      grad.addColorStop(1, 'rgba(255,226,160,0)');
      g.fillStyle = grad;
      g.filter = 'blur(2px)';
      g.beginPath();
      g.moveTo(4, 0);
      g.lineTo(18, 0);
      g.lineTo(62, 128);
      g.lineTo(36, 128);
      g.closePath();
      g.fill();
    }
    const mist = canvasOf(512, 64);
    {
      const g = mist.getContext('2d')!;
      for (let k = 0; k < 2; k++) {
        const grad = g.createLinearGradient(0, 0, 0, 64);
        grad.addColorStop(0, 'rgba(200,220,255,0)');
        grad.addColorStop(0.5, 'rgba(200,220,255,.09)');
        grad.addColorStop(1, 'rgba(200,220,255,0)');
        g.fillStyle = grad;
        g.beginPath();
        g.moveTo(0, 64);
        // (a wavy top, whole waves across so the bank wraps without a seam)
        for (let x = 0; x <= 512; x += 8) g.lineTo(x, 22 + k * 6 + Math.sin((x / 512) * Math.PI * 2 * (3 + k)) * 8);
        g.lineTo(512, 64);
        g.closePath();
        g.fill();
      }
    }
    const runes = Array.from({ length: 6 }, (_, k) => {
      const c = canvasOf(48, 48);
      drawRune(c.getContext('2d')!, 24, 24, 13, k, 1);
      return c;
    });
    const shadow = canvasOf(64, 18);
    {
      const g = shadow.getContext('2d')!;
      const r = g.createRadialGradient(32, 9, 2, 32, 9, 32);
      r.addColorStop(0, 'rgba(8,12,28,.6)');
      r.addColorStop(0.7, 'rgba(8,12,28,.35)');
      r.addColorStop(1, 'rgba(8,12,28,0)');
      g.fillStyle = r;
      g.setTransform(1, 0, 0, 18 / 64, 0, 0);
      g.beginPath();
      g.arc(32, 32, 32, 0, Math.PI * 2);
      g.fill();
    }
    // (a star's glow, for the painted ring's stars and the stones' glints: a soft cyan-gold bloom with a four-pointed flare)
    const star = canvasOf(64, 64);
    {
      const g = star.getContext('2d')!;
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      r.addColorStop(0, 'rgba(255,250,220,.95)');
      r.addColorStop(0.2, 'rgba(190,240,255,.55)');
      r.addColorStop(0.55, 'rgba(150,220,255,.14)');
      r.addColorStop(1, 'rgba(150,220,255,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(255,240,200,.7)';
      for (const [a, b] of [[30, 2], [2, 30]]) {
        g.beginPath();
        g.ellipse(32, 32, a, b, 0, 0, Math.PI * 2);
        g.fill();
      }
    }
    const kit: NonNullable<HeroField['kit']> = (this.kit = { mote, shaft, mist, runes, shadow, star });
    // (each as a bitmap once it is ready: drawn far faster than a small canvas, which the page sends to the graphics card again each time)
    const sprites = new Map<string, Pic>();
    for (const name of ['mote', 'shaft', 'mist', 'shadow', 'star'] as const) {
      bake(sprites, name, kit[name] as HTMLCanvasElement, (b) => (kit[name] = b));
    }
    runes.forEach((c, i) => bake(sprites, `rune${i}`, c, (b) => (kit.runes[i] = b)));
    return kit;
  }

  /** The gold chevron at a size (screen px across its ring), made once a size. */
  private chevrons = new Map<number, Pic>();
  private chevron(r: number): Pic {
    let c = this.chevrons.get(r);
    if (!c) {
      const made = canvasOf(Math.round((2 * r + 8) * this.res), Math.round((2 * r + 8) * this.res));
      const g = made.getContext('2d')!;
      g.setTransform(this.res, 0, 0, this.res, 0, 0);
      drawChevron(g, r + 4, r + 4, r);
      c = bake(this.chevrons, r, made);
    }
    return c;
  }

  /* ------------------------------------------------------------ the statues (HERO-ROW part 2) */

  /** A statue's stone: the hero's first idle frame cropped to its figure and turned to stone (its own shading kept as the stone's light and
   *  shade, the owner's painted stone laid over it), or for a secret the owner's veiled statue every secret shares. Null while its sheet
   *  loads (asked for). Until the paintings load, a grain and a veiled figure drawn in code stand in. */
  private makeStone(kind: string): { pic: Pic; box: { x: number; y: number; w: number; h: number } } | null {
    if (this.meta && statueWords(this.meta, kind).secret) {
      if (this.veiledArt) {
        // (made once at about the size the crowd draws it, a bitmap once ready: drawn straight from the painting, each of the secrets would
        //  shrink a 192 x 320 picture every frame)
        const v = this.veiledStatue ??= this.bakeVeiled(this.veiledArt);
        const out = { pic: v, box: { x: 0, y: 0, w: VEILED_W, h: VEILED_H } };
        this.stones.set(kind, out);
        return out;
      }
      const c = veiledStone();
      const out = { pic: c as Pic, box: { x: 0, y: 0, w: c.width, h: c.height } };
      this.stones.set(kind, out);
      return out;
    }
    const sheet = UNITS[kind].sheet;
    const info = sheetInfo(sheet);
    const box = idleBox(sheet);
    if (!info || !box) {
      this.stones.set(kind, null);
      if (!this.asked.has(sheet)) {
        this.asked.add(sheet);
        void loadSomeSheets([sheet]).then(() => {
          this.stones.delete(kind);
          this.kick();
        });
      }
      return null;
    }
    const idle = Math.max(0, info.rows.indexOf('idle'));
    const c = canvasOf(box.w, box.h);
    const g = c.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(info.img, box.x, idle * info.h + box.y, box.w, box.h, 0, 0, box.w, box.h);
    toStone(g, box.w, box.h, kind, this.stoneArt);
    const out = { pic: c as Pic, box };
    this.stones.set(kind, out);
    if (typeof createImageBitmap === 'function') void createImageBitmap(c).then((b) => (out.pic = b), () => {});
    return out;
  }

  /** The veiled statue, made once at `VEILED_W` x `VEILED_H` (a bitmap once ready). */
  private bakeVeiled(im: HTMLImageElement): Pic {
    const c = canvasOf(VEILED_W, VEILED_H);
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, 0, 0, VEILED_W, VEILED_H);
    const pic: { v: Pic } = { v: c };
    if (typeof createImageBitmap === 'function')
      void createImageBitmap(c).then((b) => {
        this.veiledStatue = b;
        for (const st of this.stones.values()) if (st?.pic === pic.v) st.pic = b;
      }, () => {});
    return c;
  }

  /** A statue's plinth (screen px): the owner's painted plinth, its words laid in its sunken panel (light, as if carved and caught by the
   *  light) and, for a hero joined by shards, a thin gold bar of how many it holds on the footing under them; a plinth too small for its words to read (the
   *  crowd's, at a distance) carries its bar alone, filling the panel, and its words come as it is pinched nearer (its card has them all).
   *  Until the painting loads, a block drawn in code stands in. */
  private plinthOf(w: StatueWords, W: number, H: number): HTMLCanvasElement {
    const c = canvasOf(Math.round(W * this.res), Math.round(H * this.res));
    const g = c.getContext('2d')!;
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    if (!this.plinthArt) return this.plinthStandIn(c, g, w, W, H);
    g.imageSmoothingQuality = 'high';
    g.drawImage(this.plinthArt, 0, 0, W, H);
    const [p0, q0, p1, q1] = STATUE_ART.plinth.panel;
    const [px, py, pw, ph] = [W * p0, H * q0, W * (p1 - p0), H * (q1 - q0)];
    const bar = w.need > 0;
    const gold = (x: number, y: number, bw: number, bh: number) => {
      g.fillStyle = 'rgba(12,10,8,.75)';
      g.fillRect(x, y, bw, bh);
      g.fillStyle = '#e8bd5c';
      g.fillRect(x, y, (bw * Math.min(w.now, w.need)) / w.need, bh);
    };
    if (W < 52 || H < 14) {
      if (bar) {
        const bh = Math.max(1.5, ph * 0.5);
        gold(px + pw * 0.06, py + (ph - bh) / 2, pw * 0.88, bh);
      }
      return c;
    }
    let size = Math.min(13, Math.max(9, H * 0.42));
    g.font = `700 ${size}px Georgia, serif`;
    while (size > 7 && g.measureText(w.plinth).width > pw * 0.94) g.font = `700 ${(size -= 0.5)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ty = py + ph * 0.5;
    const text = fitText(g, w.plinth, pw * 0.94);
    g.fillStyle = 'rgba(8,6,4,.85)';
    g.fillText(text, W / 2, ty + 1);
    g.fillStyle = '#efe6cf';
    g.fillText(text, W / 2, ty);
    // (the bar on the footing under the panel, so it never runs through the words)
    if (bar) gold(px + pw * 0.06, py + ph + Math.max(1.5, H * 0.05), pw * 0.88, Math.max(1.5, H * 0.07));
    return c;
  }

  /** The plinth drawn in code until the painting loads: a block of grey stone, its top lit, its words on its face and its bar. */
  private plinthStandIn(c: HTMLCanvasElement, g: CanvasRenderingContext2D, w: StatueWords, W: number, H: number): HTMLCanvasElement {
    const lip = Math.max(2, H * 0.16);
    // (the cap, a little wider, lit from above; the block under it, a shade darker at its foot)
    g.fillStyle = '#9d9a92';
    g.fillRect(0, 0, W, lip);
    g.fillStyle = '#c9c5ba';
    g.fillRect(0, 0, W, 1);
    const face = g.createLinearGradient(0, lip, 0, H);
    face.addColorStop(0, '#7f7c75');
    face.addColorStop(1, '#55534e');
    g.fillStyle = face;
    g.fillRect(W * 0.04, lip, W * 0.92, H - lip);
    g.fillStyle = 'rgba(20,18,16,.55)';
    g.fillRect(W * 0.04, lip, W * 0.92, 1);
    g.fillRect(W * 0.04, H - 1, W * 0.92, 1);
    // (a little grain, the same for every plinth of a size)
    const rnd = seeded(W * 31 + H);
    for (let i = 0; i < (W * H) / 30; i++) {
      g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.07)' : 'rgba(0,0,0,.1)';
      g.fillRect(W * 0.04 + rnd() * W * 0.92, lip + rnd() * (H - lip), 1, 1);
    }
    // (its words, carved: dark with a lit edge under them, sized to the face; and the bar under them. A plinth too small for its words to
    //  read (the crowd's, at a distance) carries its bar alone; its words come as it is pinched nearer, and its card has them all)
    const bar = w.need > 0;
    const textH = H - lip;
    if (W < 52 || textH < 11) {
      if (bar) {
        const bh = Math.max(1.5, textH * 0.3);
        g.fillStyle = 'rgba(20,18,16,.7)';
        g.fillRect(W * 0.14, lip + (textH - bh) / 2, W * 0.72, bh);
        g.fillStyle = '#e3b85a';
        g.fillRect(W * 0.14, lip + (textH - bh) / 2, (W * 0.72 * Math.min(w.now, w.need)) / w.need, bh);
      }
      return c;
    }
    let size = Math.min(13, Math.max(9, textH * (bar ? 0.55 : 0.62)));
    g.font = `700 ${size}px Georgia, serif`;
    while (size > 7 && g.measureText(w.plinth).width > W * 0.86) g.font = `700 ${(size -= 0.5)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const ty = lip + textH * (bar ? 0.38 : 0.52);
    g.fillStyle = 'rgba(230,226,214,.45)';
    g.fillText(fitText(g, w.plinth, W * 0.86), W / 2, ty + 0.8);
    g.fillStyle = '#26231f';
    g.fillText(fitText(g, w.plinth, W * 0.86), W / 2, ty);
    if (bar) {
      const bw = W * 0.7;
      const bh = Math.max(2, textH * 0.13);
      const bx = (W - bw) / 2;
      const by = lip + textH * 0.72;
      g.fillStyle = 'rgba(20,18,16,.7)';
      g.fillRect(bx, by, bw, bh);
      g.fillStyle = '#e3b85a';
      g.fillRect(bx, by, (bw * Math.min(w.now, w.need)) / w.need, bh);
    }
    return c;
  }

  /** The crack spreading over a statue before it bursts (`k` 0 to 1): dark seams from its middle outwards, a fixed pattern a hero. */
  private drawCracks(g: CanvasRenderingContext2D, kind: string, sp: Spot, feet: number, k: number): void {
    const rnd = seeded([...kind].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 7));
    g.strokeStyle = 'rgba(25,22,20,.85)';
    g.lineWidth = Math.max(0.8, sp.fig * 0.012);
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      let x = sp.x + (rnd() - 0.5) * sp.fig * 0.2;
      let y = feet - sp.fig * (0.35 + rnd() * 0.3);
      g.moveTo(x, y);
      const steps = Math.ceil(5 * Math.min(1, k * 1.2));
      const a = rnd() * Math.PI * 2;
      for (let j = 0; j < steps; j++) {
        x += Math.cos(a + (rnd() - 0.5) * 1.4) * sp.fig * 0.05;
        y += Math.sin(a + (rnd() - 0.5) * 1.4) * sp.fig * 0.06;
        g.lineTo(x, y);
      }
    }
    g.stroke();
    // (light leaking through the seams as it nears bursting)
    if (k > 0.5) {
      g.globalAlpha = (k - 0.5) * 1.2;
      const glow = g.createRadialGradient(sp.x, feet - sp.fig * 0.5, 0, sp.x, feet - sp.fig * 0.5, sp.fig * 0.55);
      glow.addColorStop(0, 'rgba(255,240,200,.55)');
      glow.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = glow;
      g.fillRect(sp.x - sp.fig * 0.6, feet - sp.fig * 1.1, sp.fig * 1.2, sp.fig * 1.2);
      g.globalAlpha = 1;
    }
  }

  /** The reveal's hero and its burst (world px): the stone flying apart, dust, a flash; the hero on the plinth, stepping down, walking to
   *  its place; with motion reduced, the hero fading in at its place. */
  private drawReveal(g: CanvasRenderingContext2D, r: Reveal, at: { phase: string; k: number }, want: string[]): void {
    const hero = this.heroes.find((h) => h.kind === r.kind);
    if (!hero) return;
    const sp = r.statue;
    const feet = sp.y - sp.fig * PLINTH_H;
    // (on its plinth it is the statue's size; it grows to its own as it walks down the plain to the rows)
    let fig = sp.fig;
    const dir = Math.sign(r.dist) || 1;
    const since = this.now - r.start - GLIDE_MS - BURST * CRACK_MS;
    let x = sp.x;
    let y = feet;
    let alpha = 1;
    let row = 'idle';
    if (at.phase === 'glide' || (at.phase === 'crack' && at.k < BURST)) return;
    if (at.phase === 'fade') [x, y, alpha, fig] = [hero.spot.x, hero.spot.y, at.k, hero.spot.fig];
    else if (at.phase === 'crack') alpha = Math.min(1, (at.k - BURST) / (1 - BURST) * 1.5);
    else if (at.phase === 'step') {
      x = sp.x + dir * sp.slot * 0.3 * at.k;
      y = feet + (sp.y - feet) * at.k - Math.sin(Math.PI * at.k) * fig * 0.14;
    } else if (at.phase === 'walk') {
      [x, y, fig] = this.walkAt(r, at.k, hero.spot);
      row = 'walk';
    } else return;
    // (the burst: stone flying out and falling, dust rolling out, a flash, for a second and a half after it bursts)
    if (since >= 0 && since < 1600 && !this.reduced) {
      const s = since / 1000;
      g.globalAlpha = Math.max(0, 1 - s / 0.35) * 0.9;
      const fl = g.createRadialGradient(sp.x, feet - sp.fig * 0.5, 0, sp.x, feet - sp.fig * 0.5, sp.fig * 1.1);
      fl.addColorStop(0, 'rgba(255,250,235,1)');
      fl.addColorStop(1, 'rgba(255,250,235,0)');
      g.fillStyle = fl;
      g.fillRect(sp.x - sp.fig * 1.2, feet - sp.fig * 1.6, sp.fig * 2.4, sp.fig * 2.2);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI - Math.PI;
        const rr = sp.fig * (0.15 + 0.5 * Math.min(1, s / 1.2));
        g.globalAlpha = Math.max(0, 0.5 * (1 - s / 1.6));
        const dx = sp.x + Math.cos(a) * rr;
        const dy = sp.y - sp.fig * 0.12 + Math.sin(a) * rr * 0.25;
        const d = g.createRadialGradient(dx, dy, 0, dx, dy, sp.fig * 0.3);
        d.addColorStop(0, 'rgba(190,184,170,.8)');
        d.addColorStop(1, 'rgba(190,184,170,0)');
        g.fillStyle = d;
        g.fillRect(dx - sp.fig * 0.3, dy - sp.fig * 0.3, sp.fig * 0.6, sp.fig * 0.6);
      }
      const grav = sp.fig * 9;
      for (const f of fragmentsOf(r.kind)) {
        const fx = sp.x + f.x * sp.fig + (f.dx * sp.fig * s) / 100;
        const fy = Math.min(sp.y, feet + f.y * sp.fig + (f.dy * sp.fig * s) / 100 + 0.5 * grav * s * s);
        const size = f.size * sp.fig;
        g.globalAlpha = Math.max(0, 1 - s / 1.6);
        g.setTransform(1, 0, 0, 1, 0, 0);
        const k = this.res * this.cam!.s;
        const ox = this.res * (this.vw / 2 - this.cam!.x * this.cam!.s);
        const oy = this.res * (this.vh / 2 - this.cam!.y * this.cam!.s);
        const c = Math.cos(f.spin * s);
        const sn = Math.sin(f.spin * s);
        g.setTransform(k * c, k * sn, -k * sn, k * c, ox + k * fx, oy + k * fy);
        g.fillStyle = '#8d8a83';
        g.fillRect(-size / 2, -size / 2, size, size * 0.7);
        g.fillStyle = '#b5b1a7';
        g.fillRect(-size / 2, -size / 2, size, size * 0.2);
        g.setTransform(k, 0, 0, k, ox, oy);
      }
      g.globalAlpha = 1;
    }
    // (the hero itself, from its battle sheet: its idle, or its walk)
    const info = sheetInfo(hero.sheet) ?? sheetInfo(UNITS[hero.kind].sheet);
    if (!info) {
      want.push(hero.sheet);
      return;
    }
    const scale = fig / info.figure;
    const dw = info.w * scale;
    const dh = info.h * scale;
    const facing = row === 'walk' ? dir : -dir;
    const mirror = (facing > 0) !== info.facesRight;
    const ri = Math.max(0, info.rows.indexOf(row));
    const count = info.counts[row] ?? 1;
    const frame = row === 'walk' ? Math.floor(this.now / 110) % count : idleFrameAt(hero.sheet, count, this.now, hero.kind, this.reduced);
    const k = this.res * this.cam!.s;
    const ox = this.res * (this.vw / 2 - this.cam!.x * this.cam!.s);
    const oy = this.res * (this.vh / 2 - this.cam!.y * this.cam!.s);
    g.globalAlpha = alpha;
    g.setTransform(mirror ? -k : k, 0, 0, k, ox + k * x, oy + k * (y + fig * 0.04));
    g.drawImage(info.img, frame * info.w, ri * info.h, info.w, info.h, -dw / 2, -dh, dw, dh);
    g.setTransform(k, 0, 0, k, ox, oy);
    g.globalAlpha = 1;
  }

  /** An owned hero's plate: its name, its level and its stars, on a dark plate with a brass rim (CSS px times `res`). */
  private plateOf(kind: string, PLATE_W: number): HTMLCanvasElement {
    // (HERO-FIELD 2: no plate behind the words, only the name and level (and rank stars), each with a dark outline and a soft shadow so
    //  it reads on the plain)
    const m = this.meta!;
    const c = canvasOf(Math.round(PLATE_W * this.res), Math.round(PLATE_H * this.res));
    const g = c.getContext('2d')!;
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const outlined = (text: string, x: number, y: number, fill: string) => {
      g.shadowColor = 'rgba(0,0,0,.75)';
      g.shadowBlur = 3;
      g.strokeStyle = 'rgba(8,10,22,.92)';
      g.lineWidth = 2.6;
      g.strokeText(text, x, y);
      g.shadowBlur = 0;
      g.fillStyle = fill;
      g.fillText(text, x, y);
    };
    let size = 10;
    const name = heroName(kind);
    g.font = `700 ${size}px Georgia, serif`;
    while (size > 7.5 && g.measureText(name).width > PLATE_W - 6) g.font = `700 ${(size -= 0.5)}px Georgia, serif`;
    outlined(fitText(g, name, PLATE_W - 6), PLATE_W / 2, 6.5, '#ffefc8');
    const lv = `Lv ${levelOfKind(m, kind)}`;
    const rank = Math.min(takenRank(m, kind), MAX_RANK);
    g.font = '600 8.5px Georgia, serif';
    const lw = g.measureText(lv).width;
    const sw = rank * 7;
    const x0 = PLATE_W / 2 - (lw + (rank ? 3 + sw : 0)) / 2;
    g.textAlign = 'left';
    outlined(lv, x0, 15.5, '#d8e8ff');
    for (let i = 0; i < rank; i++) {
      star(g, x0 + lw + 6.5 + i * 7, 15, 4, 'rgba(8,10,22,.9)');
      star(g, x0 + lw + 6.5 + i * 7, 15, 3.2, '#ffd36a');
    }
    return c;
  }
}

/** A picture the field draws: a canvas, or the bitmap it is turned into once ready. */
type Pic = HTMLCanvasElement | ImageBitmap;

/** Keep a canvas just made in `map` under `key`, and swap in its bitmap once the browser has made it (a bitmap is drawn far faster than a
 *  small canvas, which the page hands to the graphics card again at each draw). Returns the canvas, to draw meanwhile. */
function bake<K>(map: Map<K, Pic>, key: K, c: HTMLCanvasElement, done?: (b: ImageBitmap) => void): HTMLCanvasElement {
  map.set(key, c);
  if (typeof createImageBitmap === 'function')
    void createImageBitmap(c).then(
      (b) => {
        // (only if it is still the one kept: the plates are made again as the save changes)
        if (map.get(key) === c) map.set(key, b);
        done?.(b);
      },
      () => {},
    );
  return c;
}

/** Turn a figure on a canvas to stone in place: each pixel's light kept as the stone's light and shade, the colour taken away, and the
 *  owner's painted stone (`tex`, tiled, from a place fixed for a hero) laid in its place, lit and shaded by that light; without it, a cool
 *  grey with a fine grain. Its edge is left as it was. */
function toStone(g: CanvasRenderingContext2D, W: number, H: number, kind: string, tex: ImageData | null = null): void {
  const d = g.getImageData(0, 0, W, H);
  const p = d.data;
  const seed = [...kind].reduce((a, ch) => a * 31 + ch.charCodeAt(0), 11);
  const rnd = seeded(seed);
  const [ox, oy] = [Math.abs(seed) % 256, Math.abs(seed >> 8) % 256];
  for (let i = 0; i < p.length; i += 4) {
    if (p[i + 3] < 8) continue;
    const lum = (0.3 * p[i] + 0.59 * p[i + 1] + 0.11 * p[i + 2]) / 255;
    if (tex) {
      // (the stone's own colour, lit by the figure's shading: its darks deep enough that a face and a weapon still read at the crowd's size)
      const x = ((i / 4) % W) + ox;
      const y = Math.floor(i / 4 / W) + oy;
      const t = ((y % tex.height) * tex.width + (x % tex.width)) * 4;
      const shade = 0.3 + 1.05 * Math.pow(lum, 0.85);
      p[i] = Math.min(255, tex.data[t] * shade);
      p[i + 1] = Math.min(255, tex.data[t + 1] * shade);
      p[i + 2] = Math.min(255, tex.data[t + 2] * shade);
      p[i + 3] = p[i + 3] > 120 ? 255 : p[i + 3];
      continue;
    }
    // (the light squeezed into stone's narrow range, a little grain on it)
    const v = 70 + 120 * Math.pow(lum, 0.8) + (rnd() - 0.5) * 18;
    p[i] = Math.max(0, Math.min(255, v + 4));
    p[i + 1] = Math.max(0, Math.min(255, v + 2));
    p[i + 2] = Math.max(0, Math.min(255, v - 3));
    p[i + 3] = p[i + 3] > 120 ? 255 : p[i + 3];
  }
  g.putImageData(d, 0, 0);
}

/** The one veiled statue every secret hero shares (SECRET-HEROES: no hero's own outline): a hooded figure under a draped cloth, in the same
 *  stone, a "?" carved on its breast. A stand-in in code until the painted one lands. */
function veiledStone(): HTMLCanvasElement {
  const W = 60;
  const H = 100;
  const c = canvasOf(W, H);
  const g = c.getContext('2d', { willReadFrequently: true })!;
  const path = new Path2D();
  // (a hood, shoulders and a cloth falling to the feet, wider at its foot)
  path.moveTo(W * 0.5, 4);
  path.bezierCurveTo(W * 0.72, 4, W * 0.76, 22, W * 0.7, 30);
  path.bezierCurveTo(W * 0.9, 36, W * 0.94, 50, W * 0.9, 64);
  path.lineTo(W * 0.98, H);
  path.lineTo(W * 0.02, H);
  path.lineTo(W * 0.1, 64);
  path.bezierCurveTo(W * 0.06, 50, W * 0.1, 36, W * 0.3, 30);
  path.bezierCurveTo(W * 0.24, 22, W * 0.28, 4, W * 0.5, 4);
  path.closePath();
  const shade = g.createLinearGradient(0, 0, W, H);
  shade.addColorStop(0, '#c4c0b6');
  shade.addColorStop(0.55, '#8e8b84');
  shade.addColorStop(1, '#5c5a55');
  g.fillStyle = shade;
  g.fill(path);
  // (the hood's dark opening, and the cloth's folds)
  g.fillStyle = 'rgba(30,28,26,.75)';
  g.beginPath();
  g.ellipse(W * 0.5, 20, W * 0.12, 9, 0, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(40,38,34,.45)';
  g.lineWidth = 1.2;
  for (const fx of [0.3, 0.42, 0.58, 0.72]) {
    g.beginPath();
    g.moveTo(W * fx, 40);
    g.quadraticCurveTo(W * (fx + (fx < 0.5 ? -0.05 : 0.05)), 70, W * (fx + (fx < 0.5 ? -0.1 : 0.1)), H - 2);
    g.stroke();
  }
  g.font = '700 22px Georgia, serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = 'rgba(235,230,215,.5)';
  g.fillText('?', W * 0.5 + 0.8, 52 + 0.8);
  g.fillStyle = '#3a3733';
  g.fillText('?', W * 0.5, 52);
  toStone(g, W, H, 'secret');
  return c;
}

/** The plain's still picture (the stand-in): a deep indigo dusk over a misty silver-blue meadow, a gold glow on the horizon, far
 *  standing stones and arches at either side. */
export function paintPlain(g: CanvasRenderingContext2D, W: number, H: number): void {
  const horizon = H * SKY_SHARE;
  const sky = g.createLinearGradient(0, 0, 0, horizon + 20);
  sky.addColorStop(0, '#120b2a');
  sky.addColorStop(0.55, '#2b2156');
  sky.addColorStop(1, '#6b5a8e');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, horizon + 20);
  // (the gold glow low in the middle of the sky)
  const sun = g.createRadialGradient(W / 2, horizon, 10, W / 2, horizon, W * 0.45);
  sun.addColorStop(0, 'rgba(255,220,150,.75)');
  sun.addColorStop(0.3, 'rgba(240,180,140,.28)');
  sun.addColorStop(1, 'rgba(240,180,140,0)');
  g.fillStyle = sun;
  g.fillRect(0, 0, W, horizon + 40);
  // (faint stars)
  for (let i = 0; i < 60; i++) {
    const x = ((i * 977) % 1000) / 1000 * W;
    const y = ((i * 613) % 1000) / 1000 * horizon * 0.8;
    g.fillStyle = `rgba(230,235,255,${0.25 + ((i * 37) % 10) / 25})`;
    g.fillRect(x, y, 1.2, 1.2);
  }
  // (the far hills, in layers fading into the haze)
  const hills = (base: number, amp: number, col: string, seed: number) => {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, base + Math.sin(x / (90 + seed * 20) + seed) * amp + Math.sin(x / 37 + seed * 3) * amp * 0.3);
    g.lineTo(W, H);
    g.closePath();
    g.fill();
  };
  hills(horizon - 8, 10, '#3c3a6e', 1);
  // (standing stones and broken arches on the far left and right)
  g.fillStyle = '#2a2850';
  const stone = (x: number, w: number, hgt: number) => g.fillRect(x, horizon - hgt, w, hgt + 6);
  for (const [x, w, hgt] of [[0.04, 7, 26], [0.07, 9, 34], [0.1, 6, 22], [0.88, 8, 30], [0.92, 10, 38], [0.95, 6, 24]] as const) stone(x * W, w, hgt);
  for (const ax of [0.15, 0.82]) {
    g.beginPath();
    g.moveTo(ax * W - 18, horizon + 4);
    g.lineTo(ax * W - 18, horizon - 26);
    g.arc(ax * W, horizon - 26, 18, Math.PI, 0);
    g.lineTo(ax * W + 18, horizon + 4);
    g.lineTo(ax * W + 11, horizon + 4);
    g.lineTo(ax * W + 11, horizon - 26);
    g.arc(ax * W, horizon - 26, 11, 0, Math.PI, true);
    g.lineTo(ax * W - 11, horizon + 4);
    g.closePath();
    g.fill();
  }
  hills(horizon + 4, 6, '#4a5a8a', 2);
  // (the meadow: silver-blue, lighter in the middle distance, darker at the front)
  const meadow = g.createLinearGradient(0, horizon, 0, H);
  meadow.addColorStop(0, '#5f74a6');
  meadow.addColorStop(0.25, '#465e8c');
  meadow.addColorStop(0.7, '#2c3f66');
  meadow.addColorStop(1, '#1a2744');
  g.fillStyle = meadow;
  g.fillRect(0, horizon + 10, W, H - horizon - 10);
  // (the haze where the meadow meets the sky)
  const haze = g.createLinearGradient(0, horizon - 30, 0, horizon + 60);
  haze.addColorStop(0, 'rgba(200,210,255,0)');
  haze.addColorStop(0.5, 'rgba(210,215,250,.45)');
  haze.addColorStop(1, 'rgba(200,210,255,0)');
  g.fillStyle = haze;
  g.fillRect(0, horizon - 30, W, 90);
  // (soft light pools on the grass, and tufts of pale grass)
  for (let i = 0; i < 9; i++) {
    const x = ((i * 431 + 120) % 1000) / 1000 * W;
    const y = horizon + 40 + ((i * 271) % 1000) / 1000 * (H - horizon - 60);
    const pool = g.createRadialGradient(x, y, 4, x, y, 120);
    pool.addColorStop(0, 'rgba(170,200,255,.14)');
    pool.addColorStop(1, 'rgba(170,200,255,0)');
    g.fillStyle = pool;
    g.beginPath();
    g.ellipse(x, y, 160, 50, 0, 0, Math.PI * 2);
    g.fill();
  }
  g.strokeStyle = 'rgba(190,215,255,.16)';
  g.lineWidth = 1;
  for (let i = 0; i < 520; i++) {
    const x = ((i * 7919) % 10000) / 10000 * W;
    const y = horizon + 20 + ((i * 104729) % 10000) / 10000 * (H - horizon - 20);
    const l = 3 + (y / H) * 6;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + ((i % 3) - 1) * 1.5, y - l);
    g.stroke();
  }
  // (a vignette, darker at the field's far ends and its foot)
  const vig = g.createLinearGradient(0, 0, W, 0);
  vig.addColorStop(0, 'rgba(8,6,20,.45)');
  vig.addColorStop(0.12, 'rgba(8,6,20,0)');
  vig.addColorStop(0.88, 'rgba(8,6,20,0)');
  vig.addColorStop(1, 'rgba(8,6,20,.45)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);
}

/** A faint rune: an abstract carved mark of a few strokes, glowing cyan-gold. */
function drawRune(g: CanvasRenderingContext2D, x: number, y: number, r: number, k: number, glow: number): void {
  g.save();
  g.translate(x, y);
  g.strokeStyle = `rgba(170,240,255,${glow})`;
  g.shadowColor = 'rgba(160,230,255,.9)';
  g.shadowBlur = 6;
  g.lineWidth = 1.2;
  g.beginPath();
  const shapes: (() => void)[] = [
    () => { g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(0, -r * 0.3); g.lineTo(r * 0.6, -r * 0.8); },
    () => { g.moveTo(-r * 0.6, r); g.lineTo(0, -r); g.lineTo(r * 0.6, r); g.moveTo(-r * 0.3, r * 0.2); g.lineTo(r * 0.3, r * 0.2); },
    () => { g.arc(0, 0, r * 0.7, 0, Math.PI * 2); g.moveTo(0, -r); g.lineTo(0, r); },
    () => { g.moveTo(-r * 0.6, -r); g.lineTo(r * 0.6, r); g.moveTo(r * 0.6, -r); g.lineTo(-r * 0.6, r); },
    () => { g.moveTo(-r * 0.5, -r); g.lineTo(r * 0.5, 0); g.lineTo(-r * 0.5, r); },
    () => { g.moveTo(0, -r); g.lineTo(0, r); g.moveTo(-r * 0.6, -r * 0.4); g.lineTo(r * 0.6, -r * 0.4); g.moveTo(-r * 0.6, r * 0.3); g.lineTo(r * 0.6, r * 0.3); },
  ];
  shapes[k % shapes.length]();
  g.stroke();
  g.restore();
}

/** The gold chevron over a hero with a step ready (screen px). */
function drawChevron(g: CanvasRenderingContext2D, x: number, y: number, r: number): void {
  g.save();
  g.fillStyle = 'rgba(20,14,6,.75)';
  g.beginPath();
  g.arc(x, y, r + 3, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = '#ffd36a';
  g.lineWidth = 3;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x - r * 0.6, y + r * 0.25);
  g.lineTo(x, y - r * 0.4);
  g.lineTo(x + r * 0.6, y + r * 0.25);
  g.stroke();
  g.restore();
}

/** A five-pointed star, filled. */
function star(g: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string): void {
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
}

/** A word cut with an ellipsis to fit a width. */
function fitText(g: CanvasRenderingContext2D, s: string, w: number): string {
  if (g.measureText(s).width <= w) return s;
  let t = s;
  while (t.length > 1 && g.measureText(`${t}…`).width > w) t = t.slice(0, -1);
  return `${t}…`;
}
