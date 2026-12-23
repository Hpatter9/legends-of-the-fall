// HERO-FIELD (docs/notes/hero-field.md): the Heroes tab, in place of the Tavern. The owner: "an ethereal field with all the heroes
// lined up ... shadowed figures representing the heroes we don't have yet ... pan left or right and be zoomed ... 2 screens wide ... idle
// pose ... ethereal background animated ... clicking them would bring up the card."
//
// One canvas, a screen or more wide (`heroFieldRules.ts`): the owner's painted spirit plain with drifting motes, breathing light
// shafts, glowing runes and mist; every hero in the game on it. HERO-FIELD 2 (docs/notes/hero-field-2.md): the owned stand in two or
// three rows along its front, each playing its battle sheet's idle with its name and level under its feet (no plate behind the words);
// RAVENS stage 3 (docs/notes/ravens-3.md, in place of HERO-ROW's statues): each hero still to answer the keep's pleas is a distant
// silhouette by a far campfire on the horizon behind them all, a raven perched by it and "Pleas 7/14" under it, nearest to answering in
// front and in the middle; a secret hero is a raven circling over its fire with "???". The field is as wide as the rows need, panned
// sideways. A tap on an owned hero opens its sheet, its gold chevron opens its next step, a tap on a far fire opens the hero's card with its
// letters. When a hero answers, the next time the field is opened it rises from its fire and walks in along the road holding its letter, to
// its place in the rows, once (what was last shown is kept in the browser's storage, `ARRIVALS_KEY`). The places on the horizon are the
// statues' (`clumpField`'s crowd, whose names the layout keeps). Looks only: it reads the meta and changes nothing.
//
// Cheap on a phone (COOL-RUN): only heroes on the screen are drawn and move; the plain is drawn once and copied; the loop runs at 30 frames
// a second at rest and 60 only while a finger moves the field (30 on the saver), not at all while the page is hidden; a far hero's silhouette
// and its words, and a plate, are made once, a few a frame, as they first come into view; the fires and ravens are small pictures made once. With reduced motion nothing moves: the field is drawn once a change.

import { MAX_RANK, heroRank, takenRank, type Meta } from './sim/meta';
import { ALL_HEROES, UNITS } from './sim/units';
import { heroName } from './sim/heroNames';
import { levelOfKind } from './sim/levels';
import { kindPower } from './sim/power';
import { markReady } from './sim/upgradesReady';
import { lookSheet } from './render/awakenLook';
import { gradeOfRank } from './render/tavernSpots';
import { idleBox, loadSomeSheets, needSheets, sheetInfo } from './render/sheets';
import { breath, idleFrameAt } from './render/calmIdleRules';
import { canvasOf } from './render/smallRig';
import { loadImage } from './render/loadImage';
import { FIELD_ART } from './heroFieldArtData';
import { FrameGate } from './coolRules';
import { saverOn } from './settings';
import { menuFoot, menuNote, menuWell, ornateMenu } from './ornateMenu';
import {
  boxOnScreen, chevronAt, clampCam, clumpField, hillTiles, HILLS_FADE, paintingTiles, PLAIN_PX, PLINTH_H, PLINTH_W, plateWidth, fieldFps, fieldOrder, fieldRes, homeCam,
  onScreen, SKY_SHARE, statueBox, tapChevron, tapHero, tapStatue, type Cam, type Spot, type StatueSpot,
} from './heroFieldRules';
import {
  ARRIVALS_KEY, CLOSE_MS, circling, flicker, horizonOrder, horizonWords, kindHash, revealAt, revealsDue, roadAt, roadBend, roadLength,
  ravenArtToLoad, secretKind, type HorizonWords,
} from './heroHorizonRules';
import { RAVEN_CLASSES, ravenClassAt } from './ravenShared';
import { secretFigure } from './secretView';
import { lettersBlock } from './heroLettersView';
import { isMythic } from './sim/mythicRules';
import fireBaseUrl from './art/camp/campfire-base.webp';
import fireFlameUrl from './art/camp/campfire-flame.webp';
import { CAMPFIRE } from './render/campfireData';
import { mapTick } from './render/sound';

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
  /** The Rookery (a far hero's card, for a hero who answers to pleas). */
  onRecruit?(): void;
}

/** An owned hero's name and level under its feet, at the screen's size (CSS px). */
const PLATE_H = 20;
/** The title's room (CSS px, as heroField.css lays it). */
const HEAD_PX = 40;
/** RAVENS stage 4's paintings, wired in by file name before they exist (docs/design/ravens.md; `RAVEN_ART` in `heroHorizonRules.ts`): only
 *  those the build found are asked for (FIX-FIRST-HOUR), the rest keep their stand-ins. */
const RAVEN_FILES = ravenArtToLoad(typeof __RAVEN_ART__ !== 'undefined' ? __RAVEN_ART__ : []);
/** A far hero's still picture's box, in shares of its figure from its feet (x0, y0 its top left), and its pixels a share. */
const STILL = { x0: -0.78, y0: -1.06, w: 1.56, h: 1.2 } as const;
const STILL_PX = 84;
/** Where the ground line lies in stage 4's frames, as a share of a cell's height down from its top (docs/notes/ravens-art-prompts.md): a
 *  far fire's base at 80%, a perched raven's feet at 85%. */
const FAR_FIRE_GROUND = 0.8;
const PERCH_GROUND = 0.85;
/** How far back on the horizon (`StatueSpot.far`, 0 the nearest row to 1 the farthest) a fire's flame still moves. */
const FLAMES_FAR = 0.5;
/** How many far heroes' silhouettes or words, or plates, are made in one frame at most, so a first look never stops the page. */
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

/** RAVENS: a hero on the horizon: its place (`spot`, the statues' old place: the foot of its words, the figure standing over them), what it
 *  says, and, while the horizon closes up after an arrival, where it stood before (`from`). */
interface Statue {
  kind: string;
  spot: StatueSpot;
  words: HorizonWords;
  from?: [number, number];
}

/** An arrival playing: the hero who answered, the far place it rises from, when it began (the field's clock), the camera as it began, and
 *  the road in (its bend and length). */
interface Reveal {
  kind: string;
  statue: StatueSpot;
  start: number;
  /** The camera as the arrival began: it leans in on the far fire (`REVEAL_ZOOM`) for the rise and eases back out as the hero walks in. */
  camX: number;
  camY: number;
  camS: number;
  dist: number;
  bend: [number, number];
  closed: boolean;
}

/** What the field last showed on the horizon (`ARRIVALS_KEY`, the statues' own key), or null on a first look or with no storage. */
function readStatues(): string[] | null {
  try {
    const v = localStorage.getItem(ARRIVALS_KEY);
    return v ? (JSON.parse(v) as string[]) : null;
  } catch {
    return null;
  }
}
function writeStatues(kinds: readonly string[]): void {
  try {
    localStorage.setItem(ARRIVALS_KEY, JSON.stringify(kinds));
  } catch {
    // (no storage: an arrival may not play, or play again; nothing else is lost)
  }
}
/** How near the camera leans in on a far fire for a hero's rise (the zoom; the field's own is 1 to 2.4). */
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
  /** The owned heroes, strongest first, and one far fire for each hero still to answer (RAVENS), nearest to answering first. */
  private heroes: Hero[] = [];
  private statues: Statue[] = [];
  /** The heroes still to answer, by kind, in the horizon's order. */
  private lockedKinds: string[] = [];
  /** RAVENS: the arrivals still to play (heroes who answered since the horizon was last shown), the one playing, and when the horizon's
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
  /** RAVENS: the far fires' and the ravens' pictures. The fire stands in from OVERLOOK-FIRE's Blender campfire (its base and its sixteen
   *  flame frames) until stage 4's `campfire-far.webp` lands; the ravens and the letter are drawn in code until `raven-perch.webp`,
   *  `raven-fly.webp` and `letter-sealed.webp` land (`RAVEN_ART`). Null until each has loaded. */
  private fireBase: Sized | null = null;
  private fireFlame: Sized | null = null;
  private farFire: Sized | null = null;
  private ravenPerch: Sized | null = null;
  private ravenFly: Sized | null = null;
  private letterArt: Sized | null = null;
  private figures: Sized | null = null;
  private hills: HTMLImageElement | null = null;
  /** The small pictures the horizon is drawn with, made once: a fire's glow, and the stand-in ravens (perched, wings up, wings down) and
   *  letter. */
  private farKit: { glow: Pic; perch: Pic; up: Pic; down: Pic; letter: Pic } | null = null;
  /** Each far hero's still picture (`farStill`), by kind: made once, made again as a painting lands. */
  private stills = new Map<string, { pic: Pic } | null>();
  private stripe = 0;
  backDraws = 0;
  /** Each far hero's silhouette (its first idle frame in shadow, lit warm on its fire's side), by kind; and each one's words at its size
   *  on the screen. */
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
    // (RAVENS: the far fires' stand-in (OVERLOOK-FIRE's campfire) and stage 4's paintings by file name, each laid as it loads; a painting
    //  not there yet (a 404) leaves its stand-in)
    // (each made a bitmap once loaded: drawn every frame, sixty times over, an image element can be decoded again on the frame)
    const got = (set: (im: Sized) => void) => (im: HTMLImageElement) => {
      const done = (p: Sized) => {
        set(p);
        this.stills.clear();
        this.kick();
      };
      if (typeof createImageBitmap !== 'function') return done(sized(im));
      void createImageBitmap(im).then((b) => done(sized(b)), () => done(sized(im)));
    };
    if (RAVEN_FILES.fire) void loadImage(RAVEN_FILES.fire).then(got((im) => (this.farFire = im)), () => {});
    else {
      void loadImage(fireBaseUrl).then(got((im) => (this.fireBase = im)), () => {});
      void loadImage(fireFlameUrl).then(got((im) => (this.fireFlame = im)), () => {});
    }
    // (the painted figures: a far hero waits for them rather than asking for its own sheet)
    if (RAVEN_FILES.figures) void loadImage(RAVEN_FILES.figures).then(got((im) => {
      this.figures = im;
      this.stones.clear();
    }), () => {});
    // (the painted hills, laid along the plain's far edge as they load)
    if (RAVEN_FILES.hills) void loadImage(RAVEN_FILES.hills).then((im) => {
      this.hills = im;
      this.plainKey = '';
      this.kick();
    }, () => {});
    if (RAVEN_FILES.perch) void loadImage(RAVEN_FILES.perch).then(got((im) => (this.ravenPerch = im)), () => {});
    if (RAVEN_FILES.fly) void loadImage(RAVEN_FILES.fly).then(got((im) => (this.ravenFly = im)), () => {});
    if (RAVEN_FILES.letter) void loadImage(RAVEN_FILES.letter).then(got((im) => (this.letterArt = im)), () => {});
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(() => this.fit()).observe(this.root);
  }

  update(meta: Meta): void {
    this.meta = meta;
    const owned = new Set(ALL_HEROES.filter((k) => meta.unlocked.includes(k)));
    this.count.textContent = `${owned.size} of ${ALL_HEROES.length} heroes`;
    const order = fieldOrder(ALL_HEROES, owned, (k) => kindPower(meta, k)).filter((k) => owned.has(k));
    this.heroes = order.map((kind) => ({ kind, owned: true, spot: { x: 0, y: 0, fig: 0, row: 0, slot: 0 }, ready: markReady(meta, kind), sheet: UNITS[kind].sheet }));
    this.lockedKinds = horizonOrder(meta, ALL_HEROES);
    // (RAVENS: the heroes who answered since the horizon was last shown walk in, once, the next time the field is seen; on a first look
    //  there is nothing to play, and what is shown is noted. The Rookery shows the answer itself and never writes the list)
    const shown = readStatues();
    const due = revealsDue(shown, owned).filter((k) => k !== this.reveal?.kind && !this.due.includes(k));
    if (!shown) writeStatues(this.lockedKinds);
    this.due.push(...due);
    // (each owned hero's plate and each far hero's words are made again: a level, stars or pleas may have moved)
    this.plates.clear();
    this.plinths.clear();
    const n = this.lockedKinds.length;
    this.canvas.setAttribute('aria-label', `The Hero Field: ${owned.size} of ${ALL_HEROES.length} heroes. Tap a hero for its card.${n ? ` ${n} far ${n === 1 ? 'fire burns' : 'fires burn'} on the horizon for the heroes your ravens still plead with: tap one for its letters.` : ''}`);
    this.lay();
    this.kick();
    if (this.active) this.nextReveal();
  }

  /** The owned heroes not standing in the rows now: one arriving until it has walked in, and those still to arrive (at their far fire still). */
  private awayFromRow(): Set<string> {
    const r = this.reveal;
    const at = r ? revealAt(this.now - r.start, r.dist, this.reduced) : null;
    return new Set([...this.due, ...(r && at && at.phase !== 'close' && at.phase !== 'done' ? [r.kind] : [])]);
  }

  /** For the tools: how many heroes are still to answer (one far fire each). */
  get locked(): number {
    return this.lockedKinds.length;
  }

  /** The heroes on the horizon now: those still to answer, and (in front of them) any whose arrival is still to play or playing, so it is
   *  there to rise from its fire. */
  private statueKinds(): string[] {
    const r = this.reveal && !this.reveal.closed ? [this.reveal.kind] : [];
    return [...r, ...this.due, ...this.lockedKinds];
  }



  /** The field's size and the heroes' places, for the page's size now. */
  private lay(): void {
    if (!this.vw || !this.meta) return;
    // (HERO-FIELD 2: the owned in two or three rows, the far fires on the horizon behind them (RAVENS, in the statues' places), the field as
    //  wide as the rows need; the title over the sky by its size in heroField.css: measured, it reads 0 on a page not yet laid out)
    // (a far fire for each hero still to answer, and in front of them for each still to arrive, so it is there to rise from)
    const kinds = this.statueKinds();
    const lay = clumpField(this.heroes.length, kinds.length, this.vw, this.vh, Math.max(this.vh * SKY_SHARE, HEAD_PX + 34), this.meta.seed ?? 1);
    ({ w: this.w, h: this.h } = lay);
    const was = new Map(this.statues.map((st) => [st.kind, [st.spot.x, st.spot.y] as [number, number]]));
    this.statues = kinds.map((kind, i) => ({ kind, spot: lay.statues[i], words: horizonWords(this.meta!, kind), ...(was.has(kind) ? { from: was.get(kind) } : {}) }));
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
    if (chev) {
      mapTick();
      return this.hooks.onRise(chev.kind);
    }
    // (an owned hero first: they stand in front of the horizon)
    const away = this.awayFromRow();
    const inRows = this.heroes.filter((h) => !away.has(h.kind));
    const i = tapHero(p, s, inRows.map((h) => h.spot));
    if (i >= 0) {
      mapTick();
      return this.hooks.onPick(inRows[i].kind);
    }
    const j = tapStatue(p, s, this.statues.map((st) => st.spot));
    if (j >= 0 && this.statues[j].kind !== this.reveal?.kind && !this.due.includes(this.statues[j].kind)) {
      mapTick();
      this.openStatue(this.statues[j].words);
    }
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

  /** RAVENS: a far hero's card, a standard ornate card: the hero's class, how it answers, its pleas as words and a bar, and its Letters, the
   *  replies its ravens brought back so far, one a plea milestone, in order (a secret hero's: its figure, "???" and its hint, nothing
   *  more). Its one button is the Rookery, where the ravens are sent; a secret's has none. */
  private openStatue(w: HorizonWords): void {
    const menu = ornateMenu({ id: 'hfStatue', eyebrow: w.secret ? secretKind(w.kind) : 'Your ravens plead with', title: w.name, asked: true });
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
    if (w.letters.length) menu.body.append(lettersBlock(w.letters));
    // (a tale's hero is met at the end of its tale; a mythic's own hint says enough)
    if (w.secret && !isMythic(w.kind)) menuNote(menu.body, 'A secret, for now: it is met at the end of a tale.');
    menuFoot(menu, {
      back: { word: 'close' },
      ...(!w.secret && this.hooks.onRecruit ? { primary: { label: 'To the Rookery', onClick: () => { menu.close(); this.hooks.onRecruit!(); } } } : {}),
    });
  }

  /* ------------------------------------------------------------ the arrival (RAVENS, in place of the statue's crack) */

  /** Start the next arrival due, if none is playing: the hero's far fire is laid in front of the others, and the horizon is noted at once
   *  as shown (so it plays once, even if the page is left half way). */
  private nextReveal(): void {
    if (this.reveal || !this.due.length || !this.cam || !this.vw) return;
    const kind = this.due.shift()!;
    // (its fire laid in front of the others: the arrival is set first, so the layout stands it there)
    const rv: Reveal = { kind, statue: { x: 0, y: 0, fig: 0, slot: 0, row: 0, far: 0 }, start: this.now, camX: this.cam.x, camY: this.cam.y, camS: this.cam.s, dist: 0, bend: [0, 0], closed: false };
    this.reveal = rv;
    this.lay();
    const st = this.statues.find((x) => x.kind === kind);
    const hero = this.heroes.find((h) => h.kind === kind);
    if (!st || !hero) {
      this.reveal = null;
      return this.nextReveal();
    }
    // (the road in: from its fire down the plain to its place, bending once to the side; its length, signed by which way it walks across)
    const from = this.farFeet(st.spot);
    const to: [number, number] = [hero.spot.x, hero.spot.y];
    const bend = roadBend(from, to, this.w / 2);
    Object.assign(rv, { statue: { ...st.spot }, bend, dist: (to[0] < from[0] ? -1 : 1) * roadLength(from, to, bend) });
    writeStatues([...this.due, ...this.lockedKinds]);
    this.kick();
  }

  /** Where a far hero stands: its feet, over its words. */
  private farFeet(sp: StatueSpot): [number, number] {
    return [sp.x, sp.y - sp.fig * PLINTH_H];
  }

  /** For the tools: the arrival playing, its phase and how far through. */
  revealNow(): { kind: string; phase: string; k: number } | null {
    if (!this.reveal) return null;
    const r = revealAt(this.now - this.reveal.start, this.reveal.dist, this.reduced);
    return { kind: this.reveal.kind, ...r };
  }

  /** An arrival skipped (a finger on the field): the hero takes its place at once. */
  private skipReveal(): void {
    if (!this.reveal) return;
    this.due = [];
    this.reveal = null;
    writeStatues(this.lockedKinds);
    this.lay();
    for (const st of this.statues) delete st.from;
    this.kick();
  }

  /** Move the arrival on: the camera with it, the horizon closing up as its close begins, and the next one after. */
  private stepReveal(): void {
    const r = this.reveal;
    if (!r || !this.cam) return;
    const at = revealAt(this.now - r.start, r.dist, this.reduced);
    const hero = this.heroes.find((h) => h.kind === r.kind);
    const sp = r.statue;
    // (the camera glides to the far fire and leans in on it, holds through the rise, then follows the hero in along the road as it eases
    //  back out to the field's whole height; with motion reduced it simply looks at the hero's place)
    const z = REVEAL_ZOOM;
    const sy = sp.y - sp.fig * 0.6;
    let [x, y, s] = [this.cam.x, this.cam.y, this.cam.s];
    if (at.phase === 'glide') [x, y, s] = [r.camX + (sp.x - r.camX) * ease(at.k), r.camY + (sy - r.camY) * ease(at.k), r.camS + (z - r.camS) * ease(at.k)];
    else if (at.phase === 'rise') [x, y, s] = [sp.x, sy, z];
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

  /** Where the walking hero is, and how tall: along the road from its far fire to its place in the rows, growing from its size on the
   *  horizon to its own as it comes nearer. */
  private walkAt(r: Reveal, k: number, to: Spot): [number, number, number] {
    const from = this.farFeet(r.statue);
    const [x, y] = roadAt(from, [to.x, to.y], r.bend, k);
    const f0 = r.statue.fig;
    return [x, y, f0 + (to.fig - f0) * k];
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
    // (RAVENS: the horizon, behind the owned, back to front: each hero still to answer a silhouette by its far fire, a raven perched by it
    //  and its pleas under it; a secret a raven circling over its fire with "???". The farther back, the fainter, as if through the plain's
    //  haze; only those on the screen. The horizon closing up after an arrival slides them to their new places)
    const r = this.reveal;
    const at = r ? revealAt(this.now - r.start, r.dist, this.reduced) : null;
    const slide = this.statues.some((st) => st.from) ? ease(Math.min(1, (this.now - this.closeAt) / CLOSE_MS)) : 1;
    const order = this.statues.map((st) => ({ st, sp: st.from && slide < 1 ? { ...st.spot, x: st.from[0] + (st.spot.x - st.from[0]) * slide, y: st.from[1] + (st.spot.y - st.from[1]) * slide } : st.spot }));
    order.sort((a, b) => a.sp.y - b.sp.y || a.sp.x - b.sp.x);
    this.statuesDrawn = 0;
    const kit = this.horizonKit();
    for (const { st, sp } of order) {
      if (!boxOnScreen(statueBox(sp), cam, this.vw, this.vh)) continue;
      // (the hero arriving: its silhouette until it rises (the rise draws it in colour), its fire dying as it walks away, its words gone)
      let figure = 1;
      let fire = 1;
      let words = 1;
      if (r && st.kind === r.kind && at) {
        if (at.phase === 'fade') [figure, fire, words] = [1 - at.k, 1 - at.k, 1 - at.k];
        else if (at.phase === 'rise') [figure, words] = [1 - at.k, 1 - at.k];
        else if (at.phase === 'walk' || at.phase === 'close' || at.phase === 'done') [figure, fire, words] = [0, at.phase === 'walk' ? 1 - at.k : 0, 0];
      }
      const haze = 1 - 0.45 * sp.far;
      const [fx0, feet] = this.farFeet(sp);
      const side = kindHash(st.kind, 3) < 0.5 ? -1 : 1;
      const secret = st.words.secret;
      // (a far hero at rest: its still picture (its shadow, its fire's glow and base, its silhouette, its perched raven: made once), then the
      //  fire's moving flame, a secret's circling raven and its words; three pieces a hero where there were seven, as sixty on the screen
      //  cost a phone its frame. The hero arriving is drawn piece by piece below, each piece fading on its own)
      if (!(r && st.kind === r.kind)) {
        let still = this.stills.get(st.kind);
        if (still === undefined && made < MAKE_PER_FRAME) {
          still = this.farStill(st.kind, side, secret, sp.far);
          made++;
        }
        if (!still) {
          this.dirty = true;
          continue;
        }
        const f = sp.fig;
        g.globalAlpha = haze;
        g.drawImage(still.pic, sp.x + STILL.x0 * f, feet + STILL.y0 * f, STILL.w * f, STILL.h * f);
        // (the nearer half of the horizon's flames move; the farther half burn still, a flame laid in its still picture: small and hazy
        //  that far back, and half the flames to draw)
        const fx = secret ? fx0 : fx0 + side * f * 0.4;
        if (sp.far < FLAMES_FAR) this.drawFarFire(g, fx, feet, f * 0.42, t, st.kind, 'flame');
        if (secret) {
          const c = circling(t, st.kind);
          this.drawRaven(g, sp.x + c.dx * f * 0.42, feet - f * 0.95 + c.dy * f * 0.42, f * 0.24, c.right, t, true);
        }
        this.statuesDrawn++;
        this.drawWords(g, st, sp, 1, haze, made < MAKE_PER_FRAME) && made++;
        g.globalAlpha = 1;
        continue;
      }
      g.globalAlpha = 0.5 * haze * Math.max(figure, fire);
      g.drawImage(this.sprites().shadow, sp.x - sp.fig * 0.5, feet - sp.fig * 0.05, sp.fig, sp.fig * 0.14);
      // (the far fire: its glow on the plain, then the fire itself; a secret's burns on the spot it would stand)
      const fx = secret ? fx0 : fx0 + side * sp.fig * 0.4;
      if (fire > 0) {
        // (a plain warm wash, not an additive one: sixty fires lit additively cost a phone a frame's budget)
        g.globalAlpha = 0.42 * flicker(t, st.kind) * haze * fire;
        g.drawImage(kit.glow, fx - sp.fig * 0.5, feet - sp.fig * 0.45, sp.fig, sp.fig * 0.6);
        g.globalAlpha = haze * fire;
        this.drawFarFire(g, fx, feet, sp.fig * 0.42, t, st.kind);
      }
      // (the hero's silhouette, lit warm on its fire's side)
      if (!secret && figure > 0) {
        let stone = this.stones.get(st.kind);
        if (stone === undefined && made < MAKE_PER_FRAME) {
          stone = this.makeStone(st.kind);
          made++;
        }
        if (stone) {
          g.globalAlpha = figure * haze;
          const sc = sp.fig / stone.box.h;
          const dw = stone.box.w * sc;
          // (facing its fire)
          if (side < 0) {
            g.setTransform(-k, 0, 0, k, ox + k * sp.x, oy);
            g.drawImage(stone.pic, -dw / 2, feet - sp.fig, dw, sp.fig);
            g.setTransform(k, 0, 0, k, ox, oy);
          } else g.drawImage(stone.pic, sp.x - dw / 2, feet - sp.fig, dw, sp.fig);
          this.statuesDrawn++;
        } else this.dirty = true;
      }
      // (the raven: perched by the hero, on the far side from its fire; a secret's circling over its fire; an arriving hero's flying off as
      //  it rises)
      const rs = sp.fig * 0.3;
      if (secret) {
        const c = circling(t, st.kind);
        g.globalAlpha = haze;
        this.drawRaven(g, sp.x + c.dx * sp.fig * 0.42, feet - sp.fig * 0.95 + c.dy * sp.fig * 0.42, rs, c.right, t, true);
        this.statuesDrawn++;
      } else if (r && st.kind === r.kind && at && (at.phase === 'rise' || at.phase === 'walk')) {
        const u = at.phase === 'rise' ? at.k : 1;
        g.globalAlpha = haze * Math.max(0, 1 - u * 0.8);
        this.drawRaven(g, sp.x - side * sp.fig * (0.52 + u * 1.2), feet - sp.fig * (0.2 + u * 1.4), rs, side < 0, t, true);
      } else if (figure > 0) {
        g.globalAlpha = figure * haze;
        this.drawRaven(g, sp.x - side * sp.fig * 0.52, feet - sp.fig * 0.06, rs, side > 0, t, false);
      }
      // (its words under it)
      if (words > 0 && this.drawWords(g, st, sp, words, haze, made < MAKE_PER_FRAME)) made++;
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
      // (FIX-SPEED 2: the sheet asked for is the one the hero wears, awakened or not; a dropped line is asked again when next in view)
      void needSheets(ask).catch(() => ask.forEach((s) => this.asked.delete(s))).then(() => {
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
    const key = `${this.w}x${this.h}@${res}${this.painting ? ':painted' : ''}${this.hills ? ':hills' : ''}`;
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
      if (this.hills) this.layHills(g, res);
    } else paintPlain(g, this.w, this.h);
    this.plainKey = key;
  }

  /** RAVENS: the owner's horizon of dusk hills and far campfires, laid along the plain's far edge (`hillTiles`: its skyline on the
   *  field's, every other copy mirrored), its near ground thinning into the plain's mist, so the far heroes stand between the two. */
  private layHills(g: CanvasRenderingContext2D, res: number): void {
    const im = this.hills!;
    const c = canvasOf(im.naturalWidth, im.naturalHeight);
    const cg = c.getContext('2d')!;
    cg.drawImage(im, 0, 0);
    cg.globalCompositeOperation = 'destination-in';
    const fade = cg.createLinearGradient(0, 0, 0, c.height);
    for (const [at, a] of HILLS_FADE) fade.addColorStop(at, `rgba(0,0,0,${a})`);
    cg.fillStyle = fade;
    cg.fillRect(0, 0, c.width, c.height);
    for (const f of hillTiles(this.w, this.h, c.width, c.height)) {
      g.setTransform(f.flip ? -res : res, 0, 0, res, res * (f.flip ? f.x + f.w : f.x), 0);
      g.drawImage(c, 0, f.y, f.w, f.h);
    }
    g.setTransform(res, 0, 0, res, 0, 0);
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

  /* ------------------------------------------------------------ the horizon (RAVENS stage 3) */

  /** A far hero's silhouette: its first idle frame cropped to the figure, gone to shadow, with a warm rim on its fire's side (made facing
   *  right, its fire on its right,
   *  where the field turns it to face it). Null while its sheet loads (asked for). Stage 4's horizon painting may later give the far figures a look of their
   *  own; this is the design's stand-in (the hero's own idle sheet darkened). */
  private makeStone(kind: string): { pic: Pic; box: { x: number; y: number; w: number; h: number } } | null {
    // (its class's painted figure, on its own patch of grass, lit from its fire's side; until the strip is in, none)
    if (RAVEN_FILES.figures) {
      const sheet = this.figures;
      if (!sheet) return null;
      const box = { x: 4, y: 12, w: sheet.w / RAVEN_CLASSES.length - 8, h: sheet.h * 0.89 - 12 };
      const c = canvasOf(box.w, box.h);
      c.getContext('2d')!.drawImage(sheet.pic, ravenClassAt(kind) * (sheet.w / RAVEN_CLASSES.length) + box.x, box.y, box.w, box.h, 0, 0, box.w, box.h);
      const out = { pic: c as Pic, box };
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
    // (the figure facing right (its sheet turned if it faces left): the field mirrors it to face its fire)
    const facing = (c: HTMLCanvasElement, fill: string) => {
      const cg = c.getContext('2d')!;
      if (!info.facesRight) cg.setTransform(-1, 0, 0, 1, box.w, 0);
      cg.drawImage(info.img, box.x, idle * info.h + box.y, box.w, box.h, 0, 0, box.w, box.h);
      cg.setTransform(1, 0, 0, 1, 0, 0);
      cg.globalCompositeOperation = 'source-in';
      cg.fillStyle = fill;
      cg.fillRect(0, 0, box.w, box.h);
      cg.globalCompositeOperation = 'source-over';
      return c;
    };
    // (its rim: the figure in firelight; then the figure in shadow over it, a pixel or two away from the fire (on its right), leaving the
    //  lit edge on that side)
    const c = facing(canvasOf(box.w, box.h), '#ffae5c');
    const shade = facing(canvasOf(box.w, box.h), '#17121c');
    c.getContext('2d')!.drawImage(shade, -Math.max(1, Math.round(box.w / 40)), 0);
    const out = { pic: c as Pic, box };
    this.stones.set(kind, out);
    if (typeof createImageBitmap === 'function') void createImageBitmap(c).then((b) => (out.pic = b), () => {});
    return out;
  }

  /** The horizon's small pictures, made once: a fire's glow, and the ravens and the letter drawn in code (stand-ins until stage 4's sheets
   *  land), each a bitmap once ready. */
  private horizonKit(): NonNullable<HeroField['farKit']> {
    if (this.farKit) return this.farKit;
    const glow = canvasOf(64, 64);
    {
      const g = glow.getContext('2d')!;
      const r = g.createRadialGradient(32, 40, 0, 32, 40, 32);
      r.addColorStop(0, 'rgba(255,190,110,.9)');
      r.addColorStop(0.35, 'rgba(255,140,60,.38)');
      r.addColorStop(1, 'rgba(255,120,40,0)');
      g.fillStyle = r;
      g.fillRect(0, 0, 64, 64);
    }
    const kit: NonNullable<HeroField['farKit']> = (this.farKit = { glow, perch: ravenStandIn('perch'), up: ravenStandIn('up'), down: ravenStandIn('down'), letter: letterStandIn() });
    const keep = new Map<string, Pic>();
    for (const name of ['glow', 'perch', 'up', 'down', 'letter'] as const) bake(keep, name, kit[name] as HTMLCanvasElement, (b) => (kit[name] = b));
    return kit;
  }

  /** A far hero's words under it, at the screen's own size so they stay crisp (then back to the world): made once a size (`may`, while this
   *  frame may still make one). Whether one was made. */
  private drawWords(g: CanvasRenderingContext2D, st: Statue, sp: StatueSpot, words: number, haze: number, may: boolean): boolean {
    const cam = this.cam!;
    const res = this.res;
    const pw = Math.max(8, Math.round((sp.fig * PLINTH_W * cam.s) / 2) * 2);
    const ph = Math.max(4, Math.round(sp.fig * PLINTH_H * cam.s));
    const pk = `${st.kind}@${pw}x${ph}`;
    let face = this.plinths.get(pk);
    let made = false;
    if (!face && may) {
      face = bake(this.plinths, pk, this.wordsOf(st.words, pw, ph));
      made = true;
    }
    if (!face) {
      this.dirty = true;
      return made;
    }
    const k = res * cam.s;
    g.globalAlpha = haze * words;
    g.setTransform(res, 0, 0, res, 0, 0);
    g.drawImage(face, Math.round((sp.x - cam.x) * cam.s + this.vw / 2 - pw / 2), Math.round((sp.y - cam.y) * cam.s + this.vh / 2 - ph), pw, ph);
    g.setTransform(k, 0, 0, k, res * (this.vw / 2 - cam.x * cam.s), res * (this.vh / 2 - cam.y * cam.s));
    return made;
  }

  /** A far hero's still picture, made once (`STILL`, in shares of its figure from its feet): its shadow, its fire's warm glow on the plain
   *  and the fire's base (the stand-in's; a painted `campfire-far.webp` is all flame, drawn a frame at a time), its silhouette facing the
   *  fire and its raven perched on the far side; a secret's, its shadow, glow and fire alone. Null while its silhouette waits on its sheet;
   *  made again as a painting lands. */
  private farStill(kind: string, side: number, secret: boolean, far: number): { pic: Pic } | null {
    const stone = secret ? null : this.makeStone(kind);
    if (!secret && !stone) {
      this.stills.delete(kind);
      return null;
    }
    const F = STILL_PX;
    const c = canvasOf(Math.round(STILL.w * F), Math.round(STILL.h * F));
    const g = c.getContext('2d')!;
    // (the hero's feet at the canvas's (-x0, -y0), one world unit of its figure F px)
    g.setTransform(F, 0, 0, F, -STILL.x0 * F, -STILL.y0 * F);
    g.imageSmoothingQuality = 'high';
    const kit = this.horizonKit();
    const fx = secret ? 0 : side * 0.4;
    g.globalAlpha = 0.5;
    g.drawImage(this.sprites().shadow, -0.5, -0.05, 1, 0.14);
    g.globalAlpha = 0.42;
    g.drawImage(kit.glow, fx - 0.5, -0.45, 1, 0.6);
    g.globalAlpha = 1;
    this.drawFarFire(g, fx, 0, 0.42, 0, kind, 'base', true);
    // (a far one's flame, still)
    if (far >= FLAMES_FAR) this.drawFarFire(g, fx, 0, 0.42, 0, kind, 'flame', true);
    if (stone) {
      const dw = stone.box.w / stone.box.h;
      if (side < 0) {
        g.save();
        g.scale(-1, 1);
        g.drawImage(stone.pic, -dw / 2, -1, dw, 1);
        g.restore();
      } else g.drawImage(stone.pic, -dw / 2, -1, dw, 1);
      // (its raven, perched on a stone a step out on the far side from the fire, facing it, clear of the hero's shadow; a painted perched
      //  raven sheet's first frame)
      const rs = 0.3;
      const rx = -side * 0.52;
      const sheet = this.ravenPerch;
      g.fillStyle = '#2a2430';
      g.beginPath();
      g.ellipse(rx, -0.03, 0.09, 0.05, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(255,180,110,.35)';
      g.fillRect(rx - 0.07, -0.075, 0.14, 0.012);
      g.save();
      g.translate(rx, -0.06);
      g.scale(side > 0 ? 1 : -1, 1);
      if (sheet) {
        const n = Math.max(1, Math.round(sheet.w / sheet.h));
        g.drawImage(sheet.pic, 0, 0, sheet.w / n, sheet.h, -rs / 2, -rs * PERCH_GROUND, rs, rs);
      } else g.drawImage(kit.perch, -rs / 2, -rs, rs, rs);
      g.restore();
    }
    const out = { pic: c as Pic };
    this.stills.set(kind, out);
    if (typeof createImageBitmap === 'function') void createImageBitmap(c).then((b) => (out.pic = b), () => {});
    return out;
  }

  /** A far fire, its ground at (`x`, `y`), `h` world px tall: stage 4's `campfire-far.webp` once painted (a strip of square frames), else
   *  OVERLOOK-FIRE's Blender campfire (its base and its sixteen flame frames); each fire a little out of step with the others. */
  private drawFarFire(g: CanvasRenderingContext2D, x: number, y: number, h: number, t: number, kind: string, part: 'all' | 'base' | 'flame' = 'all', still = false): void {
    const step = Math.floor(t / 83 + kindHash(kind, 4) * 16);
    if (this.farFire) {
      // (a painted far fire is drawn whole, a frame at a time: nothing of it in the still picture)
      if (part === 'base') return;
      void still;
      // (its flame is small in its cell, under its thread of smoke)
      h *= 1.4;
      const im = this.farFire;
      const n = Math.max(1, Math.round(im.w / im.h));
      const fw = im.w / n;
      const w = (h * fw) / im.h;
      g.drawImage(im.pic, ((step % n) + n) % n * fw, 0, fw, im.h, x - w / 2, y - h * FAR_FIRE_GROUND, w, h);
      return;
    }
    const k = h / CAMPFIRE.h;
    const [dx, dy] = [x - CAMPFIRE.groundX * k, y - CAMPFIRE.groundY * k];
    if (this.fireBase && part !== 'flame') g.drawImage(this.fireBase.pic, dx, dy, CAMPFIRE.w * k, CAMPFIRE.h * k);
    if (this.fireFlame && part !== 'base') {
      const i = ((step % CAMPFIRE.frames) + CAMPFIRE.frames) % CAMPFIRE.frames;
      g.drawImage(this.fireFlame.pic, i * CAMPFIRE.w, 0, CAMPFIRE.w, CAMPFIRE.h, dx, dy, CAMPFIRE.w * k, CAMPFIRE.h * k);
    }
  }

  /** A raven `s` world px across, its feet (or its middle, flying) at (`x`, `y`), facing right or left: stage 4's sheets once painted (a
   *  strip of square frames: `raven-perch.webp` perched, `raven-fly.webp` flying), else the stand-ins drawn in code (wings up and down). */
  private drawRaven(g: CanvasRenderingContext2D, x: number, y: number, s: number, right: boolean, t: number, flying: boolean): void {
    const kit = this.horizonKit();
    const sheet = flying ? this.ravenFly : this.ravenPerch;
    let pic: CanvasImageSource;
    let sx = 0;
    let sw: number;
    let sh: number;
    if (sheet) {
      // (the bird in the air is painted smaller in its cell than the perched one)
      if (flying) s *= 1.5;
      const n = Math.max(1, Math.round(sheet.w / sheet.h));
      sw = sheet.w / n;
      sh = sheet.h;
      sx = (Math.floor(t / (flying ? 90 : 400)) % n) * sw;
      pic = sheet.pic;
    } else {
      pic = flying ? (Math.floor(t / 140) % 2 ? kit.up : kit.down) : kit.perch;
      sw = 32;
      sh = 32;
    }
    const k = this.res * this.cam!.s;
    const ox = this.res * (this.vw / 2 - this.cam!.x * this.cam!.s);
    const oy = this.res * (this.vh / 2 - this.cam!.y * this.cam!.s);
    // (its own sheet faces right)
    g.setTransform(right ? k : -k, 0, 0, k, ox + k * x, oy + k * y);
    g.drawImage(pic, sx, 0, sw, sh, -s / 2, flying ? -s / 2 : -s * (sheet ? PERCH_GROUND : 1), s, s);
    g.setTransform(k, 0, 0, k, ox, oy);
  }

  /** A far hero's words (screen px): "Pleas 7/14" with a thin gold bar of the pleas received, or "???" for a secret, light with a dark
   *  outline over the plain; too small for words to read (the far horizon, at the field's whole height), its bar alone, and its words come
   *  as it is pinched nearer (its card has them all). */
  private wordsOf(w: HorizonWords, W: number, H: number): HTMLCanvasElement {
    const c = canvasOf(Math.round(W * this.res), Math.round(H * this.res));
    const g = c.getContext('2d')!;
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    const bar = w.need > 0;
    const gold = (x: number, y: number, bw: number, bh: number) => {
      g.fillStyle = 'rgba(8,8,16,.75)';
      g.fillRect(x - 0.5, y - 0.5, bw + 1, bh + 1);
      g.fillStyle = '#e8bd5c';
      g.fillRect(x, y, (bw * Math.min(w.now, w.need)) / w.need, bh);
    };
    if (W < 44 || H < 11) {
      if (bar) {
        const bh = Math.max(1.5, H * 0.22);
        gold(W * 0.2, (H - bh) / 2, W * 0.6, bh);
      } else if (w.secret && W >= 16) {
        // (a secret's "?" alone, small)
        g.font = `700 ${Math.max(6, H * 0.8)}px Georgia, serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillStyle = '#e9e0ff';
        g.fillText('?', W / 2, H / 2);
      }
      return c;
    }
    let size = Math.min(12, Math.max(8, H * (bar ? 0.5 : 0.62)));
    g.font = `700 ${size}px Georgia, serif`;
    while (size > 7 && g.measureText(w.plate).width > W * 0.96) g.font = `700 ${(size -= 0.5)}px Georgia, serif`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.lineJoin = 'round';
    const ty = H * (bar ? 0.36 : 0.5);
    const text = fitText(g, w.plate, W * 0.96);
    g.strokeStyle = 'rgba(8,8,18,.9)';
    g.lineWidth = 2.4;
    g.strokeText(text, W / 2, ty);
    g.fillStyle = w.secret ? '#e3dcff' : '#ffe9c4';
    g.fillText(text, W / 2, ty);
    if (bar) gold(W * 0.18, H * 0.7, W * 0.64, Math.max(1.5, H * 0.1));
    return c;
  }

  /** The arriving hero (world px): rising from its fire in its colours over its silhouette, then walking in along the road holding its
   *  letter, the road lit faint before it; with motion reduced, the hero fading in at its place. */
  private drawReveal(g: CanvasRenderingContext2D, r: Reveal, at: { phase: string; k: number }, want: string[]): void {
    const hero = this.heroes.find((h) => h.kind === r.kind);
    if (!hero) return;
    const sp = r.statue;
    const [x0, feet] = this.farFeet(sp);
    let [x, y, fig] = [x0, feet, sp.fig];
    let alpha = 1;
    let row = 'idle';
    if (at.phase === 'glide') return;
    const to: [number, number] = [hero.spot.x, hero.spot.y];
    // (the road in: a faint path of trodden light from the fire to its place, laid as it rises and fading as it walks)
    if ((at.phase === 'rise' || at.phase === 'walk') && !this.reduced) {
      g.globalAlpha = at.phase === 'rise' ? 0.4 * at.k : 0.4 * (1 - at.k * 0.6);
      g.strokeStyle = 'rgba(255,226,170,.55)';
      g.lineCap = 'round';
      g.lineWidth = sp.fig * 0.12;
      g.beginPath();
      g.moveTo(x0, feet);
      g.quadraticCurveTo(r.bend[0], r.bend[1], to[0], to[1]);
      g.stroke();
      g.globalAlpha = 1;
    }
    if (at.phase === 'fade') [x, y, alpha, fig] = [hero.spot.x, hero.spot.y, at.k, hero.spot.fig];
    else if (at.phase === 'rise') alpha = at.k;
    else if (at.phase === 'walk') {
      [x, y, fig] = this.walkAt(r, at.k, hero.spot);
      row = 'walk';
    } else return;
    // (the hero itself, from its battle sheet: its idle, or its walk)
    const info = sheetInfo(hero.sheet) ?? sheetInfo(UNITS[hero.kind].sheet);
    if (!info) {
      want.push(hero.sheet);
      return;
    }
    const dir = Math.sign(r.dist) || 1;
    const scale = fig / info.figure;
    const dw = info.w * scale;
    const dh = info.h * scale;
    const mirror = (dir > 0) !== info.facesRight;
    // (a sheet with no walk row of its own walks on its idle)
    if (!info.rows.includes(row)) row = 'idle';
    const count = Math.max(1, info.counts[row] ?? 1);
    const frame = row === 'walk' ? Math.floor(this.now / 110) % count : idleFrameAt(hero.sheet, count, this.now, hero.kind, this.reduced);
    const [cx, cy] = celOf(info, row, frame);
    const k = this.res * this.cam!.s;
    const ox = this.res * (this.vw / 2 - this.cam!.x * this.cam!.s);
    const oy = this.res * (this.vh / 2 - this.cam!.y * this.cam!.s);
    g.globalAlpha = alpha;
    g.setTransform(mirror ? -k : k, 0, 0, k, ox + k * x, oy + k * (y + fig * 0.04));
    g.drawImage(info.img, cx * info.w, cy * info.h, info.w, info.h, -dw / 2, -dh, dw, dh);
    g.setTransform(k, 0, 0, k, ox, oy);
    // (the letter in its hand, held out before it: stage 4's sealed letter once painted, else the stand-in)
    if (!this.reduced) {
      const ls = fig * 0.2;
      const bob = row === 'walk' ? Math.sin(this.now / 110) * fig * 0.012 : 0;
      const lx = x + dir * fig * 0.2;
      const ly = y - fig * 0.48 + bob;
      const pic = this.letterArt?.pic ?? this.horizonKit().letter;
      const [pw, ph] = this.letterArt ? [this.letterArt.w, this.letterArt.h] : [32, 24];
      g.drawImage(pic, 0, 0, pw, ph, lx - ls / 2, ly - (ls * ph) / pw / 2, ls, (ls * ph) / pw);
    }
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

/** Where a row's frame `i` lies in a sheet (column, line), as `sheets.ts` cuts it: a row's frames past a line's width go on along the line
 *  under it. (Drawn at `frame * w` along the row's own line, a frame past the width read past the picture's edge: nothing.) */
function celOf(info: { perRow: number; rows: string[] }, row: string, i: number): [number, number] {
  return [i % info.perRow, Math.max(0, info.rows.indexOf(row)) + Math.floor(i / info.perRow)];
}

/** A picture the field draws: a canvas, or the bitmap it is turned into once ready. */
type Pic = HTMLCanvasElement | ImageBitmap;
/** A loaded picture (a bitmap where the browser can make one) and its size. */
interface Sized {
  pic: CanvasImageSource;
  w: number;
  h: number;
}
const sized = (im: HTMLImageElement | ImageBitmap): Sized => ({ pic: im, w: 'naturalWidth' in im ? im.naturalWidth : im.width, h: 'naturalHeight' in im ? im.naturalHeight : im.height });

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

/** RAVENS stand-in: a raven drawn in code, 32 px square, facing right: perched (its feet at the bottom), or flying with its wings up or
 *  down (its middle at the middle). Until stage 4's `raven-perch.webp` and `raven-fly.webp` land. */
function ravenStandIn(pose: 'perch' | 'up' | 'down'): HTMLCanvasElement {
  const c = canvasOf(32, 32);
  const g = c.getContext('2d')!;
  g.fillStyle = '#0e0b12';
  g.strokeStyle = '#0e0b12';
  g.lineJoin = 'round';
  if (pose === 'perch') {
    // (a body leaning forward, its tail down behind, its head up, a beak, two thin legs)
    g.beginPath();
    g.ellipse(15, 21, 8, 5.5, -0.35, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(9, 23);
    g.lineTo(2, 29);
    g.lineTo(6, 30);
    g.lineTo(12, 25);
    g.fill();
    g.beginPath();
    g.arc(22, 14, 4, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(25, 12.5);
    g.lineTo(30.5, 14.5);
    g.lineTo(25.5, 16);
    g.fill();
    g.lineWidth = 1.2;
    g.beginPath();
    g.moveTo(14, 26);
    g.lineTo(13, 32);
    g.moveTo(17, 26);
    g.lineTo(17, 32);
    g.stroke();
    // (a glint in its eye)
    g.fillStyle = '#d9c89c';
    g.fillRect(23, 13, 1, 1);
    return c;
  }
  // (flying: a body across the middle, a fanned tail, a head and beak forward, two wings up or down)
  g.beginPath();
  g.ellipse(16, 16, 7, 3, 0, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(10, 16);
  g.lineTo(3, 13);
  g.lineTo(3, 19);
  g.fill();
  g.beginPath();
  g.arc(23, 15, 2.6, 0, Math.PI * 2);
  g.fill();
  g.beginPath();
  g.moveTo(25, 14);
  g.lineTo(29, 15.5);
  g.lineTo(25, 16.5);
  g.fill();
  const up = pose === 'up';
  for (const sx of [1, -0.6]) {
    g.beginPath();
    g.moveTo(13, 15);
    g.quadraticCurveTo(14 + sx * 4, up ? 4 : 26, 8 + sx * 6, up ? 2 : 29);
    g.quadraticCurveTo(17, up ? 9 : 22, 19, 15.5);
    g.fill();
  }
  return c;
}

/** RAVENS stand-in: a sealed letter drawn in code, 32 x 24 px: folded cream paper, a red wax seal. Until stage 4's `letter-sealed.webp`. */
function letterStandIn(): HTMLCanvasElement {
  const c = canvasOf(32, 24);
  const g = c.getContext('2d')!;
  g.fillStyle = '#efe2c0';
  g.strokeStyle = '#6b5233';
  g.lineWidth = 1;
  g.fillRect(2.5, 4.5, 27, 16);
  g.strokeRect(2.5, 4.5, 27, 16);
  g.beginPath();
  g.moveTo(2.5, 4.5);
  g.lineTo(16, 13);
  g.lineTo(29.5, 4.5);
  g.stroke();
  g.fillStyle = '#a3201c';
  g.beginPath();
  g.arc(16, 13, 3.4, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#d4524a';
  g.fillRect(15, 12, 1.5, 1.5);
  return c;
}
