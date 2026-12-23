// KEEP-MAP: the Castle tab's map (docs/design/keep-map.md, docs/notes/keep-map-1.md). A walled town seen from above, drawn on one
// canvas: the keep in the middle, the wall standing at each side's ring, the buildings on their plots, and the unlocked
// heroes (and Duchess) strolling its streets. It pans with a finger and pinches to zoom; a tap on a building, the keep or a hero calls the
// page's hooks (KEEP-MAP 4: an open plot's "+" lists what can go on it, a shut one says why). Presentation only: it reads the castle and the map from the meta and changes nothing.
//
// Phase 1 is drawn with stand-ins (the courtyard kit's pieces for the buildings and the trees, the wall and the towers drawn here); the
// Blender-rendered castle replaces them piece by piece (`keepMapArt` in later phases).

import type { Meta } from './sim/meta';
import { siteLevel, siteName, siteTop, worksLeft, clockText, chapelLevel, type SiteId } from './sim/castle';
import { ART_STAND_IN, PLOT_IDS, plotOpen, sitesToPlace, wallRings, type KeepMap, type PlotId, type WallRings } from './sim/keepMap';
import { medal } from './paintedButton';
import { looksIn, shownLook } from './sim/castleLooks';
import { GLIDE_MS, PLOT_MARK_R, camFor, glideAt, markPulse, plateText, plateX, plotLook } from './keepBuildRules';
import { gateOffered, gateOfSite } from './sim/castleGates';
import {
  C, FIXED_AT, filmEndCam, HALL_AT, HALL_BOX, HALL_FOOT, SANCTUM_AT, SANCTUM_FOOT, ART_LEVELS, GROUND_TILE, KEEP_BOX, PIECE_TILE, WORLD, artLevel, groundTiles, outskirtsShown, clampCam, gateOf, hitAt, homeCam, onHeroBody, tapWinner, inPoly, keepPaths, mapFps, mapRes, plotBox, route, towersOf, wallPieces, wallPolygon, walkersFor,
  zoomLimits, type Cam, type Paths, type Pt, type WallPiece,
  ravenFlock,
} from './keepMapRules';
import { FrameGate } from './coolRules';
import { saverOn, settings } from './settings';
import { loadImage } from './render/loadImage';
import { heroRig, lookKey } from './render/awakenRig';
import { ROWS, shrinkRig, canvasOf, type Small } from './render/smallRig';
import { UNITS } from './sim/units';
import { goatSheet } from './duchess';
import { walkArt } from './duchessDress';
import { drawDuchess } from './duchessArt';
import { SEVENTH } from './sim/seventh';
import { COME_MS, FRAME, drawHaystack, goatFrame, hopLift, nearOf, tapNudgeGoat, type Goat } from './render/duchessRules';
import { terraceArtUrl } from './crownTerrace';
import { KEEP_ART, KEEP_ART_RES, KEEP_FX, KEEP_OUTSKIRTS, type KeepFx } from './keepMapArtData';
import { sheetInfo } from './render/sheets';

import treasuryUrl from './art/castle/great_hall.png';
import armouryUrl from './art/castle/forge.png';
import barracksUrl from './art/castle/barracks.png';
import mageTowerUrl from './art/castle/spiral.png';
import stableUrl from './art/castle/stable.png';
import libraryUrl from './art/castle/manor.png';
import chapelUrl from './art/castle/chapel.png';
import smithyUrl from './art/castle/smithy.png';
import hallUrl from './art/castle/hall_of_legends.png';
import oakUrl from './art/castle/oak.png';
import pineUrl from './art/castle/pine.png';
import birchUrl from './art/castle/birch.png';
import fieldUrl from './art/castle/field.png';
import field2Url from './art/castle/field2.png';
import flowersUrl from './art/castle/flowers.png';
import rosesUrl from './art/castle/roses.png';
import bushUrl from './art/castle/bush.png';
import wellUrl from './art/castle/well.png';
import benchUrl from './art/castle/bench.png';
import stallUrl from './art/castle/stall2.png';
import stall3Url from './art/castle/stall3.png';
import lampUrl from './art/castle/lamp.png';
import { idleFrameAt } from './render/calmIdleRules';
import { mapTick } from './render/sound';

const ART = {
  treasury: treasuryUrl, armoury: armouryUrl, barracks: barracksUrl, mageTower: mageTowerUrl, stable: stableUrl, library: libraryUrl, chapel: chapelUrl,
  smithy: smithyUrl, hall: hallUrl, oak: oakUrl, pine: pineUrl,
  birch: birchUrl, field: fieldUrl, field2: field2Url, flowers: flowersUrl, roses: rosesUrl, bush: bushUrl, well: wellUrl, bench: benchUrl,
  stall: stallUrl, stall3: stall3Url, lamp: lampUrl,
} as const;
type ArtKey = keyof typeof ART;
let art: Partial<Record<ArtKey, HTMLImageElement>> | null = null;
let artLoading: Promise<void> | null = null;
/** The map's pictures, loaded and decoded once. */
export function keepMapArt(): Promise<void> {
  return (artLoading ??= Promise.all(
    (Object.keys(ART) as ArtKey[]).map((k) => loadImage(ART[k]).then((im) => [k, im] as const).catch(() => [k, null] as const)),
  ).then((list) => {
    art = {};
    for (const [k, im] of list) if (im) art[k] = im;
  }));
}

export interface MapHooks {
  /** KEEP-MAP 4: an open plot's "+" was tapped: the list of what can go on it. */
  plot(p: PlotId): void;
  /** A far plot still shut was tapped (at this point of the page): say why. */
  shut(p: PlotId, x: number, y: number): void;
  /** A building (or the works on it) was tapped. */
  site(id: SiteId): void;
  /** The keep was tapped. */
  keep(): void;
  /** HERO-FIELD 2: the Hall of Heroes was tapped: its page (CASTLE-GATES: or, unbuilt, its build). */
  hall(): void;
  /** CASTLE-GATES: the Summoning Sanctum's spot was tapped: its page, or, unbuilt, its build. */
  sanctum(): void;
  /** A hero was tapped. */
  hero(kind: string): void;
  /** Duchess was tapped (she hops; `nest` when she was nesting on her hay), at this point of the page. */
  duchess(nest: boolean, x: number, y: number): void;
}

/** A hero strolling the streets. */
interface Walker {
  kind: string;
  /** The look its frames were cut from (a new rank re-cuts them). */
  cut: string;
  small: Small | null;
  x: number;
  y: number;
  /** The street point it last stood at, and the walk it is on (indices of street points), with the next one's place in it. */
  node: number;
  path: number[];
  leg: number;
  mood: 'idle' | 'walk';
  until: number;
  face: 1 | -1;
  clock: number;
  phase: number;
  /** 0 to 1: faded out as it goes indoors, in as it comes out. */
  alpha: number;
  leaving: boolean;
}

const HERO_PX = 40;
const WALK_PX_S = 24;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** WATCHTOWER-GONE: the cottages on the plot a finished castle has left over: where each stands from the plot's middle, and which (`out-<k>`). */
const SPARE_PLOT: readonly (readonly [number, number, number])[] = [[-26, -18, 2], [24, -22, 0], [-20, 26, 9], [28, 22, 8]];
/** A deterministic scatter for the countryside (the same trees every visit). */
function scatter(seed: number) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

export class KeepMapView {
  readonly root = document.createElement('div');
  private canvas = document.createElement('canvas');
  private g = this.canvas.getContext('2d')!;
  private chip = document.createElement('button');
  private recentre = document.createElement('button');
  /** The painted hammer on the plate of a building under way. */
  private hammer = medal('stall-repair');
  private meta: Meta | null = null;
  private plots: KeepMap = { plots: {} };
  private rings: WallRings = { N: 0, NE: 0, SE: 0, SW: 0, NW: 0, S: 0 };
  private poly: Pt[] = [];
  private pieces: WallPiece[] = [];
  private paths: Paths = { pts: [], edges: [], spots: [], names: [] };
  /** KEEP-MAP 3: the outskirts on show, just outside the wall as it stands. */
  private outskirts: (readonly [number, number, number])[] = [];
  private base: HTMLCanvasElement | null = null;
  private baseKey = '';
  private trees: { k: ArtKey; x: number; y: number; s: number }[] = [];
  private cam: Cam | null = null;
  /** KEEP-MAP 4: the camera gliding to a new building's plot (its plot found once the map has it), from where it was. */
  private glide: { from: Cam; to: () => Cam | null; t0: number } | null = null;
  private vw = 0;
  private vh = 0;
  private res = 1;
  private raf = 0;
  private running = false;
  private gate = new FrameGate();
  private last = 0;
  private now = 0;
  private reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  private walkers: Walker[] = [];
  private queue: string[] = [];
  private rigs = new Map<string, Small>();
  private nextSwap = 0;
  private goat: Goat & { px: number; py: number; node: number; path: number[]; leg: number } | null = null;
  private goatArt: HTMLImageElement | null = null;
  private ruler: HTMLImageElement | null = null;
  private rulerId = '';
  private pointers = new Map<number, { x: number; y: number }>();
  private gesture: { x: number; y: number; t: number; moved: number; d0: number; s0: number; mid: Pt } | null = null;
  private lastTap = { t: 0, x: 0, y: 0 };
  private resizeObs: ResizeObserver | null = null;
  /** KEEP-MAP 2: the rendered castle's pictures, loaded as they are first drawn (null while loading). */
  private pics = new Map<string, HTMLImageElement | true | null>();
  /** CASTLE-DETAIL 2: every rendered piece, and the ground put together, held in tiles at each size in `ART_LEVELS` (`cutTiles`, the
   *  smaller size whole). A frame draws from one size (`level`, by `artLevel`), and only the tiles on the screen
   *  (`view`), their edges on whole device px (`dev`, the frame's transform) so no seam shows. */
  private art = ART_LEVELS.map(() => new Map<string, Tile[]>());
  /** A piece's full size is cut from its picture (`srcs`): one a frame wants at once (`want`, the smaller drawn meanwhile), the rest
   *  ahead (`ahead`). */
  private srcs = new Map<string, HTMLImageElement>();
  private want = new Set<string>();
  private cutting = false;
  /** CASTLE-DETAIL 3: the full sizes cut ahead, once the castle is drawn, one in each idle moment (`ahead`, the ground's tiles nearest the
   *  view first, then the pieces), so the first zoom close in finds them ready; held while the Castle tab runs, let go when it stops. */
  private ahead: string[] = [];
  private queued = false;
  /** The ground's two pictures and the wall it was put together for: its full-size tiles are cut from them one by one, as each is first
   *  drawn close in (a tile not cut yet is null, the two-thirds drawn in its place). Holding the whole at full size, drawn or not, cost the
   *  close zoom a fifth of its frame rate on the throttled phone. */
  private gsrc: { gr: HTMLImageElement; tw: HTMLImageElement; poly: Pt[] } | null = null;
  private level = 0;
  private dev = { k: 1, tx: 0, ty: 0 };
  private view = { x0: 0, y0: 0, x1: 0, y1: 0 };
  /** Dusk and night (the device's clock, unless the player keeps the map in daylight): the dusk renders and lit windows. */
  private night = false;
  /** The life on the pictures drawn this frame (flags, smoke, fires, the wheel), and on the ground for this wall. */
  private fxNow: KeepFx[] = [];
  private baseFx: KeepFx[] = [];
  private glowArt: HTMLCanvasElement | null = null;
  private darkRigs = new WeakMap<Small, Small>();
  private darkMade = -1;
  /** The guards walking the wall-walks. */
  private guards: { run: number; t: number; dir: 1 | -1; phase: number }[] = [];
  private guardRig: Small | null = null;
  /** The ground is the rendered one (the countryside and the town, clipped to the wall), not the stand-in. */
  private rendered = false;
  /** The court: heroes always out on the streets (never sent indoors), first out on a visit. */
  court: readonly string[] = [];
  /** The world's picture size cost (bytes) for the diagnostics and COOL-RUN's check. */
  textureBytes = 0;
  /** Frames drawn (for the tools' measures). */
  frames = 0;

  constructor(private hooks: MapHooks) {
    this.root.className = 'kmWrap';
    this.canvas.className = 'kmCanvas';
    this.canvas.setAttribute('role', 'img');
    this.chip.type = 'button';
    this.chip.className = 'kmChip';
    this.chip.hidden = true;
    this.chip.addEventListener('click', () => this.meta?.works && this.focusSite(this.meta.works.id, true));
    this.recentre.type = 'button';
    this.recentre.className = 'kmRecentre';
    this.recentre.setAttribute('aria-label', 'Show the whole castle');
    this.recentre.append(medal('tab-castle'));
    this.recentre.addEventListener('click', () => {
      this.cam = homeCam(this.vw, this.vh);
      this.draw();
    });
    this.root.append(this.canvas, this.chip, this.recentre);
    this.canvas.addEventListener('pointerdown', (e) => this.down(e));
    this.canvas.addEventListener('pointermove', (e) => this.move(e));
    this.canvas.addEventListener('pointerup', (e) => this.up(e));
    this.canvas.addEventListener('pointercancel', (e) => this.up(e, true));
    this.canvas.addEventListener('wheel', (e) => this.wheel(e), { passive: false });
    window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => {
      this.reduced = e.matches;
      this.draw();
    });
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObs = new ResizeObserver(() => this.fit());
      this.resizeObs.observe(this.root);
    }
    void keepMapArt().then(() => {
      this.baseKey = '';
      this.draw();
    });
    void goatSheet().then((im) => {
      this.goatArt = im;
      this.draw();
    });
  }

  /* ------------------------------------------------------------ the castle */

  /** Read the castle: the plots, the wall, the streets, the heroes on them. */
  update(meta: Meta): void {
    this.meta = meta;
    const k = meta.keep ?? { plots: {} };
    const key = JSON.stringify(k.plots);
    // (a castle with nothing built yet has its wall and streets too: the first reading always lays them)
    if (key !== JSON.stringify(this.plots.plots) || !this.poly.length) {
      this.plots = { plots: { ...k.plots } };
      this.rings = wallRings(this.plots);
      this.poly = wallPolygon(this.rings);
      this.pieces = wallPieces(this.rings);
      this.paths = keepPaths(this.plots);
      this.outskirts = outskirtsShown(KEEP_OUTSKIRTS, this.poly);
      // (the walkers step onto the new streets from where they stand)
      for (const w of this.walkers) this.settle(w);
      if (this.goat) this.goatSettle();
    }
    this.castWalkers(meta);
    const ruler = settings().ruler;
    if (ruler !== this.rulerId) {
      this.rulerId = ruler;
      void loadImage(terraceArtUrl(`ruler-${ruler}`)).then((im) => {
        if (this.rulerId === ruler) this.ruler = im;
        this.draw();
      }).catch(() => undefined);
    }
    this.label();
    this.chipText();
    this.draw();
  }

  /** The canvas's words for a screen reader: what stands, and what is open. */
  private label(): void {
    const m = this.meta;
    if (!m) return;
    const built = PLOT_IDS.flatMap((p) => (this.plots.plots[p] ? [siteName(this.plots.plots[p]!)] : []));
    const open = PLOT_IDS.filter((p) => !this.plots.plots[p] && plotOpen(this.plots, p)).length;
    this.canvas.setAttribute('aria-label', `The castle from above. ${built.length ? `Standing: ${built.join(', ')}.` : 'Only the keep stands.'} ${open} open plot${open === 1 ? '' : 's'}. Tap a plot's plus to build on it; tap a building for its card.`);
  }

  private chipText(): void {
    const w = this.meta?.works;
    this.chip.hidden = !w;
    if (!w || !this.meta) return;
    const text = `${siteName(w.id)} · Lv ${w.level} · ${clockText(worksLeft(this.meta, Date.now()))}`;
    if (this.chip.textContent !== text) this.chip.replaceChildren(medal('stall-repair'), text);
    this.chip.setAttribute('aria-label', `The builders: ${siteName(w.id)} level ${w.level}, ${clockText(worksLeft(this.meta, Date.now()))} left. Show it`);
  }

  /** Pan to a building (and open its card). */
  focusSite(id: SiteId, open = false): void {
    const p = PLOT_IDS.find((x) => this.plots.plots[x] === id);
    if (p && this.vw) {
      const b = plotBox(p);
      this.cam = clampCam({ x: b.x + b.w / 2, y: b.y + b.h / 2, s: Math.max(this.cam?.s ?? 0, 0.7) }, this.vw, this.vh);
      this.draw();
    }
    if (open) this.hooks.site(id);
  }

  /** FILM-WIRE-2: the camera where a keep's film ends (`filmEndCam`), at once: the film hands over to the map. */
  lookAtKeep(): void {
    this.glide = null;
    this.fit();
    if (!this.vw) return;
    this.cam = clampCam(filmEndCam(this.vw), this.vw, this.vh);
    this.draw();
  }

  /** CASTLE-GATES: glide to a point of the world (a fixed site's spot), zoomed in a little. */
  glideToPoint(at: readonly [number, number]): void {
    this.startGlide(() => ({ x: at[0], y: at[1], s: Math.max(this.glide?.from.s ?? 0, 0.8) }));
  }

  /** KEEP-MAP 4: glide to a building's plot (a building just started), so its build is seen where it rises; at once with motion reduced.
   *  A finger on the map stops it. The plot is found once the map has it (the build is laid on the map a moment after it starts). */
  glideTo(id: SiteId): void {
    this.startGlide(() => {
      const p = PLOT_IDS.find((x) => this.plots.plots[x] === id);
      if (!p) return null;
      const b = plotBox(p);
      return { x: b.x + b.w / 2, y: b.y + b.h / 2, s: Math.max(this.glide?.from.s ?? 0, 0.8) };
    });
  }

  /** KEEP-MAP 4: glide a plot to `top` px down the map (the middle of the strip left above the list's drawer). */
  glidePlotTo(p: PlotId, top: number): void {
    this.startGlide(() => {
      const b = plotBox(p);
      const s = Math.max(this.glide?.from.s ?? 0, 0.8);
      return camFor(b.x + b.w / 2, b.y + b.h / 2, s, top, this.vh);
    });
  }

  /** BUILDING-LOOKS: glide what is being dressed (a building on its plot, or the keep) whole into the strip of `h` px at the map's top, above
   *  the drawer of its looks: as close as its tallest look allows. */
  glideDress(id: SiteId | 'keep', h: number): void {
    const site = id === 'keep' ? null : PLOT_IDS.find((p) => this.plots.plots[p] === id);
    if (id !== 'keep' && !site) return;
    const box = site ? plotBox(site) : KEEP_BOX;
    // (each picture's box, as rendered at the keep's centre: how far the tallest rises over its foot)
    const arts = Array.from({ length: looksIn(id) }, (_, i) => KEEP_ART[id === 'keep' ? `keep-${i}` : `b-${id}-${i}`]).filter((b) => !!b);
    const [ax, ay] = site ? [box.x + box.w / 2, box.y + box.h / 2] : C;
    const y0 = Math.min(...arts.map((b) => b[1])) - C[1] + ay;
    const y1 = Math.max(...arts.map((b) => b[1] + b[3])) - C[1] + ay;
    const cy = (y0 + y1) / 2;
    // (close enough, too, that the world's foot is not reached before the strip's middle is: on a short phone the keep sat half behind it)
    const s = Math.min(0.8, Math.max(h / (y1 - y0 + 12), (this.vh - h / 2) / (WORLD.h - cy)));
    this.startGlide(() => camFor(ax, cy, s, h / 2, this.vh));
  }

  private startGlide(to: () => Cam | null): void {
    if (!this.cam) return;
    this.glide = { from: { ...this.cam }, to, t0: performance.now() };
    this.draw();
  }

  /** Where a plot stands on the map's box, in px from its top left (for the tools). */
  plotOnScreen(p: PlotId): Pt | null {
    if (!this.cam) return null;
    const b = plotBox(p);
    return [(b.x + b.w / 2 - this.cam.x) * this.cam.s + this.vw / 2, (b.y + b.h / 2 - this.cam.y) * this.cam.s + this.vh / 2];
  }

  /** The glide's camera this frame (and the glide ended once there, or given up if its plot never comes). */
  private stepGlide(): void {
    const gl = this.glide;
    if (!gl || !this.cam) return;
    const t = performance.now() - gl.t0;
    const goal = gl.to();
    if (!goal) {
      if (t > 2000) this.glide = null;
      return;
    }
    const to = clampCam(goal, this.vw, this.vh);
    const at = this.reduced ? GLIDE_MS : t;
    this.cam = clampCam(glideAt(gl.from, to, at), this.vw, this.vh);
    if (at >= GLIDE_MS) this.glide = null;
  }

  /* ------------------------------------------------------------ the loop */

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
    this.letGoFull();
  }

  /** CASTLE-DETAIL 3: the full sizes let go (the Castle tab left): cut again ahead when it is next shown. */
  private letGoFull(): void {
    for (const [name, tiles] of this.art[0]) {
      for (const t of tiles) {
        if (t.im && 'close' in t.im) t.im.close();
        if (name === 'ground') t.im = null;
      }
      if (name !== 'ground') this.art[0].delete(name);
    }
    this.want.clear();
    this.ahead = [];
    this.queued = false;
  }

  private loop(t: number): void {
    this.raf = 0;
    if (!this.running || document.hidden) return;
    this.raf = requestAnimationFrame((n) => this.loop(n));
    // (COOL-RUN: 30 frames a second while the heroes stroll, 60 only while a finger moves the map; the saver 30 throughout)
    if (!this.gate.pass(t, mapFps(this.pointers.size > 0 || !!this.glide, saverOn()))) return;
    const dt = Math.max(0, Math.min(100, t - this.last));
    this.last = t;
    this.now += dt;
    this.step(dt);
    this.draw();
    if (Math.floor(this.now / 1000) !== Math.floor((this.now - dt) / 1000)) this.chipText();
  }

  /** Size the canvas to its box (at two device pixels at most, 1.5 on the saver) and keep the camera in bounds. */
  fit(): void {
    const r = this.root.getBoundingClientRect();
    const vw = Math.round(r.width);
    const vh = Math.round(r.height);
    if (!vw || !vh) return;
    const res = mapRes(window.devicePixelRatio || 1, saverOn());
    if (vw !== this.vw || vh !== this.vh || res !== this.res) {
      this.vw = vw;
      this.vh = vh;
      this.res = res;
      this.canvas.width = Math.round(vw * res);
      this.canvas.height = Math.round(vh * res);
      this.canvas.style.width = `${vw}px`;
      this.canvas.style.height = `${vh}px`;
    }
    this.cam = this.cam ? clampCam(this.cam, vw, vh) : homeCam(vw, vh);
    this.draw();
  }

  /* ------------------------------------------------------------ the heroes */

  /** Choose who walks: up to 16 of the unlocked heroes (8 on the saver), the rest waiting their turn. */
  private castWalkers(meta: Meta): void {
    const pool = meta.unlocked.filter((k) => !!UNITS[k]);
    const want = Math.min(pool.length, walkersFor(saverOn()));
    this.walkers = this.walkers.filter((w) => pool.includes(w.kind));
    const out = new Set(this.walkers.map((w) => w.kind));
    // (the queue: everyone not out, in a shuffled order that is kept, so every hero takes a turn; the court first)
    this.queue = this.queue.filter((k) => pool.includes(k) && !out.has(k));
    for (const k of pool) if (!out.has(k) && !this.queue.includes(k)) this.queue.splice(Math.floor(Math.random() * (this.queue.length + 1)), 0, k);
    const court = this.court.filter((k) => this.queue.includes(k));
    this.queue = [...court, ...this.queue.filter((k) => !court.includes(k))];
    while (this.walkers.length > want) this.queue.push(this.walkers.pop()!.kind);
    while (this.walkers.length < want && this.queue.length) this.walkers.push(this.newWalker(this.queue.shift()!, true));
    if (!this.goat) this.goatStart();
  }

  private newWalker(kind: string, scatterOut: boolean): Walker {
    const spots = this.paths.spots.length ? this.paths.spots : [0];
    const node = scatterOut ? spots[Math.floor(Math.random() * spots.length)] : this.doorNode();
    const [x, y] = this.paths.pts[node] ?? C;
    return {
      kind, cut: '', small: null, x: x + rand(-8, 8), y: y + rand(-4, 4), node, path: [], leg: 0, mood: 'idle', until: this.now + rand(400, 4000),
      face: Math.random() < 0.5 ? 1 : -1, clock: rand(0, 3000), phase: rand(0, 6), alpha: scatterOut ? 1 : 0, leaving: false,
    };
  }

  /** A door a hero comes out of (or goes in at): a building's, the keep's or the gate. */
  private doorNode(): number {
    const doors = this.paths.names.flatMap((n, i) => (n === 'door' || n === 'gate' || n.startsWith('d-') ? [i] : []));
    return doors[Math.floor(Math.random() * doors.length)] ?? 0;
  }

  /** A walker put back on the streets after they changed: at the nearest point, its walk forgotten. */
  private settle(w: Walker): void {
    let best = 0;
    let bd = Infinity;
    this.paths.pts.forEach(([x, y], i) => {
      const d = Math.hypot(x - w.x, y - w.y);
      if (d < bd) [best, bd] = [i, d];
    });
    w.node = best;
    w.path = [];
    w.mood = 'idle';
    if (!inPoly([w.x, w.y], this.poly)) [w.x, w.y] = this.paths.pts[best] ?? C;
  }

  /** Cut one hero's frames a frame at most (a sheet is read pixel by pixel; never more than one in a frame). */
  private cutOne(): void {
    if (!this.meta) return;
    for (const w of this.walkers) {
      const look = lookKey(this.meta, w.kind);
      if (w.cut === look && w.small) continue;
      const have = this.rigs.get(look);
      if (have) {
        w.small = have;
        w.cut = look;
        continue;
      }
      const rig = heroRig(this.meta, w.kind);
      if (!rig) continue;
      const small = shrinkRig(rig, HERO_PX);
      this.rigs.set(look, small);
      w.small = small;
      w.cut = look;
      return;
    }
  }

  private step(dt: number): void {
    this.cutOne();
    const still = this.reduced;
    for (const w of this.walkers) {
      w.clock += dt;
      // (fading in at a door, or out as it goes in)
      w.alpha = w.leaving ? Math.max(0, w.alpha - dt / 600) : Math.min(1, w.alpha + dt / 600);
      if (still) continue;
      if (w.mood === 'walk') this.walk(w, dt);
      else if (this.now >= w.until) this.wander(w);
    }
    // (one hero goes indoors and another comes out every 20 to 40 seconds, so every unlocked hero takes a turn)
    if (!still && this.queue.length && this.now >= this.nextSwap) {
      this.nextSwap = this.now + rand(20000, 40000);
      const idle = this.walkers.filter((w) => w.mood === 'idle' && !w.leaving && w.alpha >= 1 && !this.court.includes(w.kind));
      const w = idle[Math.floor(Math.random() * idle.length)];
      if (w) w.leaving = true;
    }
    for (let i = 0; i < this.walkers.length; i++) {
      const w = this.walkers[i];
      if (!w.leaving || w.alpha > 0) continue;
      this.queue.push(w.kind);
      this.walkers[i] = this.newWalker(this.queue.shift()!, false);
    }
    this.stepGoat(dt);
  }

  /** Set off for another spot: a door, a garden, the well, the gate. */
  private wander(w: Walker): void {
    const spots = this.paths.spots.filter((s) => s !== w.node);
    const to = spots[Math.floor(Math.random() * spots.length)];
    if (to === undefined) {
      w.until = this.now + rand(2000, 6000);
      return;
    }
    const path = route(this.paths, w.node, to);
    if (path.length < 2) {
      w.until = this.now + rand(2000, 6000);
      return;
    }
    w.path = path;
    w.leg = 1;
    w.mood = 'walk';
  }

  private walk(w: Walker, dt: number): void {
    const target = this.paths.pts[w.path[w.leg]];
    if (!target) {
      w.mood = 'idle';
      return;
    }
    // (a small side-step off the street's middle, so walkers do not walk in single file)
    const off = Math.sin(w.phase * 7) * 5;
    const [tx, ty] = [target[0] + off, target[1] + off * 0.5];
    const d = Math.hypot(tx - w.x, ty - w.y);
    const stepPx = (WALK_PX_S * dt) / 1000;
    if (Math.abs(tx - w.x) > 0.5) w.face = tx > w.x ? 1 : -1;
    if (d <= stepPx) {
      [w.x, w.y] = [tx, ty];
      w.node = w.path[w.leg];
      w.leg++;
      if (w.leg >= w.path.length) {
        w.mood = 'idle';
        w.path = [];
        w.until = this.now + rand(2000, 6500);
      }
    } else {
      w.x += ((tx - w.x) / d) * stepPx;
      w.y += ((ty - w.y) / d) * stepPx;
    }
  }

  /* ------------------------------------------------------------ Duchess */

  private goatStart(): void {
    const spots = this.paths.spots;
    const node = spots[Math.floor(spots.length / 2)] ?? 0;
    const [x, y] = this.paths.pts[node] ?? C;
    this.goat = { x: 0, face: 1, mode: 'graze', at: this.now + 3000, to: 0, then: 'graze', steps: 0, px: x + 14, py: y + 6, node, path: [], leg: 0 };
  }

  private goatSettle(): void {
    const g = this.goat!;
    if (!inPoly([g.px, g.py], this.poly)) {
      this.goatStart();
      return;
    }
    g.path = [];
    if (g.mode === 'walk') g.mode = 'graze';
    let best = 0;
    let bd = Infinity;
    this.paths.pts.forEach(([x, y], i) => {
      const d = Math.hypot(x - g.px, y - g.py);
      if (d < bd) [best, bd] = [i, d];
    });
    g.node = best;
  }

  /** The hay she naps on: by the bench in the keep's courtyard. */
  private hay(): Pt {
    const i = this.paths.names.indexOf('bench');
    const [x, y] = this.paths.pts[i] ?? C;
    return [x - 26, y + 10];
  }

  private stepGoat(dt: number): void {
    const g = this.goat;
    if (g?.mode === 'come') {
      if (this.now - g.at >= COME_MS) g.mode = 'graze';
      return;
    }
    if (!g || this.reduced) return;
    if (g.mode === 'hop') {
      if (this.now - g.at >= 450) g.mode = 'graze';
      return;
    }
    if (g.mode === 'walk') {
      const target = this.paths.pts[g.path[g.leg]];
      const arrive = () => {
        g.path = [];
        if (g.then === 'nest') [g.px, g.py] = this.hay();
        g.mode = g.then === 'nest' ? 'nest' : 'graze';
        g.at = this.now + (g.mode === 'nest' ? 12000 : rand(2500, 6000));
      };
      if (!target) return arrive();
      const d = Math.hypot(target[0] - g.px, target[1] - g.py);
      const stepPx = (16 * dt) / 1000;
      if (Math.abs(target[0] - g.px) > 0.5) g.face = target[0] > g.px ? 1 : -1;
      g.steps += stepPx;
      if (d <= stepPx) {
        [g.px, g.py] = [target[0] + 12, target[1] + 4];
        g.node = g.path[g.leg];
        g.leg++;
        if (g.leg >= g.path.length) arrive();
      } else {
        g.px += ((target[0] + 12 - g.px) / d) * stepPx;
        g.py += ((target[1] + 4 - g.py) / d) * stepPx;
      }
      return;
    }
    if (this.now < g.at) return;
    // (she wanders to a spot near a hero, or now and then to her hay for a nap)
    const nest = g.mode !== 'nest' && Math.random() < 0.25;
    const goal = nest ? this.paths.names.indexOf('bench') : this.paths.spots[Math.floor(Math.random() * this.paths.spots.length)];
    const path = goal >= 0 ? route(this.paths, g.node, goal) : [];
    if (path.length < 1) {
      g.at = this.now + 3000;
      return;
    }
    g.path = path;
    g.leg = 0;
    g.then = nest ? 'nest' : 'graze';
    g.mode = 'walk';
  }

  /* ------------------------------------------------------------ touch */

  private toWorld(cx: number, cy: number): Pt {
    const c = this.cam!;
    return [c.x + (cx - this.vw / 2) / c.s, c.y + (cy - this.vh / 2) / c.s];
  }
  private local(e: PointerEvent | WheelEvent): Pt {
    const r = this.canvas.getBoundingClientRect();
    return [e.clientX - r.left, e.clientY - r.top];
  }

  private down(e: PointerEvent): void {
    if (!this.cam) return;
    this.glide = null;
    this.canvas.setPointerCapture?.(e.pointerId);
    const [x, y] = this.local(e);
    this.pointers.set(e.pointerId, { x, y });
    if (this.pointers.size === 1) this.gesture = { x, y, t: performance.now(), moved: 0, d0: 0, s0: this.cam.s, mid: [x, y] };
    else if (this.pointers.size === 2 && this.gesture) {
      const [a, b] = [...this.pointers.values()];
      this.gesture.d0 = Math.hypot(a.x - b.x, a.y - b.y);
      this.gesture.s0 = this.cam.s;
      this.gesture.mid = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      this.gesture.moved = 99;
    }
    if (!this.raf && this.running) this.start();
  }

  private move(e: PointerEvent): void {
    const p = this.pointers.get(e.pointerId);
    if (!p || !this.cam || !this.gesture) return;
    const [x, y] = this.local(e);
    if (this.pointers.size === 1) {
      const dx = x - p.x;
      const dy = y - p.y;
      this.gesture.moved += Math.abs(dx) + Math.abs(dy);
      this.cam = clampCam({ ...this.cam, x: this.cam.x - dx / this.cam.s, y: this.cam.y - dy / this.cam.s }, this.vw, this.vh);
    }
    p.x = x;
    p.y = y;
    if (this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mid: Pt = [(a.x + b.x) / 2, (a.y + b.y) / 2];
      const s = this.gesture.s0 * (d / Math.max(1, this.gesture.d0));
      this.zoomAt(s, mid, this.gesture.mid);
      this.gesture.mid = mid;
    }
  }

  /** Zoom to `s` keeping the world point under `at` there (and following the fingers' middle from `from`). */
  private zoomAt(s: number, at: Pt, from: Pt = at): void {
    const [wx, wy] = this.toWorld(from[0], from[1]);
    const { min, max } = zoomLimits(this.vw, this.vh);
    const ns = Math.max(min, Math.min(max, s));
    this.cam = clampCam({ s: ns, x: wx - (at[0] - this.vw / 2) / ns, y: wy - (at[1] - this.vh / 2) / ns }, this.vw, this.vh);
  }

  private up(e: PointerEvent, cancelled = false): void {
    const had = this.pointers.has(e.pointerId);
    this.pointers.delete(e.pointerId);
    if (!had || !this.gesture) return;
    if (this.pointers.size > 0) return;
    const gst = this.gesture;
    this.gesture = null;
    if (cancelled || gst.moved > 8 || performance.now() - gst.t > 600) return;
    const [x, y] = this.local(e);
    const now = performance.now();
    // (a second tap in the same place soon after zooms in a step, or back out from the closest)
    if (now - this.lastTap.t < 320 && Math.hypot(x - this.lastTap.x, y - this.lastTap.y) < 30) {
      this.lastTap.t = 0;
      const { max } = zoomLimits(this.vw, this.vh);
      this.zoomAt(this.cam!.s >= max - 0.01 ? 0 : this.cam!.s * 1.7, [x, y]);
      this.draw();
      return;
    }
    this.lastTap = { t: now, x, y };
    this.tap(x, y, e.clientX, e.clientY);
  }

  private wheel(e: WheelEvent): void {
    if (!this.cam) return;
    e.preventDefault();
    this.zoomAt(this.cam.s * Math.exp(-e.deltaY / 400), this.local(e));
    this.draw();
  }

  /** A tap: Duchess under the finger first, then a hero tapped on its figure, then a building, the Hall or the keep, then a hero near the finger, then a plot (`tapWinner`). */
  private tap(x: number, y: number, clientX: number, clientY: number): void {
    const s = this.cam!.s;
    const near = (wx: number, wy: number) => Math.hypot((wx - this.cam!.x) * s + this.vw / 2 - x, (wy - this.cam!.y) * s + this.vh / 2 - y);
    const g = this.goat;
    if (g && this.goatArt && near(g.px, g.py - 12) < Math.max(14, 20 * s)) {
      const nudge = tapNudgeGoat(g, this.now);
      if (nudge.hopped) this.hooks.duchess(nudge.nudgedFromNest, clientX, clientY - 30);
      return;
    }
    let best: Walker | null = null;
    let bd = Math.max(15, 24 * s);
    for (const w of this.walkers) {
      if (w.alpha < 0.5) continue;
      const d = near(w.x, w.y - HERO_PX * 0.45);
      if (d < bd) [best, bd] = [w, d];
    }
    // (LOOSE-ENDS: a standing building, the Hall or the keep under the finger wins over a hero strolling past it, `tapWinner`;
    // CASTLE-TAP 2: but not over a tap on the hero's own figure)
    const onBody = !!best && onHeroBody((best.x - this.cam!.x) * s + this.vw / 2 - x, (best.y - HERO_PX * 0.45 - this.cam!.y) * s + this.vh / 2 - y, s);
    const hit = hitAt(this.toWorld(x, y), 10 / s);
    const win = tapWinner(hit, !!(hit?.kind === 'plot' && this.plots.plots[hit.plot]), !!best, onBody);
    if ((win === 'hero' && best) || hit) mapTick();
    if (win === 'hero' && best) {
      this.hooks.hero(best.kind);
      return;
    }
    if (!hit) return;
    if (hit.kind === 'keep') return this.hooks.keep();
    if (hit.kind === 'hall') return this.hooks.hall();
    if (hit.kind === 'sanctum') return this.hooks.sanctum();
    const id = this.plots.plots[hit.plot];
    if (id) return this.hooks.site(id);
    // (KEEP-MAP 4: an open plot lists what can go on it; a far plot still shut says why)
    const look = plotLook(this.plots, hit.plot, this.meta ? sitesToPlace(this.meta).length : 0);
    if (look === 'open') this.hooks.plot(hit.plot);
    else if (look === 'shut') this.hooks.shut(hit.plot, clientX, clientY);
  }

  /* ------------------------------------------------------------ drawing */

  /** The ground: the meadow, the fields, the river, the road, the town inside the wall, its streets, yards and gardens. Painted once a
   *  wall's shape (on a canvas the size of the world), then laid down with every frame. */
  private paintBase(): HTMLCanvasElement {
    const c = (this.base ??= canvasOf(WORLD.w, WORLD.h));
    const g = c.getContext('2d')!;
    const r = scatter(7);
    // (the meadow, with tufts)
    g.fillStyle = '#56713a';
    g.fillRect(0, 0, WORLD.w, WORLD.h);
    for (let i = 0; i < 5200; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(40,64,30,.5)' : 'rgba(120,150,80,.35)';
      g.fillRect(r() * WORLD.w, r() * WORLD.h, 2 + r() * 3, 1 + r() * 2);
    }
    const outer = wallPolygon({ N: 2, NE: 2, SE: 2, SW: 2, NW: 2, S: 2 });
    // (fields in the corners, outside the largest wall)
    if (art?.field && art.field2) for (let i = 0; i < 60; i++) {
      const x = r() * WORLD.w;
      const y = r() * WORLD.h;
      if (inPoly([x, y], outer) || y < 330) continue;
      if (inPoly([x + 60, y], outer) || inPoly([x - 60, y], outer) || inPoly([x, y - 40], outer)) continue;
      const im = r() < 0.5 ? art.field : art.field2;
      g.drawImage(im, x - im.width / 2, y - im.height / 2);
    }
    // (the river across the north)
    g.lineCap = 'round';
    g.lineJoin = 'round';
    const river = (w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      g.beginPath();
      for (let x = -20; x <= WORLD.w + 20; x += 16) {
        const y = 150 + 34 * Math.sin(x / 150) + 10 * Math.sin(x / 47);
        if (x === -20) g.moveTo(x, y);
        else g.lineTo(x, y);
      }
      g.stroke();
    };
    river(64, '#6f6a4a');
    river(52, '#2f5d7a');
    river(30, '#3f7898');
    // (the road up from the south to the gate)
    const gate = gateOf(this.rings);
    g.strokeStyle = '#7e6a48';
    g.lineWidth = 38;
    g.beginPath();
    g.moveTo(gate[0], gate[1]);
    g.bezierCurveTo(gate[0] + 10, gate[1] + 160, gate[0] - 50, WORLD.h - 160, gate[0] - 20, WORLD.h + 20);
    g.stroke();
    g.strokeStyle = '#9a8460';
    g.lineWidth = 26;
    g.stroke();
    // (the town inside the wall: cobbles, then the streets, the yards and the gardens)
    g.save();
    g.beginPath();
    this.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
    g.clip();
    g.fillStyle = '#857660';
    g.fillRect(0, 0, WORLD.w, WORLD.h);
    for (let i = 0; i < 4200; i++) {
      g.fillStyle = r() < 0.5 ? 'rgba(60,50,40,.35)' : 'rgba(190,175,150,.25)';
      g.fillRect(r() * WORLD.w, r() * WORLD.h, 3 + r() * 3, 2 + r() * 2);
    }
    const street = (w: number, col: string) => {
      g.strokeStyle = col;
      g.lineWidth = w;
      for (const [a, b] of this.paths.edges) {
        g.beginPath();
        g.moveTo(...this.paths.pts[a]);
        g.lineTo(...this.paths.pts[b]);
        g.stroke();
      }
    };
    street(24, '#6c5f4c');
    street(18, '#b2a283');
    for (const p of PLOT_IDS) {
      if (!this.plots.plots[p]) continue;
      const b = plotBox(p);
      g.fillStyle = '#7a6446';
      g.beginPath();
      g.ellipse(b.x + b.w / 2, b.y + b.h / 2 + 6, b.w / 2 + 4, b.h / 2 + 2, 0, 0, Math.PI * 2);
      g.fill();
    }
    this.paths.names.forEach((n, i) => {
      if (!n.startsWith('garden')) return;
      const [x, y] = this.paths.pts[i];
      g.fillStyle = '#5b7a3b';
      g.beginPath();
      g.ellipse(x, y + 4, 34, 18, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = '#4a6a30';
      g.beginPath();
      g.ellipse(x, y + 4, 28, 13, 0, 0, Math.PI * 2);
      g.fill();
    });
    g.restore();
    return c;
  }

  /** The trees round the town (outside the largest wall, off the road and the river). */
  private plantTrees(): void {
    const r = scatter(11);
    const outer = wallPolygon({ N: 2, NE: 2, SE: 2, SW: 2, NW: 2, S: 2 });
    const kinds: ArtKey[] = ['oak', 'pine', 'oak', 'birch', 'pine'];
    this.trees = [];
    for (let i = 0; i < 260 && this.trees.length < 70; i++) {
      const x = 20 + r() * (WORLD.w - 40);
      const y = 40 + r() * (WORLD.h - 40);
      const river = 150 + 34 * Math.sin(x / 150) + 10 * Math.sin(x / 47);
      if (Math.abs(y - river) < 52) continue;
      if (Math.abs(x - C[0]) < 60 && y > C[1]) continue;
      if (inPoly([x, y], outer) || inPoly([x, y - 40], outer) || inPoly([x + 30, y], outer) || inPoly([x - 30, y], outer)) continue;
      if (this.trees.some((t) => Math.hypot(t.x - x, t.y - y) < 36)) continue;
      this.trees.push({ k: kinds[Math.floor(r() * kinds.length)], x, y, s: 0.8 + r() * 0.4 });
    }
  }

  /** A picture's name for the hour: its dusk render at dusk and night, when there is one. */
  private v(name: string): string {
    return this.night && KEEP_ART[`${name}-dusk`] ? `${name}-dusk` : name;
  }

  /** Dusk from 18:00 to 06:00 by the device's clock, unless the player keeps the map in daylight. */
  private nightNow(): boolean {
    if (settings().keepDay) return false;
    const h = new Date().getHours();
    return h >= 18 || h < 6;
  }

  /** A rendered picture by name: loaded on first asking, null until it is. */
  private pic(name: string): HTMLImageElement | true | null {
    if (!KEEP_ART[name]) return null;
    const have = this.pics.get(name);
    if (have) return have;
    if (have === undefined) {
      this.pics.set(name, null);
      void loadImage(`ui/keep-map/${name}.webp`)
        .then((im) => {
          // (a piece is cut into its tiles at each size and the picture let go; the ground and the town are kept to be put together)
          if (name.startsWith('ground') || name.startsWith('town')) this.pics.set(name, im);
          else {
            this.holdArt(name, im, im.naturalWidth, im.naturalHeight, false, 1);
            this.srcs.set(name, im);
            this.pics.set(name, true);
          }
          if (name.startsWith('ground') || name.startsWith('town')) this.baseKey = '';
          this.drawSoon();
        })
        .catch(() => undefined);
    }
    return null;
  }

  /** Draw a rendered piece: one rendered at the keep's centre moved to the anchor (ax, ay); a placed one (no anchor) where it stands. */
  private piece(name: string, ax = C[0], ay = C[1]): boolean {
    const n = this.v(name);
    const b = KEEP_ART[n];
    if (!this.pic(n) || !b || !this.drawArt(n, b[0] - C[0] + ax, b[1] - C[1] + ay, b[2], b[3])) return false;
    // (its life, moved with it)
    for (const f of KEEP_FX[name] ?? []) this.fxNow.push([f[0], f[1] - C[0] + ax, f[2] - C[1] + ay]);
    return true;
  }

  /** CASTLE-DETAIL 2: a rendered picture (w x h px) held at size `i` of `ART_LEVELS`: the full size in tiles, drawn close in where little is
   *  on the screen; two thirds whole, drawn zoomed out where all of it is. */
  private holdArt(name: string, src: CanvasImageSource, w: number, h: number, opaque: boolean, i: number): void {
    const tiles = cutTiles(src, w, h, ART_LEVELS[i], opaque, i === 0);
    this.art[i].set(name, tiles);
    for (const t of tiles) bake(t);
  }

  /** CASTLE-DETAIL 2: after a frame, the full sizes it wanted cut, one at a time when the page is idle (not in a frame's drawing); and
   *  (CASTLE-DETAIL 3) once the castle is drawn, every full size queued to be cut ahead. */
  private settleArt(): void {
    if (!this.queued && this.running && this.rendered && this.art[0].has('ground') && [...this.pics.values()].every(Boolean)) {
      this.queued = true;
      const tiles = this.art[0].get('ground')!;
      const [cx, cy] = [this.cam?.x ?? C[0], this.cam?.y ?? C[1]];
      const far = (t: Tile) => Math.hypot(((t.u0 + t.u1) / 2) * WORLD.w - cx, ((t.v0 + t.v1) / 2) * WORLD.h - cy);
      const order = tiles.map((t, i) => [far(t), i] as const).sort((a, b) => a[0] - b[0]);
      // (this hour's pieces: the other hour's full ones let go)
      const now = (n: string) => this.v(n.replace(/-dusk$/, '')) === n;
      for (const [name, ts] of this.art[0])
        if (name !== 'ground' && !now(name)) {
          this.art[0].delete(name);
          for (const t of ts) if (t.im && 'close' in t.im) t.im.close();
        }
      this.ahead = [...order.map(([, i]) => `ground#${i}`), ...[...this.srcs.keys()].filter(now)];
    }
    if ((this.want.size || this.ahead.length) && !this.cutting) {
      this.cutting = true;
      const next = (): void => {
        // (what a frame asked for first, then what is cut ahead)
        const name = this.want.values().next().value ?? this.ahead.shift();
        if (name === undefined) {
          this.cutting = false;
          return;
        }
        this.want.delete(name);
        if (name.startsWith('ground#')) this.cutGround(Number(name.slice(7)));
        else {
          const im = this.srcs.get(name);
          if (im && !this.art[0].has(name)) this.holdArt(name, im, im.naturalWidth, im.naturalHeight, false, 0);
        }
        idle(next, this.want.size > 0);
      };
      idle(next, this.want.size > 0);
    }
  }

  /** CASTLE-DETAIL 2: the ground's full-size tile `i` cut from its two pictures: the countryside, and the town inside the wall. */
  private cutGround(i: number): void {
    const t = this.art[0].get('ground')?.[i];
    const src = this.gsrc;
    if (!t || t.im || !src) return;
    const k = KEEP_ART_RES;
    const W = Math.round(WORLD.w * k);
    const H = Math.round(WORLD.h * k);
    const x = Math.round(t.u0 * W);
    const y = Math.round(t.v0 * H);
    const w = Math.round(t.u1 * W) - x;
    const h = Math.round(t.v1 * H) - y;
    const c = canvasOf(w, h);
    const g = c.getContext('2d')!;
    const sx = src.gr.naturalWidth / W;
    const sy = src.gr.naturalHeight / H;
    g.drawImage(src.gr, x * sx, y * sy, w * sx, h * sy, 0, 0, w, h);
    g.translate(-x, -y);
    g.scale(k, k);
    g.beginPath();
    src.poly.forEach(([px, py], j) => (j ? g.lineTo(px, py) : g.moveTo(px, py)));
    g.closePath();
    g.clip();
    g.drawImage(src.tw, 0, 0, WORLD.w, WORLD.h);
    t.im = c;
    bake(t);
  }

  /** CASTLE-DETAIL 2: draw a held picture over the world rect (x, y, w, h) from this frame's size: its tiles on the screen, their edges on
   *  whole device px. False if it is not held. */
  private drawArt(name: string, x: number, y: number, w: number, h: number): boolean {
    let tiles = this.art[this.level].get(name);
    if (!tiles && this.level === 0 && this.srcs.has(name)) this.want.add(name);
    tiles ??= this.art[1].get(name) ?? this.art[0].get(name);
    if (!tiles) return false;
    const { k, tx, ty } = this.dev;
    const v = this.view;
    const sx = (u: number) => (Math.round(u * k + tx) - tx) / k;
    const sy = (u: number) => (Math.round(u * k + ty) - ty) / k;
    tiles.forEach((t, i) => {
      const ax = x + t.u0 * w;
      const bx = x + t.u1 * w;
      const ay = y + t.v0 * h;
      const by = y + t.v1 * h;
      if (bx < v.x0 || ax > v.x1 || by < v.y0 || ay > v.y1) return;
      if (tiles.length === 1 && t.im) return this.g.drawImage(t.im, x, y, w, h);
      const l = sx(ax);
      const tp = sy(ay);
      if (t.im) return this.g.drawImage(t.im, l, tp, sx(bx) - l, sy(by) - tp);
      // (a tile not cut yet: asked for, and the two-thirds drawn in its place)
      this.want.add(`${name}#${i}`);
      const lo = this.art[1].get(name)?.[0]?.im;
      if (!lo) return;
      const lw = lo.width;
      const lh = lo.height;
      this.g.drawImage(lo, t.u0 * lw, t.v0 * lh, (t.u1 - t.u0) * lw, (t.v1 - t.v0) * lh, l, tp, sx(bx) - l, sy(by) - tp);
    });
    return true;
  }

  /** The ground for this wall: the rendered countryside with the rendered town clipped to the wall, put together once (`KEEP_ART_RES` times the world) and cut into tiles,
   *  and the two pictures let go; the stand-in until they have loaded. */
  private groundFor(key: string): void {
    if (KEEP_ART.ground && KEEP_ART.town) {
      const [gn, tn] = [this.v('ground'), this.v('town')];
      const gr = this.pic(gn);
      const tw = this.pic(tn);
      if (typeof gr === 'object' && gr && typeof tw === 'object' && tw) {
        // (the two-thirds size put together whole; the full size in tiles, each cut from the two pictures when it is first drawn close in)
        const k = KEEP_ART_RES * ART_LEVELS[1];
        const c = canvasOf(Math.round(WORLD.w * k), Math.round(WORLD.h * k));
        const g = c.getContext('2d')!;
        g.imageSmoothingQuality = 'high';
        g.drawImage(gr, 0, 0, c.width, c.height);
        g.save();
        g.scale(k, k);
        g.beginPath();
        this.poly.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
        g.closePath();
        g.clip();
        g.drawImage(tw, 0, 0, WORLD.w, WORLD.h);
        g.restore();
        for (const m of this.art) for (const t of m.get('ground') ?? []) if (t.im && 'close' in t.im) t.im.close();
        const lo: Tile = { im: c, u0: 0, v0: 0, u1: 1, v1: 1 };
        this.art[1].set('ground', [lo]);
        bake(lo);
        const W = Math.round(WORLD.w * KEEP_ART_RES);
        const H = Math.round(WORLD.h * KEEP_ART_RES);
        this.art[0].set('ground', groundTiles(W, H, GROUND_TILE, 0).map(([x, y, w, h]) => ({ im: null, u0: x / W, v0: y / H, u1: (x + w) / W, v1: (y + h) / H })));
        this.gsrc = { gr, tw, poly: [...this.poly] };
        this.queued = false;
        this.base = null;
        this.rendered = true;
        this.baseKey = key;
        this.textureBytes = c.width * c.height * 4;
        // (the two big pictures are let go from the loaded list, held only for the full-size tiles: fetched again when the wall next moves)
        this.pics.delete(gn);
        this.pics.delete(tn);
        // (the ground's life, and the town's inside the wall)
        this.baseFx = [...(KEEP_FX.ground ?? []), ...(KEEP_FX.town ?? []).filter((f) => inPoly([f[1], f[2]], this.poly))];
        return;
      }
      if (this.art[0].has('ground')) return;
    }
    this.rendered = false;
    for (const m of this.art) m.delete('ground');
    this.gsrc = null;
    this.paintBase();
    this.baseKey = KEEP_ART.ground ? '' : key;
    this.textureBytes = WORLD.w * WORLD.h * 4;
  }

  /** FIX-SPEED (docs/notes/fix-speed.md): a picture has arrived: the map is drawn once on the next frame, however many arrived in this
   *  one (the loop's own next frame, while it runs). Each of the castle's fifty pictures used to draw the whole map as it landed. */
  private soon = 0;
  private drawSoon(): void {
    if ((this.running && this.raf) || this.soon) return;
    this.soon = requestAnimationFrame(() => {
      this.soon = 0;
      this.draw();
    });
  }

  draw(): void {
    this.stepGlide();
    const cam = this.cam;
    if (!cam || !this.vw || !this.meta) return;
    if (!this.trees.length && art) this.plantTrees();
    const night = this.nightNow();
    if (night !== this.night) {
      this.night = night;
      this.baseKey = '';
    }
    const key = `${JSON.stringify(this.plots.plots)}|${art ? 1 : 0}|${night ? 'n' : 'd'}`;
    if (key !== this.baseKey) this.groundFor(key);
    this.fxNow = [];
    this.frames++;
    const g = this.g;
    const k = this.res * cam.s;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#56713a';
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    g.setTransform(k, 0, 0, k, this.res * (this.vw / 2 - cam.x * cam.s), this.res * (this.vh / 2 - cam.y * cam.s));
    g.imageSmoothingEnabled = true;
    // (what is on the screen, in world px, with a margin for tall things)
    const [x0, y0] = this.toWorld(-40, -40);
    const [x1, y1] = this.toWorld(this.vw + 40, this.vh + 140);
    // (the rendered pictures: which size, the screen in world px and the transform for their tiles)
    this.level = artLevel(k, KEEP_ART_RES);
    this.dev = { k, tx: this.res * (this.vw / 2 - cam.x * cam.s), ty: this.res * (this.vh / 2 - cam.y * cam.s) };
    const [v0, w0] = this.toWorld(0, 0);
    const [v1, w1] = this.toWorld(this.vw, this.vh);
    this.view = { x0: v0 - 1, y0: w0 - 1, x1: v1 + 1, y1: w1 + 1 };
    // (the ground: its tiles on the screen, or the stand-in)
    if (!this.drawArt('ground', 0, 0, WORLD.w, WORLD.h) && this.base) g.drawImage(this.base, 0, 0, WORLD.w, WORLD.h);
    const seen = (x: number, y: number) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
    // (everything that stands up is drawn back to front by where its foot is)
    const items: { y: number; d: () => void }[] = [];
    if (!this.rendered) for (const t of this.trees) if (seen(t.x, t.y)) items.push({ y: t.y, d: () => this.sprite(t.k, t.x, t.y, t.s) });
    for (const p of this.pieces) items.push({ y: Math.max(p.a[1], p.b[1]) - (p.kind === 'run' ? Math.abs(p.a[1] - p.b[1]) / 2 : 0), d: () => this.wallRun(p) });
    for (const t of towersOf(this.rings)) if (seen(t[0], t[1])) items.push({ y: t[1] + 1, d: () => this.tower(t[0], t[1]) });
    const gt = gateOf(this.rings);
    items.push({ y: gt[1] + 2, d: () => this.gatehouse(gt[0], gt[1]) });
    items.push({ y: KEEP_BOX.y + KEEP_BOX.h, d: () => this.keep() });
    if (seen(HALL_AT[0], HALL_FOOT)) items.push({ y: HALL_FOOT, d: () => this.heroesHall() });
    if (seen(SANCTUM_AT[0], SANCTUM_FOOT)) items.push({ y: SANCTUM_FOOT, d: () => this.sanctum() });
    for (const p of PLOT_IDS) {
      const b = plotBox(p);
      if (!seen(b.x + b.w / 2, b.y + b.h)) continue;
      const id = this.plots.plots[p];
      if (id) items.push({ y: b.y + b.h, d: () => this.building(p, id) });
      // (WATCHTOWER-GONE: every building raised, the plot left over is a corner of the town, a few cottages on it, not a gap marked out)
      else if (plotLook(this.plots, p, sitesToPlace(this.meta).length) === 'idle' && this.rendered) for (const [u, v, k] of SPARE_PLOT) items.push({ y: b.y + b.h / 2 + v, d: () => this.piece(`out-${k}`, b.x + b.w / 2 + u, b.y + b.h / 2 + v) });
      else items.push({ y: b.y + b.h - 40, d: () => this.emptyPlot(p) });
    }
    this.courtyardProps(items, seen);
    if (this.rendered) for (const [u, v, k] of this.outskirts) if (seen(u, v)) items.push({ y: v, d: () => this.piece(`out-${k}`, u, v) });
    for (const w of this.walkers) if (w.small && seen(w.x, w.y)) items.push({ y: w.y, d: () => this.hero(w) });
    if (this.goat && this.goatArt) items.push({ y: this.goat.py, d: () => this.duchess() });
    this.guardItems(items, seen);
    items.sort((a, b) => a.y - b.y);
    for (const it of items) it.d();
    this.life(seen);
    // (the words and marks, drawn at the screen's own size so they stay crisp)
    g.setTransform(this.res, 0, 0, this.res, 0, 0);
    this.marks();
    this.settleArt();
  }

  /** The guards walking the wall-walks: a few, each up and down its own run, drawn with the wall. */
  private guardItems(items: { y: number; d: () => void }[], seen: (x: number, y: number) => boolean): void {
    if (!this.rendered) return;
    if (!this.guardRig) {
      const rig = sheetInfo(UNITS.knight?.sheet ?? '');
      if (rig) this.guardRig = shrinkRig(rig, 22);
      if (!this.guardRig) return;
    }
    const runs = this.pieces.filter((p) => p.kind === 'run');
    const want = Math.min(runs.length, saverOn() ? 3 : 5);
    while (this.guards.length < want) this.guards.push({ run: (this.guards.length * 2 + 1) % runs.length, t: 0.2 + Math.random() * 0.6, dir: Math.random() < 0.5 ? 1 : -1, phase: Math.random() * 6 });
    this.guards.length = want;
    for (const gd of this.guards) {
      const p = runs[gd.run % runs.length];
      const [x, y] = [p.a[0] + (p.b[0] - p.a[0]) * gd.t, p.a[1] + (p.b[1] - p.a[1]) * gd.t];
      if (!seen(x, y)) continue;
      const foot = Math.max(p.a[1], p.b[1]) - Math.abs(p.a[1] - p.b[1]) / 2;
      items.push({ y: foot + 0.5, d: () => this.guard(gd, x, y - 25, p) });
    }
  }

  private guard(gd: { run: number; t: number; dir: 1 | -1; phase: number }, x: number, y: number, p: WallPiece): void {
    const rig = this.night ? this.dark(this.guardRig!) : this.guardRig!;
    const len = Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]);
    if (!this.reduced) {
      // (a slow patrol, turning at the towers)
      gd.t += (gd.dir * 6) / 30 / len;
      if (gd.t > 0.88 || gd.t < 0.12) gd.dir = gd.dir === 1 ? -1 : 1;
    }
    const face = (p.b[0] - p.a[0]) * gd.dir >= 0 ? 1 : -1;
    const n = rig.counts.walk ?? 1;
    const i = this.reduced ? 0 : Math.floor(this.now / 140 + gd.phase) % n;
    const g = this.g;
    g.imageSmoothingEnabled = false;
    if ((face === 1) !== rig.facesRight) {
      g.save();
      g.translate(Math.round(x), 0);
      g.scale(-1, 1);
      g.drawImage(rig.c, i * rig.fw, rig.fh, rig.fw, rig.fh, -Math.round(rig.fw / 2), Math.round(y - rig.fh), rig.fw, rig.fh);
      g.restore();
    } else g.drawImage(rig.c, i * rig.fw, rig.fh, rig.fw, rig.fh, Math.round(x - rig.fw / 2), Math.round(y - rig.fh), rig.fw, rig.fh);
    g.imageSmoothingEnabled = true;
  }

  /** The castle's life over the pictures: pennants in the wind, chimney smoke, firelight (stronger at night), the mill's wheel, and the
   *  river glinting. Still under reduced motion; fewer plumes on the battery saver. */
  private life(seen: (x: number, y: number) => boolean): void {
    if (!this.rendered) return;
    const g = this.g;
    const t = this.reduced ? 0 : this.now;
    const fx = [...this.baseFx, ...this.fxNow].filter((f) => seen(f[1], f[2]));
    // (the river: small glints drifting downstream)
    g.strokeStyle = this.night ? 'rgba(180,200,255,.18)' : 'rgba(230,245,255,.35)';
    g.lineWidth = 1.2;
    for (let i = 0; i < 46; i++) {
      const u = ((i * 61 + t * 0.012) % (WORLD.w + 40)) - 20;
      const v = 150 + 34 * Math.sin(u / 150) + 10 * Math.sin(u / 47) + (((i * 37) % 28) - 14) * 0.5;
      if (!seen(u, v)) continue;
      g.beginPath();
      g.moveTo(u, v);
      g.lineTo(u + 5, v + 0.4);
      g.stroke();
    }
    let smoke = saverOn() ? 12 : 30;
    for (const [kind, u, v] of fx) {
      const seed = (u * 13 + v * 7) % 10;
      if (kind === 'flag') {
        const w = Math.sin(t / 240 + seed) * 2;
        g.fillStyle = '#8e1a1d';
        g.beginPath();
        g.moveTo(u, v);
        g.quadraticCurveTo(u + 6, v + 1 + w, u + 12, v + 2 + w * 1.4);
        g.lineTo(u, v + 6);
        g.closePath();
        g.fill();
      } else if (kind === 'smoke' && smoke-- > 0) {
        for (let k = 0; k < 4; k++) {
          const p = this.reduced ? 0.3 : ((t / 3400 + k / 4 + seed / 10) % 1);
          g.fillStyle = this.night ? `rgba(70,74,90,${(1 - p) * 0.3})` : `rgba(205,200,190,${(1 - p) * 0.32})`;
          g.beginPath();
          g.arc(u + p * 10 + Math.sin(p * 6 + seed) * 1.5, v - p * 32, 1.8 + p * 5, 0, Math.PI * 2);
          g.fill();
          if (this.reduced) break;
        }
      } else if (kind === 'fire') {
        const f = this.reduced ? 1 : 0.8 + 0.2 * Math.sin(t / 70 + seed) * Math.sin(t / 43 + seed * 2);
        const r = (this.night ? 18 : 7) * f;
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = this.night ? 0.8 : 0.5;
        g.drawImage(this.glow(), u - r, v - r * 0.8, r * 2, r * 1.6);
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      } else if (kind === 'ravens') {
        // (RAVENS 4: the Rookery's ravens circling over its tower, small black birds with beating wings)
        g.strokeStyle = this.night ? 'rgba(8,8,14,.9)' : 'rgba(14,14,20,.92)';
        g.lineWidth = 1.4;
        g.lineCap = 'round';
        for (const b of ravenFlock(t, u, v, this.reduced)) {
          const lift = b.flap * 2.6;
          g.beginPath();
          g.moveTo(b.x - 4.5, b.y - lift);
          g.quadraticCurveTo(b.x - 1.5, b.y - lift * 0.3 - 1, b.x, b.y);
          g.quadraticCurveTo(b.x + 1.5, b.y - lift * 0.3 - 1, b.x + 4.5, b.y - lift);
          g.stroke();
        }
        g.lineCap = 'butt';
      } else if (kind === 'wheel') {
        const a = t / 900;
        g.strokeStyle = 'rgba(40,26,14,.8)';
        g.lineWidth = 1;
        for (let k = 0; k < 6; k++) {
          const s = Math.sin(a + (k * Math.PI) / 3);
          g.beginPath();
          g.moveTo(u, v);
          g.lineTo(u + s * 1.5, v - Math.cos(a + (k * Math.PI) / 3) * 9);
          g.stroke();
        }
      }
    }
  }

  /** A soft warm glow, made once. */
  private glow(): HTMLCanvasElement {
    if (this.glowArt) return this.glowArt;
    const c = canvasOf(64, 64);
    const g = c.getContext('2d')!;
    const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    r.addColorStop(0, 'rgba(255,200,110,1)');
    r.addColorStop(0.35, 'rgba(255,140,50,.55)');
    r.addColorStop(1, 'rgba(255,110,30,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, 64, 64);
    return (this.glowArt = c);
  }

  private sprite(k: ArtKey, x: number, y: number, s = 1): void {
    const im = art?.[k];
    if (!im) return;
    const w = im.width * s;
    const h = im.height * s;
    this.g.drawImage(im, x - w / 2, y - h, w, h);
  }

  private courtyardProps(items: { y: number; d: () => void }[], seen: (x: number, y: number) => boolean): void {
    const names = this.paths.names;
    names.forEach((n, i) => {
      const [x, y] = this.paths.pts[i];
      if (!seen(x, y)) return;
      if (n === 'bench') {
        const [hx, hy] = this.hay();
        items.push({ y: hy, d: () => drawHaystack(this.g, hx, hy, 0.8) });
      }
      if (this.rendered) return;
      if (n === 'well') items.push({ y: y - 6, d: () => this.sprite('well', x + 18, y - 6, 0.6) });
      if (n === 'bench') {
        items.push({ y: y - 8, d: () => this.sprite('bench', x - 2, y - 8, 0.6) });
      }
      if (n === 'market') {
        items.push({ y: y - 10, d: () => this.sprite('stall', x - 46, y - 10, 0.5) });
        items.push({ y: y - 6, d: () => this.sprite('stall3', x + 48, y - 6, 0.5) });
      }
      if (n.startsWith('garden')) {
        items.push({ y: y + 2, d: () => this.sprite(n.endsWith('+') ? 'roses' : 'flowers', x - 10, y + 2, 0.6) });
        items.push({ y: y + 6, d: () => this.sprite('bush', x + 14, y + 6, 0.55) });
      }
    });
  }

  /** A run of wall (or a spur), drawn as a stone curtain: its face, its wall-walk and the crenels along it. */
  private wallRun(p: WallPiece): void {
    const g = this.g;
    const names = p.kind === 'run' ? [`run-${p.side}-${p.ring}`] : Array.from({ length: (p.hi ?? 0) - (p.lo ?? 0) }, (_, i) => `spur-${p.at}-${(p.lo ?? 0) + i}${(p.lo ?? 0) + i + 1}`);
    if (names.every((n) => this.pic(n))) {
      // (a run raised for works in progress is timber until its building stands: the stone, warmed and darkened, with scaffolding)
      const timber = this.timberSide(p);
      if (timber) g.filter = 'sepia(1) saturate(1.5) brightness(0.72)';
      for (const n of names) this.piece(n, C[0], C[1]);
      g.filter = 'none';
      if (timber && !this.reduced) this.scaffoldRun(p);
      return;
    }
    const H = 26;
    const [a, b] = [p.a, p.b];
    // (a run raised for works in progress is timber until the building stands)
    const timber = this.timberSide(p);
    g.fillStyle = timber ? '#6b4a2c' : '#6d665b';
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.lineTo(b[0], b[1] - H);
    g.lineTo(a[0], a[1] - H);
    g.closePath();
    g.fill();
    g.strokeStyle = timber ? 'rgba(40,24,10,.5)' : 'rgba(40,36,30,.35)';
    g.lineWidth = 1;
    for (let h = 6; h < H; h += 7) {
      g.beginPath();
      g.moveTo(a[0], a[1] - h);
      g.lineTo(b[0], b[1] - h);
      g.stroke();
    }
    g.strokeStyle = timber ? '#9a7448' : '#a49b88';
    g.lineWidth = 12;
    g.lineCap = 'butt';
    g.beginPath();
    g.moveTo(a[0], a[1] - H);
    g.lineTo(b[0], b[1] - H);
    g.stroke();
    // (crenels)
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.fillStyle = timber ? '#80603a' : '#8f8676';
    for (let t = 6; t < len - 4; t += 12) {
      const x = a[0] + ((b[0] - a[0]) * t) / len;
      const y = a[1] + ((b[1] - a[1]) * t) / len;
      g.fillRect(x - 3, y - H - 11, 6, 6);
    }
    if (timber && !this.reduced) {
      g.strokeStyle = '#c9a36b';
      g.lineWidth = 1.5;
      for (let t = 10; t < len; t += 18) {
        const x = a[0] + ((b[0] - a[0]) * t) / len;
        const y = a[1] + ((b[1] - a[1]) * t) / len;
        g.beginPath();
        g.moveTo(x - 5, y);
        g.lineTo(x + 5, y - H - 8);
        g.stroke();
      }
    }
  }

  private scaffoldRun(p: WallPiece): void {
    const g = this.g;
    const [a, b] = [p.a, p.b];
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    g.strokeStyle = '#c9a36b';
    g.lineWidth = 1.5;
    for (let t = 10; t < len; t += 18) {
      const x = a[0] + ((b[0] - a[0]) * t) / len;
      const y = a[1] + ((b[1] - a[1]) * t) / len;
      g.beginPath();
      g.moveTo(x - 5, y + 2);
      g.lineTo(x + 5, y - 34);
      g.stroke();
    }
  }

  /** A side whose wall went out for a building still going up (its first level). */
  private timberSide(p: WallPiece): boolean {
    const m = this.meta;
    const w = m?.works;
    if (!m || !w || w.level !== 1 || p.kind !== 'run' || p.side === 'S') return false;
    const plot = PLOT_IDS.find((x) => this.plots.plots[x] === w.id);
    return !!plot && plot.startsWith(p.side) && plot.length === p.side.length + 1 && p.ring === Number(plot.slice(-1));
  }

  private tower(x: number, y: number, k = 1): void {
    if (k === 1 && this.piece('tower', x, y)) return;
    const g = this.g;
    const r = 17 * Math.min(1.2, k);
    const H = 42 * k;
    g.fillStyle = '#7b7365';
    g.fillRect(x - r, y - H, r * 2, H);
    g.beginPath();
    g.ellipse(x, y, r, 7, 0, 0, Math.PI);
    g.fill();
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x + r * 0.35, y - H, r * 0.65, H);
    g.fillStyle = '#9d9483';
    g.beginPath();
    g.ellipse(x, y - H, r, 7, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#3d4656';
    g.beginPath();
    g.moveTo(x - r - 4, y - H);
    g.lineTo(x, y - H - 36);
    g.lineTo(x + r + 4, y - H);
    g.closePath();
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.12)';
    g.beginPath();
    g.moveTo(x - r - 4, y - H);
    g.lineTo(x, y - H - 36);
    g.lineTo(x - 4, y - H);
    g.closePath();
    g.fill();
    // (a pennant in the wind)
    const wave = this.reduced ? 0 : Math.sin(this.now / 260 + x * 0.05) * 2.5;
    g.strokeStyle = '#3a2a1a';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(x, y - H - 36);
    g.lineTo(x, y - H - 50);
    g.stroke();
    g.fillStyle = '#a3262a';
    g.beginPath();
    g.moveTo(x, y - H - 50);
    g.quadraticCurveTo(x + 8, y - H - 48 + wave, x + 15, y - H - 46 + wave);
    g.lineTo(x, y - H - 42);
    g.closePath();
    g.fill();
  }

  private gatehouse(x: number, y: number): void {
    if (this.piece('gate', x, y)) return;
    const g = this.g;
    g.fillStyle = '#6d665b';
    g.fillRect(x - 26, y - 40, 52, 40);
    g.fillStyle = '#2c241c';
    g.beginPath();
    g.moveTo(x - 11, y);
    g.lineTo(x - 11, y - 20);
    g.arc(x, y - 20, 11, Math.PI, 0);
    g.lineTo(x + 11, y);
    g.closePath();
    g.fill();
    g.strokeStyle = '#8a7a5a';
    g.lineWidth = 1;
    for (let i = -8; i <= 8; i += 4) {
      g.beginPath();
      g.moveTo(x + i, y - 28);
      g.lineTo(x + i, y - 8);
      g.stroke();
    }
    this.tower(x - 30, y + 2);
    this.tower(x + 30, y + 2);
    // (two torches by the gate)
    if (!this.reduced) for (const sx of [-15, 15]) {
      const f = 0.7 + 0.3 * Math.sin(this.now / 90 + sx);
      this.g.fillStyle = `rgba(255,170,60,${0.5 * f})`;
      this.g.beginPath();
      this.g.arc(x + sx, y - 30, 5 * f, 0, Math.PI * 2);
      this.g.fill();
    }
  }

  /** HERO-FIELD 2: the Hall of Heroes, rendered with the castle's kit; a plain stand-in (a pale hall under a slate roof) until its
   *  picture has loaded. */
  private heroesHall(): void {
    // (CASTLE-GATES: raised by the player now; unbuilt, its ground waits with a "+", drawn with the marks)
    if (this.fixedShell('heroHall')) return;
    if (this.piece('heroes-hall', HALL_AT[0], HALL_AT[1])) return;
    const g = this.g;
    const { x, y, w } = HALL_BOX;
    g.fillStyle = '#8f877a';
    g.fillRect(x + 8, y + 30, w - 16, 40);
    g.fillStyle = '#2f3540';
    g.beginPath();
    g.moveTo(x + 4, y + 32);
    g.lineTo(x + w / 2, y + 8);
    g.lineTo(x + w - 4, y + 32);
    g.closePath();
    g.fill();
    g.fillStyle = '#d9b25a';
    g.fillRect(x + w / 2 - 6, y + 50, 12, 20);
  }

  /** CASTLE-GATES: a fixed site (the Hall of Heroes, the Sanctum) not standing yet: its cleared ground (and scaffolding while it is going
   *  up). True when that is what was drawn. */
  private fixedShell(id: 'heroHall' | 'sanctum'): boolean {
    const m = this.meta;
    if (!m || siteLevel(m.castle, id) > 0) return false;
    const { box } = FIXED_AT[id];
    const g = this.g;
    g.save();
    g.fillStyle = 'rgba(120,98,64,.55)';
    g.strokeStyle = 'rgba(255,226,150,.55)';
    g.setLineDash([6, 5]);
    g.lineWidth = 2;
    g.beginPath();
    g.ellipse(box.x + box.w / 2, box.y + box.h * 0.62, box.w * 0.5, box.h * 0.32, 0, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.restore();
    if (m.works?.id === id) this.scaffold(box.x + box.w / 2, box.y + box.h - 6, box.w * 0.8, box.h * 0.8);
    return true;
  }

  /** CASTLE-GATES: the Summoning Sanctum on its spot west of the keep: its render (KEEP-MAP 5: a rotunda under a copper dome, its
   *  pillar of light; it was the owner's flat painting, ART-WIRE-7, which kept to the cards), a stand-in in the Library's look until it has
   *  loaded, or its ground while unbuilt. */
  private sanctum(): void {
    if (this.fixedShell('sanctum')) return;
    const [x, y] = SANCTUM_AT;
    if (this.piece('sanctum', x, y)) return;
    const im = art?.library;
    if (!im) return;
    const { box } = FIXED_AT.sanctum;
    const fit = Math.min(box.w / im.width, (box.h * 1.6) / im.height);
    this.g.drawImage(im, box.x + box.w / 2 - (im.width * fit) / 2, box.y + box.h - 6 - im.height * fit, im.width * fit, im.height * fit);
  }

  /** The keep (a stand-in until the rendered one): a stone donjon among its towers, taller and with more towers as the castle's rank
   *  grows, a banner on its face, and the ruler at its door. */
  private keep(): void {
    const m = this.meta!;
    // (BUILDING-LOOKS: the stage chosen, else the one the castle's rank gives)
    const look = shownLook(m, 'keep');
    const g = this.g;
    const x = C[0];
    const foot = KEEP_BOX.y + KEEP_BOX.h - 8;
    if (this.piece(`keep-${look}`)) {
      this.rulerAt(x + 22, foot + 14);
      return;
    }
    const back = KEEP_BOX.y + 34;
    // (the towers behind, then the donjon, then the towers in front)
    if (look >= 1) for (const sx of [-62, 62]) this.tower(x + sx, back, 1 + look * 0.12);
    const w = 96 + look * 8;
    const H = 66 + look * 18;
    const top = foot - H;
    g.fillStyle = '#9d9483';
    g.fillRect(x - w / 2, top - 30, w, 30);
    g.fillStyle = '#7b7365';
    g.fillRect(x - w / 2, top, w, H);
    g.fillStyle = 'rgba(0,0,0,.16)';
    g.fillRect(x + w * 0.22, top, w * 0.28, H);
    g.strokeStyle = 'rgba(40,36,30,.3)';
    g.lineWidth = 1;
    for (let y = top + 9; y < foot; y += 9) {
      g.beginPath();
      g.moveTo(x - w / 2, y);
      g.lineTo(x + w / 2, y);
      g.stroke();
    }
    g.fillStyle = '#8f8676';
    for (let cx = x - w / 2 + 3; cx < x + w / 2 - 3; cx += 12) g.fillRect(cx, top - 38, 7, 8);
    // (windows, lit gold at the higher looks, and the door)
    g.fillStyle = look >= 2 ? '#e8b866' : '#2c241c';
    for (const wx of [-24, 0, 24]) for (let wy = top + 16; wy < foot - 34; wy += 24) g.fillRect(x + wx - 3, wy, 6, 10);
    g.fillStyle = '#2c241c';
    g.beginPath();
    g.moveTo(x - 11, foot);
    g.lineTo(x - 11, foot - 20);
    g.arc(x, foot - 20, 11, Math.PI, 0);
    g.lineTo(x + 11, foot);
    g.closePath();
    g.fill();
    // (the great banner, in the wind)
    const wave = this.reduced ? 0 : Math.sin(this.now / 420) * 1.5;
    g.fillStyle = '#a3262a';
    g.beginPath();
    g.moveTo(x - 12, top + 6);
    g.lineTo(x + 12, top + 6);
    g.lineTo(x + 12 + wave, top + 40);
    g.lineTo(x, top + 34);
    g.lineTo(x - 12 + wave, top + 40);
    g.closePath();
    g.fill();
    g.fillStyle = '#e3c06c';
    g.fillRect(x - 14, top + 3, 28, 4);
    if (look >= 2) {
      g.fillStyle = '#3d4656';
      g.beginPath();
      g.moveTo(x - 26, top - 30);
      g.lineTo(x, top - 92);
      g.lineTo(x + 26, top - 30);
      g.closePath();
      g.fill();
    }
    for (const sx of [-58, 58]) this.tower(x + sx, foot + 4, 1 + look * 0.12);
    this.rulerAt(x + 26, foot + 16);
  }

  /** The ruler, standing at the keep's door. */
  private rulerAt(x: number, y: number): void {
    const ru = this.ruler;
    if (!ru) return;
    const g = this.g;
    const h = 44;
    const rw = (h * ru.naturalWidth) / ru.naturalHeight;
    g.fillStyle = 'rgba(0,0,0,.3)';
    g.beginPath();
    g.ellipse(x, y, 12, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.drawImage(ru, x - rw / 2, y - h, rw, h);
  }

  private building(p: PlotId, id: SiteId): void {
    const m = this.meta!;
    const level = id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id);
    const top = siteTop(id);
    // (BUILDING-LOOKS: the look chosen, else its level's)
    const look = level > 0 ? shownLook(m, id) : 0;
    // (CASTLE-GATES: a new building wore its stand-in's look, `ART_STAND_IN`, until its own render landed; KEEP-MAP 5: every one has its own)
    const as = ART_STAND_IN[id] ?? id;
    const key = as as ArtKey;
    const im = art?.[key];
    const b = plotBox(p);
    const cx = b.x + b.w / 2;
    const foot = b.y + b.h - 4;
    const works = m.works?.id === id;
    const [px, py] = [b.x + b.w / 2, b.y + b.h / 2];
    if (works && level === 0 && this.piece('plot-works', px, py)) return;
    if (this.piece(`b-${as}-${look}`, px, py)) {
      if (works) this.scaffold(cx, foot, b.w * 0.8, b.h * 1.1);
      return;
    }
    if (im) {
      const fit = Math.min(b.w / im.width, (b.h * 1.9) / im.height);
      const s = fit * [0.86, 1, 1.12][Math.min(2, Math.round((look / Math.max(1, top - 1)) * 2))];
      const [w, h] = [im.width * s, im.height * s];
      const g = this.g;
      // (a building still going up for its first level is a shell behind scaffolding)
      if (works && level === 0) g.globalAlpha = 0.45;
      g.drawImage(im, cx - w / 2, foot - h, w, h);
      g.globalAlpha = 1;
      if (works) this.scaffold(cx, foot, w * 0.9, h * 0.75);
    }
  }

  private scaffold(cx: number, foot: number, w: number, h: number): void {
    const g = this.g;
    g.strokeStyle = '#c9a36b';
    g.lineWidth = 2;
    const [l, r, t] = [cx - w / 2, cx + w / 2, foot - h];
    for (let x = l; x <= r + 0.5; x += w / 3) {
      g.beginPath();
      g.moveTo(x, foot);
      g.lineTo(x, t);
      g.stroke();
    }
    for (let y = foot; y >= t - 0.5; y -= h / 3) {
      g.beginPath();
      g.moveTo(l, y);
      g.lineTo(r, y);
      g.stroke();
    }
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(l, foot);
    g.lineTo(r, t);
    g.stroke();
  }

  private emptyPlot(p: PlotId): void {
    const open = plotOpen(this.plots, p);
    const b = plotBox(p);
    const g = this.g;
    const drew = open && this.piece('plot-empty', b.x + b.w / 2, b.y + b.h / 2);
    g.save();
    g.setLineDash(open ? [8, 6] : [4, 6]);
    g.strokeStyle = open ? 'rgba(255,226,150,.85)' : 'rgba(235,235,225,.3)';
    g.lineWidth = open ? 3 : 2;
    g.strokeRect(b.x, b.y, b.w, b.h);
    g.restore();
    if (open && !drew) {
      g.fillStyle = '#6b4a2c';
      for (const [x, y] of [[b.x, b.y], [b.x + b.w, b.y], [b.x, b.y + b.h], [b.x + b.w, b.y + b.h]]) g.fillRect(x - 2, y - 10, 4, 10);
    }
  }

  /** KEEP-MAP 4: an open plot's "+": a gold ring on deep green with a warm glow round it (bright enough by day and at dusk), breathing
   *  gently; `k` is its pulse. */
  private plusMark(x: number, y: number, k: number): void {
    const g = this.g;
    const r = PLOT_MARK_R * k;
    g.save();
    const glow = g.createRadialGradient(x, y, r * 0.6, x, y, r * 1.9);
    glow.addColorStop(0, `rgba(255,214,120,${0.55 * k - 0.1})`);
    glow.addColorStop(1, 'rgba(255,214,120,0)');
    g.fillStyle = glow;
    g.beginPath();
    g.arc(x, y, r * 1.9, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = 'rgba(30,62,38,.94)';
    g.strokeStyle = '#ffe296';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.strokeStyle = 'rgba(60,40,10,.8)';
    g.lineWidth = 1;
    g.beginPath();
    g.arc(x, y, r + 2, 0, Math.PI * 2);
    g.stroke();
    // (the cross drawn, not typed: a bar each way, rounded)
    g.strokeStyle = '#fff6dc';
    g.lineCap = 'round';
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(x - r * 0.45, y);
    g.lineTo(x + r * 0.45, y);
    g.moveTo(x, y - r * 0.45);
    g.lineTo(x, y + r * 0.45);
    g.stroke();
    g.restore();
  }

  /** A far plot still shut: a smaller, dim stone disc with a padlock. */
  private lockMark(x: number, y: number): void {
    const g = this.g;
    g.save();
    g.globalAlpha = 0.72;
    g.fillStyle = 'rgba(32,32,30,.85)';
    g.strokeStyle = 'rgba(200,190,165,.7)';
    g.lineWidth = 1.5;
    g.beginPath();
    g.arc(x, y, 15, 0, Math.PI * 2);
    g.fill();
    g.stroke();
    g.fillStyle = '#c9bea4';
    g.fillRect(x - 5.5, y - 1, 11, 8);
    g.strokeStyle = '#c9bea4';
    g.lineWidth = 2;
    g.beginPath();
    g.arc(x, y - 2, 3.6, Math.PI, 0);
    g.stroke();
    g.restore();
  }

  /** A hero's frames darkened and cooled for the night (made once a hero). */
  private dark(small: Small): Small {
    let d = this.darkRigs.get(small);
    if (!d) {
      // (one copy a frame at most, so night falling never stalls a frame; until then a hero keeps its day colours)
      if (this.darkMade === this.frames) return small;
      this.darkMade = this.frames;
      const c = canvasOf(small.c.width, small.c.height);
      const g = c.getContext('2d')!;
      g.filter = 'brightness(0.62) saturate(0.8)';
      g.drawImage(small.c, 0, 0);
      d = { ...small, c };
      this.darkRigs.set(small, d);
    }
    return d;
  }

  private hero(w: Walker): void {
    const small = this.night ? this.dark(w.small!) : w.small!;
    const g = this.g;
    const walking = w.mood === 'walk' && !this.reduced;
    const name = walking ? 'walk' : 'idle';
    const n = small.counts[name] ?? 1;
    // (CALM-IDLES: standing, a hero keeps the cast's one idle tempo, a restless idle its steady frames; `cut` is the look, sheet@step)
    const i = walking ? Math.floor((w.clock + w.phase * 977) / 110) % n : idleFrameAt(w.cut.split('@')[0], n, w.clock, w.kind, this.reduced);
    const row = ROWS.indexOf(name);
    const fx = Math.round(w.x);
    const fy = Math.round(w.y);
    g.globalAlpha = w.alpha;
    g.fillStyle = 'rgba(10,8,4,.35)';
    g.beginPath();
    g.ellipse(fx, fy, small.figure * 0.26, 3, 0, 0, Math.PI * 2);
    g.fill();
    g.imageSmoothingEnabled = false;
    const dy = fy - small.fh;
    if ((w.face === 1) !== small.facesRight) {
      g.save();
      g.translate(fx, 0);
      g.scale(-1, 1);
      g.drawImage(small.c, i * small.fw, row * small.fh, small.fw, small.fh, -Math.round(small.fw / 2), dy, small.fw, small.fh);
      g.restore();
    } else g.drawImage(small.c, i * small.fw, row * small.fh, small.fw, small.fh, fx - Math.round(small.fw / 2), dy, small.fw, small.fh);
    g.imageSmoothingEnabled = true;
    g.globalAlpha = 1;
  }

  private duchess(): void {
    const goat = this.goat!;
    const g = this.g;
    const s = 0.72;
    const x = Math.round(goat.px);
    // (DUCHESS-EIDOLON: tapped, she comes nearer: a few steps down the map)
    const y = Math.round(goat.py + (this.reduced ? 0 : nearOf(goat, this.now) * 9));
    g.fillStyle = 'rgba(10,8,4,.35)';
    g.beginPath();
    g.ellipse(x, y, 9, 3, 0, 0, Math.PI * 2);
    g.fill();
    if (SEVENTH.on) return drawDuchess(g, goat, this.now, x, y, FRAME * s, this.reduced);
    const lift = this.reduced ? 0 : hopLift(goat, this.now);
    const frame = goatFrame(goat, this.now);
    g.imageSmoothingEnabled = false;
    g.drawImage(walkArt(this.goatArt!), frame * FRAME, 0, FRAME, FRAME, x - (FRAME * s) / 2, y - FRAME * s - lift, FRAME * s, FRAME * s);
    g.imageSmoothingEnabled = true;
  }

  /** The marks over the map: a level plate on each building, its name when zoomed in, the clock on the works; KEEP-MAP 4: a glowing,
   *  pulsing "+" on each open plot, a finger's size at every zoom, and a dim lock on each plot still shut. */
  private marks(): void {
    const m = this.meta!;
    const cam = this.cam!;
    const g = this.g;
    const toScreen = (x: number, y: number): Pt => [(x - cam.x) * cam.s + this.vw / 2, (y - cam.y) * cam.s + this.vh / 2];
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    const toRaise = sitesToPlace(m).length;
    // (FIX-UI: every name plate is drawn after every "+" and lock, so a neighbour's "+" never lies over a building's name)
    const later: (() => void)[] = [];
    const plate = (text: string, cx: number, cy: number, pad: number, works = false): void => {
      g.font = 'bold 10px Georgia, serif';
      // (the hammer of a building under way, `plateText`, is its picture)
      const [before, after] = text.split('⚒');
      const hammer = after === undefined ? 0 : 13;
      const lead = g.measureText(before).width;
      const tw = lead + (after === undefined ? 0 : hammer + g.measureText(after).width) + pad;
      // (ART-WIRE-7c: held whole inside the view while its building is on the screen, `plateX`)
      const px = plateX(cx, tw, this.vw);
      g.fillStyle = 'rgba(28,26,22,.85)';
      g.strokeStyle = works ? '#9cc8ff' : '#dbc18b';
      g.lineWidth = 1;
      g.beginPath();
      g.roundRect?.(px - tw / 2, cy - 7, tw, 14, 4);
      g.fill();
      g.stroke();
      g.fillStyle = works ? '#bfe0ff' : '#f1d9a5';
      if (after === undefined) return void g.fillText(text, px, cy + 0.5);
      const x0 = px - (tw - pad) / 2;
      const align = g.textAlign;
      g.textAlign = 'left';
      g.fillText(before, x0, cy + 0.5);
      if (this.hammer.complete && this.hammer.naturalWidth) g.drawImage(this.hammer, x0 + lead, cy - 6.5, 13, 13);
      g.fillText(after, x0 + lead + hammer, cy + 0.5);
      g.textAlign = align;
    };
    for (const p of PLOT_IDS) {
      const b = plotBox(p);
      const id = this.plots.plots[p];
      const [sx, sy] = toScreen(b.x + b.w / 2, b.y + b.h / 2);
      if (sx < -40 || sx > this.vw + 40 || sy < -40 || sy > this.vh + 40) continue;
      if (!id) {
        const look = plotLook(this.plots, p, toRaise);
        if (look === 'open') this.plusMark(sx, sy, markPulse(this.now, this.reduced, b.x / 97));
        else if (look === 'shut') this.lockMark(sx, sy);
        continue;
      }
      const level = id === 'chapel' ? chapelLevel(m) : siteLevel(m.castle, id);
      const works = m.works?.id === id;
      const [bx, py] = toScreen(b.x + b.w / 2, b.y + b.h + 2);
      // (LOOSE-ENDS: every building's name on its plate at every zoom, `plateText`, as the Hall of Heroes' is)
      const text = plateText(siteName(id), level, siteTop(id), works ? clockText(worksLeft(m, Date.now())) : undefined);
      later.push(() => plate(text, bx, py, 10, works));
    }
    // (CASTLE-GATES: a fixed site not built yet wears the open plot's "+" on its ground, gold while it can be raised, dim before its stars)
    for (const id of ['heroHall', 'sanctum'] as const) {
      if (siteLevel(m.castle, id) > 0 || m.works?.id === id) continue;
      const { box } = FIXED_AT[id];
      const [sx, sy] = toScreen(box.x + box.w / 2, box.y + box.h * 0.55);
      if (sx < -40 || sx > this.vw + 40 || sy < -40 || sy > this.vh + 40) continue;
      const g0 = gateOfSite(id);
      if (g0 && gateOffered(m, g0.feature)) this.plusMark(sx, sy, markPulse(this.now, this.reduced, box.x / 97));
      else this.lockMark(sx, sy);
    }
    // (HERO-FIELD 2: the Hall of Heroes' name on a plate at the front of its forecourt, at every zoom, so it is found; CASTLE-GATES: and
    // the Sanctum's, its twin)
    for (const [id, fx, fy, text] of [['heroHall', HALL_AT[0], HALL_FOOT + 2, 'Hall of Heroes'], ['sanctum', SANCTUM_AT[0], SANCTUM_FOOT + 2, 'The Rookery']] as const) {
      const [cx, at] = toScreen(fx, fy);
      // (FIX-UI: not yet built, its plate sits on the lower rim of its own "+", clear of the cross, and not over the middle of it)
      const { box } = FIXED_AT[id];
      const unbuilt = !(siteLevel(m.castle, id) > 0 || m.works?.id === id);
      const hy = unbuilt ? Math.max(at, toScreen(0, box.y + box.h * 0.55)[1] + PLOT_MARK_R + 4) : at;
      if (cx > -60 && cx < this.vw + 60 && hy > -40 && hy < this.vh + 40) plate(text, cx, hy, 12);
    }
    for (const draw of later) draw();
  }
}

/** For COOL-RUN's check and the tools: the map's biggest picture (the ground) is the world's size, never more. */
export const MAP_BASE_PX = WORLD.w * WORLD.h;

/** CASTLE-DETAIL 2: a tile's canvas made a bitmap once the browser has it ready (and let go), unless the tile has moved on meanwhile. */
function bake(t: Tile): void {
  const c = t.im;
  if (!(c instanceof HTMLCanvasElement) || typeof createImageBitmap !== 'function') return;
  void createImageBitmap(c).then(
    (b) => {
      if (t.im !== c) return b.close();
      t.im = b;
      c.width = c.height = 0;
    },
    () => undefined,
  );
}

/** When the page is next idle: soon (at most a tenth of a second on) if `soon`, else whenever it is. */
function idle(f: () => void, soon: boolean): void {
  if (typeof requestIdleCallback === 'function') requestIdleCallback(() => f(), soon ? { timeout: 100 } : undefined);
  else setTimeout(f, soon ? 16 : 50);
}

/** CASTLE-DETAIL 2: a tile of a held picture: its pixels and the share of the picture it covers. */
interface Tile { im: HTMLCanvasElement | ImageBitmap | null; u0: number; v0: number; u1: number; v1: number }

/** CASTLE-DETAIL 2: a picture at a share `f` of its size, cut into tiles (`groundTiles`) if `tiled`: large ones for the ground (`opaque`),
 *  small ones for a piece. A picture no bigger than a tile, or not tiled, is one tile. */
function cutTiles(src: CanvasImageSource, w: number, h: number, f: number, opaque: boolean, tiled: boolean): Tile[] {
  const size = opaque ? GROUND_TILE : PIECE_TILE;
  const W = Math.max(1, Math.round(w * f));
  const H = Math.max(1, Math.round(h * f));
  if (!tiled || (W <= size && H <= size)) return [{ im: shrunk(src, w, h, f), u0: 0, v0: 0, u1: 1, v1: 1 }];
  // (the full size is cut straight from the picture; a smaller one from its shrunk copy)
  const s = f === 1 ? src : shrunk(src, w, h, f);
  const out: Tile[] = [];
  for (const [x, y, tw, th] of groundTiles(W, H, size, 0)) {
    const t = canvasOf(tw, th);
    t.getContext('2d')!.drawImage(s, x, y, tw, th, 0, 0, tw, th);
    out.push({ im: t, u0: x / W, v0: y / H, u1: (x + tw) / W, v1: (y + th) / H });
  }
  if (s instanceof HTMLCanvasElement && s !== src) s.width = s.height = 0;
  return out;
}

/** CASTLE-DETAIL 2: a picture at a share of its size (smoothed). */
function shrunk(im: CanvasImageSource, w: number, h: number, f: number): HTMLCanvasElement {
  const c = canvasOf(Math.max(1, Math.round(w * f)), Math.max(1, Math.round(h * f)));
  const g = c.getContext('2d')!;
  g.imageSmoothingQuality = 'high';
  g.drawImage(im, 0, 0, c.width, c.height);
  return c;
}
