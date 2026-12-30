// SHADOW-SCENES (docs/notes/shadow-scenes.md): one film's stage, lit from behind: which window, who stands in it and where, what each is doing,
// and the light, a frame at a time, from the scene's own clock. What to do is `shadowRules.ts`; the drawing is `shadowGl.ts`; the paper
// lands `shadowLands.ts`. The figures are cut from the battle sheets the game has loaded already and from the painted films' paintings
// (a few from other pictures: `CUTS`); all of it is let go as the film ends.

import { SEVENTH } from '../sim/seventh';
import { ALL_HEROES, UNITS } from '../sim/units';
import type { Scene, Weather } from '../sim/sceneScripts';
import type { Cast } from '../sim/sceneRules';
import { sceneRuler, type RulerId } from '../rulerRules';
import { settings } from '../settings';
import { actorsAt, beats, lineStart, shotLength, type ActorNow, type Cursor } from './sceneClock';
import { battleSheet } from './awakenLook';
import { facesRightOf, figureOf, framesOf, loadAwakenedSheets, loadSomeSheets } from './sheets';
import { loadRuler, rulerTextures } from './rulerArt';
import { figArt } from './paintedArt';
import { LAND_TINTS } from './shadowTints';
import { figKeyOf, landAt, lookOf } from './paintedRules';
import { HAND_LIGHT, type HandLight } from './shadowHand';
import { drawsNow, FilmPace } from './shadowPaceRules';
import { drawFar, drawGround, drawLetter, drawNear, drawRook, LETTER_LINES } from './shadowLands';
import { MARGIN, SCENE_W, ShadowGl, type Window } from './shadowGl';
import {
  actingAt, bodyAt, burstOf, cutOf, headOf, type Cut, EYES, gestureAt, keepsClose, opening, PACE, EYE_COL, framingOf, GROUND, KINDLE_S, lightAt, lookOfLand, playsFor, poseSince, seatOf, spread, riseAt, rowOf, sinkAt, SINK_S, TURN_S, turnAt,
  ownCut, toldOf, type Acting, type Framing, type LandLook, type Row,
} from './shadowRules';

const ROWS: readonly Row[] = ['idle', 'walk', 'attack', 'attack2', 'hurt', 'dead'];
/** A figure's height in its paper sheet, px, and a painting's. */
const PAPER_FIG = 210;
const PAINT_H = 760;
/** The light left between two figures, on the stage and close (scene px): a hand's breadth. */
const GAP = 34;
/** Lighter than this all over (its mean, 0 to 1), a figure is white, and only its brightest edges are cut through: else its coat would be a hole. */
const WHITE = 0.46;
const SCENE_MID = 288;
/** The heroes with no man's face: their sheets' own light is left on it. */
const BEASTS: ReadonlySet<string> = new Set(['werewolf', 'minotaur', 'kraken', 'karasu', 'astralSphinx', 'rifleBot', 'siegeBot', 'nightstalker', 'bloodGargoyle', 'mummy', 'shambler', 'wolfBard', 'juggernaut', 'orrun']);
/** How long a window takes to go dark before the next is lit (s). */
const DOWN_S = 0.4;

/** A figure's frames as paper: each row's cells in one texture. */
interface Paper {
  tex: WebGLTexture;
  /** A cell's share of the texture (across, down), and its size against the figure's height. */
  cw: number;
  ch: number;
  per: number;
  tall: number;
  aspect: number;
  first: Partial<Record<Row, number>>;
  n: Partial<Record<Row, number>>;
  right: boolean;
  /** The frame it stands in: of its idle ones, the most upright. */
  stand: number;
  /** How far the standing figure reaches behind and before its middle (shares of its height, as it faces right). */
  back: number;
  fore: number;
}
/** A painting as paper: where its figure lies in the picture. */
interface Paint {
  tex: WebGLTexture;
  aspect: number;
  x: number;
  top: number;
  bottom: number;
  wide: number;
  /** Its body's sides (shares of the picture's width), a held-out weapon aside. */
  core: readonly [number, number];
  /** The middle of its head, across. */
  head: number;
  /** The top of its head, down. */
  crown: number;
  /** A small picture (a quest giver's face), which is never gone right up to. */
  small?: boolean;
}
interface Land {
  look: LandLook;
  win: Window;
  far?: WebGLTexture;
  ground?: WebGLTexture;
  near?: WebGLTexture;
}
interface Close {
  who: string;
  side: 'mid' | 'left' | 'right';
  up: number;
  down: number | null;
  /** How much of the painting is wanted, and how much is seen now (its height and top, shares of the picture's; moved to, not cut to). */
  cut: Cut;
  tall?: number;
  top?: number;
  mid?: number;
}
interface Turn {
  dir: number;
  at: number;
}

const canvas = (w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  // (kept off the graphics card: each is handed over once, and read back it would stall)
  return [c, c.getContext('2d', { willReadFrequently: true })!];
};
/** A picture, decoded and brought to size off the page's own thread. */
const picture = async (url: string, w?: number, h?: number): Promise<ImageBitmap | HTMLCanvasElement> => {
  const i = new Image();
  i.src = url;
  await i.decode();
  const hh = Math.round(h ?? Math.min(PAINT_H, i.naturalHeight));
  const ww = Math.round(w ?? (hh * i.naturalWidth) / i.naturalHeight);
  try {
    return await createImageBitmap(i, { resizeWidth: ww, resizeHeight: hh, resizeQuality: 'medium', premultiplyAlpha: 'premultiply' });
  } catch {
    // (a browser that cannot: on a canvas)
    const [cv, g] = canvas(ww, hh);
    g.drawImage(i, 0, 0, ww, hh);
    return cv;
  }
};
/** Where a standing person's face is in a small picture of them: under the first row that is as broad as a head (a raised spear is not). */
const faceIn = (d: Uint8ClampedArray, w: number, h: number, y0: number, y1: number): [number, number] => {
  const tall = y1 - y0;
  for (let y = y0; y < y0 + tall * 0.5; y++) {
    let [best, mid, from] = [0, 0, -1];
    for (let x = 0; x <= w; x++) {
      const on = x < w && d[(y * w + x) * 4 + 3] > 100;
      if (on && from < 0) from = x;
      if (!on && from >= 0) {
        if (x - from > best) [best, mid] = [x - from, (from + x) / 2];
        from = -1;
      }
    }
    if ((best / w) * h > tall * 0.17) return [mid / w, (y + tall * 0.17) / h];
  }
  return [0.5, (y0 + tall * 0.2) / h];
};
/** What a small picture of a figure says of it: its box, its body's sides, its mean lightness. Shares of the picture. */
const readFigure = (d: Uint8ClampedArray, w: number, h: number): { x0: number; x1: number; y0: number; y1: number; core: [number, number]; light: number; face: [number, number]; torn: [number, number] } => {
  let [x0, x1, y0, y1, sum, n] = [w, 0, h, 0, 0, 0];
  const cols = new Array<number>(w).fill(0);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const q = (y * w + x) * 4;
      if (d[q + 3] < 100) continue;
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x + 1), Math.min(y0, y), Math.max(y1, y + 1)];
      cols[x]++;
      sum += (0.3 * d[q] + 0.59 * d[q + 1] + 0.11 * d[q + 2]) / 255;
      n++;
    }
  if (!n) return { x0: 0, x1: 1, y0: 0, y1: 1, core: [0, 1], light: 0, face: [0.5, 0.2], torn: [0, 0] };
  // (a side cut off straight by the painting's own edge: its outermost columns are filled a long way down)
  const long = (y1 - y0) * 0.14;
  const torn: [number, number] = [cols[Math.min(w - 1, x0 + 1)] > long ? x0 / w + 0.05 : 0, cols[Math.max(0, x1 - 2)] > long ? x1 / w - 0.05 : 0];
  const deep = (y1 - y0) * 0.3;
  const a = cols.findIndex((c) => c > deep);
  const b = w - [...cols].reverse().findIndex((c) => c > deep);
  return { x0: x0 / w, x1: x1 / w, y0: y0 / h, y1: y1 / h, core: [Math.max(0, a) / w, Math.min(w, b) / w], light: sum / n, face: faceIn(d, w, h, y0, y1), torn };
};
/** A painting kept black but where a hand has opened it (`shadowHand.ts`): there its own light comes through, `times` as strong. */
const byHand = (pic: ImageBitmap | HTMLCanvasElement, l: HandLight): HTMLCanvasElement => {
  const [cv, g] = canvas(pic.width, pic.height);
  g.lineCap = g.lineJoin = 'round';
  g.save();
  g.scale(cv.width / 50, cv.height / 100);
  const open = new Path2D(l.open);
  g.fill(open);
  g.lineWidth = 0.5;
  g.stroke(open);
  g.lineWidth = 1.1;
  g.stroke(new Path2D(l.line));
  g.globalCompositeOperation = 'destination-out';
  g.lineWidth = 0.5;
  g.stroke(new Path2D(l.shut));
  g.restore();
  g.globalCompositeOperation = 'source-in';
  g.drawImage(pic, 0, 0);
  const [out, o] = canvas(pic.width, pic.height);
  o.drawImage(pic, 0, 0);
  if ('close' in pic) pic.close();
  o.globalCompositeOperation = 'source-atop';
  o.fillRect(0, 0, out.width, out.height);
  o.globalCompositeOperation = 'lighter';
  for (let i = 0; i < l.times; i++) o.drawImage(cv, 0, 0);
  cv.width = 1;
  return out;
};
const nextFrame = (): Promise<void> => new Promise((ok) => (document.hidden ? setTimeout(ok, 16) : requestAnimationFrame(() => ok())));
const ease = (from: number, to: number, dt: number, s: number): number => to + (from - to) * Math.exp(-dt / s);
const mul = (c: readonly number[], k: number): number[] => c.map((v) => v * k);

const WEATHER: Partial<Record<Weather, { kind: number; col: readonly number[]; solid: number; n: number }>> = {
  embers: { kind: 0, col: [1, 0.5, 0.16], solid: 0, n: 70 },
  snow: { kind: 1, col: [0.88, 0.94, 1], solid: 0.7, n: 110 },
  rain: { kind: 2, col: [0.6, 0.72, 0.86], solid: 0, n: 90 },
  motes: { kind: 3, col: [1, 0.86, 0.55], solid: 0, n: 46 },
  leaves: { kind: 4, col: [0.85, 0.42, 0.14], solid: 1, n: 34 },
  ash: { kind: 4, col: [0.34, 0.31, 0.3], solid: 0.8, n: 46 },
  dust: { kind: 5, col: [0.9, 0.72, 0.45], solid: 0, n: 60 },
};

export class ShadowStage {
  readonly canvas: HTMLCanvasElement;
  private readonly papers = new Map<string, Paper>();
  private readonly paints = new Map<string, Paint>();
  private readonly lands = new Map<string, Land>();
  private readonly turns = new Map<string, Turn>();
  private readonly homes = new Map<number, Record<string, ActorNow>>();
  private closes: Close[] = [];
  private view: Framing | null = null;
  private near = 0;
  /** When a frame was last drawn (ms), when something was last begun (the film's clock), and how much of the camera's and the air's own movement is left. */
  private drawn = -1e9;
  private begun = 0;
  private beat = '';
  private stir = 1;
  /** The line being said as the film went over to stiller moves, which is seen out as it was begun; whether anything on the stage is on the move. */
  private seenOut = '';
  private lively = true;
  private readonly ghost = { key: '', on: 0, at: 0 };
  private land = '';
  private landAt = 0;
  private leaving = -1;
  private last = 0;
  private snapNext = false;
  /** Everything the film shows is made. */
  whole = false;
  /** Where each figure was drawn in the last frame (scene px), and what was wanted and not there: for the checking tool. */
  readonly seen: { who: string; how: 'stage' | 'close'; x0: number; x1: number; top: number; foot: number; moving?: boolean }[] = [];
  readonly missing: string[] = [];
  private readonly late = new Map<string, number>();
  private readonly came = new Map<string, number>();
  private readonly placed = new Map<string, number>();
  private fit = 1;
  private glide = 0;
  private push = 0;
  /** The graphics context was taken away: the film goes on in the painted panels. */
  lost = false;
  private readonly onLost = (e: Event): void => {
    e.preventDefault();
    this.lost = true;
  };

  private constructor(
    private readonly gl: ShadowGl,
    private readonly scene: Scene,
    private readonly cast: Readonly<Record<string, Cast>>,
    private readonly still: boolean,
    private readonly saver: boolean,
    /** How the phone keeps up (`shadowPaceRules.ts`), and the width it is known to manage (px; 0 not known). */
    readonly pace: FilmPace,
    private readonly widest: number,
  ) {
    this.canvas = gl.canvas;
    this.stir = pace.stiller ? 0 : 1;
    this.full = !widest;
    this.canvas.addEventListener('webglcontextlost', this.onLost);
  }

  /** A stage for this film, or null where the phone cannot draw it (the painted panels play it). */
  static for(scene: Scene, cast: Readonly<Record<string, Cast>>, still: boolean, saver: boolean, pace = new FilmPace(), widest = 0): ShadowStage | null {
    const c = document.createElement('canvas');
    c.className = 'shStage';
    const gl = ShadowGl.on(c);
    return gl ? new ShadowStage(gl, scene, cast, still, saver, pace, widest) : null;
  }

  /** Bytes of pictures the stage has held at most (the canvas itself aside), for the measuring tool. */
  get most(): number {
    return this.gl.most;
  }

  /** The film's first window made, and the film may begin: true. Everything else it shows is made while it plays, a piece to a frame, what is
   *  wanted first made first; a figure that comes late rises on to the stage as it is ready. False if it cannot be drawn. */
  async load(cssW: number, cssH: number): Promise<boolean> {
    try {
      const w = Math.min(this.saver ? 450 : 640, this.widest || 640, Math.round(cssW * Math.min(2, devicePixelRatio || 1)));
      this.gl.size(w, Math.round((w * cssH) / Math.max(1, cssW)));
      this.gl.compile();
      const first = landAt(this.scene, 0);
      const small = await this.landPicture(first);
      for (const from = performance.now(); !(this.gl.can('bake') && this.gl.can('glass')) && performance.now() - from < 5000; ) await nextFrame();
      if (this.lost) return false;
      this.makeWindow(first, small);
      void this.rest(first);
      return true;
    } catch (e) {
      console.warn('shadow scenes:', e);
      return false;
    }
  }

  /** All there is to make, in the order the film wants it. */
  private jobs(first: string): [string, () => void | Promise<void>][] {
    const s = this.scene;
    const out = new Map<string, () => void | Promise<void>>();
    const add = (key: string, job: () => void | Promise<void>): void => void (out.has(key) || out.set(key, job));
    const paint = (k: string | null): void => {
      if (!k) return;
      if (k === 'letter') return add('letter', () => this.makeLetter());
      const a = figArt(k as never);
      if (a) add(`${k}|painted`, () => this.makePaint(k, a.url));
    };
    s.shots.forEach((shot, i) => {
      const land = landAt(s, i);
      if (land !== first) add(`${land}|win`, async () => this.makeWindow(land, await this.landPicture(land)));
      for (const part of ['ground', 'far', 'near'] as const) if (part !== 'near' || lookOfLand(land).near) add(`${land}|${part}`, () => this.makeLayer(land, part));
      if (lookOfLand(land).far === 'keep') add('keep', () => this.makePaint('keep', 'ui/war-table/keep-5.webp'));
      if (!this.peopled(i)) add('rook', () => this.makeRook());
      const acts = this.home(i);
      for (const id of Object.keys(s.cast)) {
        const { look, visible } = acts[id];
        if (!visible && !shot.acts?.some((a) => a.who === id && ('enter' in a || 'exit' in a))) continue;
        const key = this.paperKey(id, look);
        if (key) add(key, () => this.makePaper(id, look));
      }
      for (let b = 0; b <= (shot.lines?.length ?? 0); b++) {
        const l = shot.lines?.[b];
        for (const c of this.framing(i, b).close) paint(this.paintKey(c.who, i));
        const told = this.told(l?.text);
        paint(told);
        if (l && acts[l.who]?.visible) paint(this.paintKey(l.who, i));
        const lone = this.lone(i, this.framing(i, b));
        if (lone) paint(this.paintKey(lone, i));
      }
    });
    return [...out];
  }

  /** The next moment to make something in: the next frame, or, where frames are quick, again in this one (a few to a frame at most). */
  private slices = 0;
  private readonly slice = async (): Promise<void> => {
    if (this.pace.gap < 22 && ++this.slices % 3) return;
    await nextFrame();
  };

  private async rest(first: string): Promise<void> {
    try {
      const jobs = this.jobs(first);
      // (the sheets are loaded with the game already, but for an awakened look seen for the first time)
      const awake = Object.entries(this.cast).filter(([id, c]) => c.kind && this.scene.shots.some((_, i) => this.home(i)[id].look > 0)).map(([, c]) => c.kind!);
      const sheets = awake.length ? loadAwakenedSheets(awake) : undefined;
      if (Object.values(this.cast).some((c) => c.kind === 'standKing')) await loadRuler(this.ruler);
      while (!this.lost && !this.gl.can('paper')) await nextFrame();
      await sheets;
      for (const [, job] of jobs) {
        await this.slice();
        if (this.lost) return;
        await job();
      }
      this.whole = true;
    } catch (e) {
      if (!this.lost) console.warn('shadow scenes:', e);
      this.lost = true;
    }
  }

  /* ------------------------------------------------------------ what is made once */

  private sheetOf(id: string, look: number): string | null {
    const m = this.scene.cast[id];
    if (m.role === 'duchess') return SEVENTH.on ? 'duchess_grown' : 'duchess_goat';
    const kind = this.cast[id]?.kind;
    if (!kind || !UNITS[kind] || kind === 'standKing') return null;
    return ALL_HEROES.includes(kind) ? battleSheet(kind, look, 1) : UNITS[kind].sheet;
  }

  /** The king of this film: the scene's own, or the player's. */
  private get ruler(): RulerId {
    return sceneRuler(this.scene.cast, settings().ruler);
  }

  private paperKey(id: string, look: number): string | null {
    return this.cast[id]?.kind === 'standKing' ? 'king' : this.sheetOf(id, look);
  }

  private async makePaper(id: string, look: number): Promise<void> {
    const key = this.paperKey(id, look);
    if (!key || this.papers.has(key)) return;
    const king = key === 'king';
    if (!king) await loadSomeSheets([key]);
    // (only the rows this film plays)
    const wants = new Set<Row>(['idle', 'walk']);
    // (one who speaks steps up and raises what it carries)
    if (this.scene.shots.some((s) => s.lines?.some((l) => l.who === id))) wants.add('attack');
    for (const s of this.scene.shots)
      for (const a of s.acts ?? []) {
        if (a.who !== id) continue;
        if ('enter' in a || 'walk' in a || 'exit' in a) wants.add('walk');
        if ('pose' in a) wants.add(a.pose === 'strike' ? 'attack' : a.pose === 'cast' ? 'attack2' : a.pose === 'hurt' ? 'hurt' : a.pose === 'down' ? 'dead' : 'idle');
      }
    const list = (r: Row): readonly Tex[] => {
      if (king) return rulerTextures(this.ruler, r === 'attack' ? 'strike' : r === 'attack2' ? 'cast' : r) ?? [];
      const f = framesOf(key, r as never) as readonly Tex[] | undefined;
      return f && (r === 'idle' || f !== framesOf(key, 'idle')) ? f : [];
    };
    const rows = new Map<Row, readonly Tex[]>();
    for (const r of ROWS) if (wants.has(r)) {
      const l = list(r);
      if (l.length) rows.set(r, l);
      else if (r === 'attack2' && list('attack').length) rows.set('attack', list('attack'));
      else if (r === 'attack' && list('attack2').length) rows.set('attack2', list('attack2'));
      else if (r === 'dead' && list('hurt').length) rows.set('hurt', list('hurt'));
    }
    const one = rows.get('idle')![0];
    const figure = king ? one.frame.height * 0.8 : figureOf(key);
    const res = one.source.resolution || 1;
    const k = (key.startsWith('eidolon_') ? 420 : PAPER_FIG) / (figure * res);
    const total = [...rows.values()].reduce((n, l) => n + l.length, 0);
    const texs = [...rows.values()].flat();
    const [fw, fh] = [one.frame.width * res, one.frame.height * res];
    // (each frame looked at small: only as much of a cell is kept as any of them fills, and each hero's face is found)
    const [small, tg] = canvas(64, 64);
    const looks = texs.map((t) => {
      const q = t.source.resolution || 1;
      const f = t.frame;
      tg.clearRect(0, 0, 64, 64);
      tg.drawImage(t.source.resource, f.x * q, f.y * q, f.width * q, f.height * q, 0, 0, 64, 64);
      return readFigure(tg.getImageData(0, 0, 64, 64).data, 64, 64);
    });
    small.width = 1;
    const half = Math.min(0.5, Math.max(...looks.map((b) => Math.max(0.5 - b.x0, b.x1 - 0.5))) + 0.02);
    const head = Math.max(0, Math.min(...looks.map((b) => b.y0)) - 0.03);
    const cw = Math.ceil(fw * half * 2) + 4;
    const ch = Math.ceil(fh * (1 - head)) + 4;
    const per = Math.max(1, Math.min(total, Math.floor(2600 / (cw * k))));
    // (the cells side by side at the sheet's own size; the graphics card draws them up)
    const [cv, g] = canvas(per * cw, Math.ceil(total / per) * ch);
    const first: Paper['first'] = {};
    const n: Paper['n'] = {};
    let at = 0;
    for (const [r, l] of rows) {
      first[r] = at;
      n[r] = l.length;
      at += l.length;
    }
    const right = king || facesRightOf(key);
    const kind = this.cast[id]?.kind;
    const person = king || (!!kind && ALL_HEROES.includes(kind) && !BEASTS.has(kind));
    texs.forEach((t, i) => {
      const q = t.source.resolution || 1;
      const f = t.frame;
      const [x, y] = [(i % per) * cw + 2, Math.floor(i / per) * ch + 2];
      g.save();
      g.beginPath();
      g.rect(x, y, cw - 4, ch - 4);
      g.clip();
      g.drawImage(t.source.resource, f.x * q, f.y * q, f.width * q, f.height * q, x - fw * (0.5 - half), y - fh * head, fw, fh);
      const face = person && i < (first.dead ?? Infinity) ? looks[i].face : null;
      if (face) {
        // (a face is black, as a paper one is, but for the eye's glint)
        const [fx, fy, r] = [x + fw * (face[0] - 0.5 + half) + (right ? 1 : -1) * figure * res * 0.03, y + fh * (face[1] - head), figure * res * 0.125];
        g.globalCompositeOperation = 'source-atop';
        g.fillStyle = '#000';
        g.beginPath();
        g.ellipse(fx, fy, r, r * 1.05, 0, 0, 7);
        g.fill();
        g.fillStyle = '#fff';
        g.beginPath();
        g.ellipse(fx + (right ? 1 : -1) * r * 0.42, fy - r * 0.08, r * 0.2, r * 0.13, 0, 0, 7);
        g.fill();
      }
      g.restore();
    });
    // (it stands in the most upright of its idle frames: how far it reaches is read there, and how white it is)
    let stand = 0;
    for (let i = 1; i < (n.idle ?? 1); i++) if (looks[first.idle! + i].y0 < looks[first.idle! + stand].y0 - 0.001) stand = i;
    const box = looks[first.idle! + stand];
    const wide = fw / (figure * res);
    const reach = [(0.5 - box.x0) * wide, (box.x1 - 0.5) * wide];
    const white = box.light > WHITE;
    const px = figure * res;
    const tex = await this.gl.paper(cv, { w: cv.width * k, h: cv.height * k, blur: 0.62 * Math.min(res, 1.5), pierce: 4, near: px * (white ? 0.06 : 0.11), far: px * (white ? 0.1 : 0.2), over: white ? 1.14 : 1.1, bias: white ? 0.07 : 0.04 }, this.slice);
    this.papers.set(key, { back: reach[right ? 0 : 1], fore: reach[right ? 1 : 0], tex, cw: cw / cv.width, ch: ch / cv.height, per, tall: ch / (figure * res), aspect: cw / ch, first, n, right, stand });
    cv.width = cv.height = 1;
  }

  /** Whether anyone stands on the stage in a shot. */
  private peopled(shot: number): boolean {
    return Object.values(this.home(shot)).some((a) => a.visible) || this.scene.shots[shot].acts?.some((a) => 'enter' in a) === true;
  }

  private async makeRook(): Promise<void> {
    const [cv, g] = canvas(4 * 128, 128);
    drawRook(g, 128);
    this.papers.set('rook', { tex: await this.gl.paper(cv, { w: cv.width, h: cv.height, blur: 0.8, pierce: 0 }, this.slice), cw: 0.25, ch: 1, per: 4, tall: 1, aspect: 1, first: { walk: 0 }, n: { walk: 4 }, right: true, back: 0.5, fore: 0.5, stand: 0 });
  }

  private async makeLetter(): Promise<void> {
    const [w, h] = [250, 340];
    const [cv, g] = canvas((LETTER_LINES + 1) * w, h);
    drawLetter(g, w, h);
    this.paints.set('letter', { tex: await this.gl.paper(cv, { w: cv.width, h: cv.height, blur: 0.7, pierce: 3.2, near: 42, far: 170 }, this.slice), aspect: w / h, x: 0.5, top: 0.05, bottom: 0.95, wide: 0.8, core: [0.1, 0.9], head: 0.5, crown: 0.05 });
    cv.width = 1;
  }

  private async makePaint(key: string, url: string): Promise<void> {
    const own = ownCut(key);
    const painted = await picture(own?.from ?? url);
    if (this.lost) return;
    const pic = own?.hand ? byHand(painted, HAND_LIGHT[key]) : painted;
    // (where the figure lies in its picture, and how white it is, from a thumbnail of it)
    const [, tg] = canvas(48, 72);
    tg.drawImage(pic, 0, 0, 48, 72);
    const b = readFigure(tg.getImageData(0, 0, 48, 72).data, 48, 72);
    // (a small face is drawn up to size, and softened by as much, so its outline is a curve and not its pixels)
    const face = pic.height < 300;
    const white = b.light > WHITE;
    const k = PAINT_H / pic.height;
    const px = pic.height * (b.y1 - b.y0);
    const [near, far] = white ? [0.05, 0.1] : face ? [0.19, 0.44] : [0.055, 0.22];
    const tex = await this.gl.paper(pic, { w: pic.width * k, h: PAINT_H, blur: face ? 0.75 : 1.1, pierce: white ? 4 : 3.2, near: px * near, far: px * far, over: own?.over ?? (white ? 1.05 : face ? 0.98 : 1.12), bias: own?.bias ?? (white ? 0.025 : 0.05), torn: face || key === 'keep' ? [0, 0] : b.torn }, this.slice);
    const set = headOf(key);
    this.paints.set(key, { tex, aspect: pic.width / pic.height, x: (b.x0 + b.x1) / 2, top: b.y0, bottom: b.y1, wide: b.x1 - b.x0, core: b.core, head: set?.[0] ?? Math.max(b.x0, Math.min(b.x1, b.face[0])), crown: set?.[1] ?? b.y0, small: face });
    if ('close' in pic) pic.close();
  }

  /** The colours of a land's panes: its painting's thumbnail, kept in the code (`tools/shadow-scenes/tints.py`). */
  private landPicture(land: string): Promise<ImageBitmap | HTMLCanvasElement> {
    return picture(LAND_TINTS[land] ?? LAND_TINTS.highlands, 32, 48);
  }

  private makeWindow(land: string, small: ImageBitmap | HTMLCanvasElement): void {
    const look = lookOfLand(land);
    this.lands.set(land, { look, win: this.gl.bake(small, look) });
    if ('close' in small) small.close();
  }

  private makeLayer(land: string, part: 'far' | 'ground' | 'near'): void {
    const it = this.lands.get(land);
    if (!it) return;
    const sh = this.gl.sh;
    const [W, H] = [SCENE_W + MARGIN * 2, sh + MARGIN * 2];
    const seed = [...land].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
    const k = Math.min(1, 0.75 / this.gl.px);
    const [cv, c] = canvas(W * k, H * k);
    c.scale(k, k);
    const y = GROUND * sh + MARGIN;
    if (part === 'far') drawFar(c, W, H, y - sh * 0.035, it.look.far, seed);
    else if (part === 'ground') drawGround(c, W, H, y, it.look.far, seed);
    else drawNear(c, W, H, it.look.near!, seed);
    it[part] = this.gl.shape(cv);
    cv.width = cv.height = 1;
  }

  /* ------------------------------------------------------------ the staging */

  /** Everyone as a shot leaves them: where a walk is going, so the picture is framed for it at once. */
  private home(shot: number): Record<string, ActorNow> {
    let h = this.homes.get(shot);
    if (!h) {
      const s = this.scene.shots[shot];
      const len = shotLength(s);
      h = actorsAt(this.scene, { shot, beat: beats(s).length - 1, t: 0, shotT: len });
      this.homes.set(shot, h);
    }
    return h;
  }

  private paintKey(who: string, shot: number): string | null {
    const m = this.scene.cast[who];
    const k = m && figKeyOf(m, this.cast[who], lookOf(this.scene, who, shot));
    return k && figArt(k) ? k : null;
  }

  private framing(shot: number, beat: number): Framing {
    const h = this.home(shot);
    const shown = Object.keys(h).filter((id) => h[id].visible && !this.scene.cast[id].role.startsWith('face:'));
    return framingOf(this.scene, this.scene.shots[shot], beat, shown, (id) => h[id].x, (id) => !!this.paintKey(id, shot));
  }

  /** The stage a close-up gives way to: the one who fills it and whoever they speak to, whole and large. */
  private pair(shot: number, who: string): Framing {
    const h = this.home(shot);
    const ids = Object.keys(h).filter((id) => h[id].visible && this.paperKey(id, 0));
    const near = ids.filter((id) => id !== who).sort((a, b) => Math.abs(h[a].x - h[who].x) - Math.abs(h[b].x - h[who].x))[0];
    const xs = [h[who].x, h[near ?? who].x];
    return { x: (xs[0] + xs[1]) / 2, span: Math.max(110, Math.abs(xs[0] - xs[1]) * 1.7), h: near ? 0.31 : 0.42, close: [], only: near ? [who, near] : [who] };
  }
  /** One alone: their painting, cut as said; for one who has none, or who is walking or striking, the stage figure, no larger than in a pair. */
  private solo(shot: number, who: string, cut: Cut, busy: boolean): Framing {
    const at: Framing = { x: this.home(shot)[who].x, span: 130, h: 0.33, close: [], only: [who] };
    return busy || !this.paintKey(who, shot) ? at : { ...at, close: [{ who, side: 'mid', cut }] };
  }

  /** The one a framing is on, if it is on one person only. */
  private lone(shot: number, f: Framing): string | undefined {
    if (f.close.length) return f.close.length === 1 ? f.close[0].who : undefined;
    if (f.only) return f.only.length === 1 ? f.only[0] : undefined;
    const h = this.home(shot);
    const ids = Object.keys(h).filter((id) => h[id].visible);
    return ids.length === 1 && !this.crowd() ? ids[0] : undefined;
  }

  /** The framing `t` s into a line: the shot's own, moved in as the talk goes on (`seatOf`), a close-up given back to the stage in time. */
  private seat(c: Cursor, length: number, acts: Record<string, ActorNow>): Framing {
    const s = this.scene.shots[c.shot];
    const all = this.framing(c.shot, c.beat);
    const h = this.home(c.shot);
    // (in stiller moves a line is seen one way from its first word to its last, but for a line already begun)
    const t = this.still || (this.pace.stiller && this.beat !== this.seenOut) ? 0 : c.t;
    // (walking on, or in the middle of a blow or a fall: that is seen whole, on the stage)
    const busy = (id: string): boolean => {
      const a = acts[id];
      if (!a) return false;
      const since = poseSince(this.scene, c, id, (q, l) => lineStart(q, l));
      return a.walking || a.pose === 'down' || (a.pose !== 'idle' && since < 1.5) || (!this.still && c.shot === 0 && opening(0, c.shotT, shotLength(s)) > 0 && !s.acts?.some((q) => q.who === id));
    };
    const from: Cut = s.angle === 'extreme' ? 'face' : s.angle === 'medium' ? 'whole' : 'waist';
    const lone = this.lone(c.shot, all);
    if (all.close.length) {
      const who = all.close[all.close.length - 1].who;
      const on = all.close.every((k) => h[k.who]?.visible && this.paperKey(k.who, 0));
      const others = Object.keys(h).some((id) => id !== who && h[id].visible && this.paperKey(id, 0));
      if (on && others && !keepsClose(s.angle, on, t, length)) return this.pair(c.shot, who);
      return lone ? { ...all, close: [{ who, side: 'mid', cut: cutOf(from, t, length) }] } : all;
    }
    // (what is spoken of hangs behind the stage: no face is put before it)
    const told = !!this.tellNow(c);
    if (lone) return told ? this.pair(c.shot, lone) : this.solo(c.shot, lone, cutOf(from, t, length), busy(lone));
    const line = s.lines?.[c.beat];
    const who = line && h[line.who]?.visible && this.paperKey(line.who, 0) ? line.who : undefined;
    if (!who || this.still) return all;
    const seat = seatOf(c.beat, t, length);
    if (seat === 'stage') return all;
    if (seat === 'pair' || told) return this.pair(c.shot, who);
    return this.solo(c.shot, who, seat, busy(who));
  }

  /** What is spoken of now; it stays while the same one goes on speaking. */
  private tellNow(c: Cursor): string | null {
    const { shots } = this.scene;
    const line = shots[c.shot].lines?.[c.beat];
    let told = this.told(line?.text);
    if (told || !line) return told;
    const said = shots.slice(0, c.shot + 1).flatMap((q, i) => (i < c.shot ? q.lines ?? [] : (q.lines ?? []).slice(0, c.beat)));
    for (let i = said.length - 1; i >= 0 && said[i].who === line.who && !told; i--) told = this.told(said[i].text);
    return told;
  }

  /** The Eidolon a line speaks of, if none stands on the stage as itself. */
  private told(text: string | undefined): string | null {
    const k = toldOf(text);
    if (k === 'letter') return k;
    return k && !Object.keys(this.scene.cast).some((id) => figKeyOf(this.scene.cast[id], this.cast[id], 0) === k) ? k : null;
  }

  /** Whose fellows march behind an army's opening. */
  private crowd(): string | null {
    return /^(intro|boss):/.test(this.scene.id) && this.scene.cast.escort ? 'escort' : null;
  }

  /** Jumped to a place in the film: everything stands where it would by now. */
  snap(): void {
    this.snapNext = true;
  }

  /** The picture's width now (px), and whether it is the film's full size, for the log. */
  get wide(): number {
    return this.gl.w;
  }
  full = true;

  /** One frame, or none more: a fault in the drawing gives the film back to the painted panels rather than ending it. */
  frame(c: Cursor, clock: number, kick: readonly [number, number], weather: Weather): void {
    if (this.lost) return;
    try {
      const now = performance.now();
      const was = this.pace.stiller;
      const w = this.still ? null : this.pace.frame(now, this.gl.w, !this.whole);
      // (a phone that cannot keep up is given a smaller picture to draw: the paper's edges soften, and the film plays on)
      if (w) {
        this.gl.size(w, Math.round((w * this.gl.h) / this.gl.w));
        this.full = false;
      }
      const beat = `${c.shot}/${c.beat}`;
      if (this.pace.stiller && !was) this.seenOut = beat;
      if (beat !== this.beat) this.begun = clock;
      this.beat = beat;
      // (in stiller moves: on a steady beat, and hardly at all while nothing moves)
      if (this.pace.stiller && !this.snapNext && !w && !drawsNow(now - this.drawn, this.lively || clock - this.begun < 2 || this.leaving >= 0 || this.stir > 0 || !this.whole)) return;
      this.drawn = now;
      this.draw(c, clock, kick, weather);
    } catch (e) {
      console.warn('shadow scenes:', e);
      this.lost = true;
    }
  }

  /** `clock`: the film's own (s); `kick`: a shake (scene px). */
  private draw(c: Cursor, clock: number, kick: readonly [number, number], weather: Weather): void {
    const { gl, scene } = this;
    const s = scene.shots[c.shot];
    const snap = this.snapNext || this.still;
    this.snapNext = false;
    const dt = Math.max(0, Math.min(this.pace.stiller ? 0.3 : 0.1, clock - this.last));
    this.last = clock;
    // (in stiller moves the camera comes to rest and the air clears; the walks, the blows and the falls are as they were)
    this.stir = this.still ? 0 : this.pace.stiller ? (snap ? 0 : ease(this.stir, 0, dt, 0.5)) : 1;
    if (this.stir < 0.01) this.stir = 0;
    const { stir } = this;
    const still = stir === 0;
    const sh = gl.sh;
    const len = shotLength(s);
    const line = s.lines?.[c.beat];
    // the window: one goes dark before the next is lit
    const want = landAt(scene, c.shot);
    if (want !== this.land) {
      if ((snap && this.lands.has(want)) || !this.land) {
        this.landAt = snap ? clock - KINDLE_S : clock;
        this.land = want;
        this.leaving = -1;
        this.view = null;
      } else if (this.leaving < 0) this.leaving = clock;
      else if (clock - this.leaving > DOWN_S && this.lands.has(want)) {
        this.land = want;
        this.landAt = clock;
        this.leaving = -1;
        this.view = null;
        this.closes = [];
      }
    }
    // (jumped to: its window is lit already, and whoever is up is up)
    if (snap) {
      this.landAt = Math.min(this.landAt, clock - KINDLE_S);
      for (const k of this.closes) k.up = Math.min(k.up, clock - 9);
    }
    const land = this.lands.get(this.land)!;
    const { look } = land;
    const light = lightAt({
      sinceLand: clock - this.landAt, shotT: c.shotT, left: len - c.shotT, fx: s.fx ?? [], shout: line?.tone === 'shout' ? c.t : -1,
      burst: burstOf(s, c.shotT, (l) => lineStart(s, l)), clock, last: c.shot === scene.shots.length - 1, still: this.still,
    });
    // (a figure filling the window has the light flare round it)
    light.gain *= 1 + 0.25 * this.near;
    if (this.leaving >= 0) light.gain *= Math.max(0, 1 - (clock - this.leaving) / DOWN_S);
    // the framing, moved to rather than cut to
    const length = beats(s)[c.beat] ?? len;
    const acts = actorsAt(scene, c);
    const f = this.seat(c, length, acts);
    if (!this.view || snap) this.view = { ...f };
    else for (const k of ['x', 'span', 'h'] as const) this.view[k] = ease(this.view[k], f[k], dt, 0.3);
    this.near = snap ? (f.close.length ? 1 : 0) : ease(this.near, f.close.length ? 1 : 0, dt, 0.16);
    const u = Math.min(1, c.shotT / Math.max(0.5, len));
    // (the picture is never quite still: it slides one way through a line and the other through the next, nearer or farther as it goes)
    const way = (c.shot + c.beat) % 2 ? 1 : -1;
    const v1 = Math.min(1, c.t / Math.max(1.5, length));
    const slide = stir * (s.move === 'pan' || s.move === 'track' ? (0.5 - u) * 60 : way * (v1 - 0.5) * 38);
    const nearer = stir * (s.move === 'pullOut' ? 0.07 * (1 - u) : s.move === 'snapZoom' ? 0.08 * Math.min(1, c.shotT / 0.2) : s.move === 'pushIn' ? 0.07 * u : way > 0 ? 0.05 * v1 : 0.05 * (1 - v1));
    this.glide = snap ? slide : ease(this.glide, slide, dt, 0.35);
    this.push = snap ? nearer : ease(this.push, nearer, dt, 0.35);
    const { glide, push } = this;
    const zoom = 1.01 + push + this.near * 0.03;
    // (over an empty land the sun goes down as we watch)
    const L = [look.light[0] * SCENE_W, (look.light[1] + (this.still || this.peopled(c.shot) ? 0 : 0.09 * u)) * sh] as const;
    const at = (depth: number): Record<string, number | number[]> => ({ uZoom: 1 + (zoom - 1) * depth, uOff: [MARGIN - (glide + kick[0]) * depth, MARGIN - kick[1] * depth] });
    const lamp = look.power * light.gain * Math.min(1, light.reveal * 1.4);
    const fade = GROUND * sh;
    // (under this the ground is quite black, and nothing is drawn there but the weather)
    const foot = fade + 172;

    gl.begin();
    gl.black();
    gl.glass(land.win, foot, {
      ...at(0.4), uTime: clock, uLight: [L[0] + MARGIN, L[1] + MARGIN], uReach: look.reach, uPower: look.power, uGain: light.gain, uReveal: light.reveal * sh, uDead: light.dead,
      uRing: light.ring < 0 ? -1 : light.ring * sh, uWhite: light.white, uDisc: look.disc ?? 0, uRays: s.rays ? 1.5 : 1, uStill: still ? 1 : 0, uCol: look.col, uFlash: look.col,
    });
    // (the far land is hazed, so what stands before it is the blackest thing in the picture)
    const hue = look.pal[1].map((v, i) => (v + look.col[i] * 0.6) / 1.6);
    const haze = mul(hue, (0.11 / Math.max(0.2, 0.3 * hue[0] + 0.59 * hue[1] + 0.11 * hue[2])) * (0.45 + 0.4 * lamp));
    if (land.far) gl.layer(land.far, foot, { ...at(0.6), uFade: fade, uInk: haze, uCol: mul(look.col, 0.12), uReach: look.reach * 1.2, uGain: lamp, uLight: L });

    const fig = { uLight: L, uCol: look.col, uReach: look.reach * 1.5 };
    // the last keep on its hill, its windows cut through
    const castle = look.far === 'keep' ? this.paints.get('keep') : undefined;
    if (castle) {
      const kh = 560 * (1 + push);
      gl.figure(castle.tex, land.win, { ...fig, uA: [0, 0, 1, 1], uB: [0, 0, 1, 1], uU: 0, uBox: [SCENE_W / 2 + (glide + kick[0]) * 0.7, fade + 26, kh * castle.aspect, kh], uBend: [0, 0, 0, 0], uFlip: 1, uPierce: 1.6, uInk: mul(haze, 0.3), uGain: lamp });
    }
    // a land with nobody in it is not still: rooks go over, near and far
    const rook = this.papers.get('rook');
    const empty = !this.still && !this.peopled(c.shot);
    if (rook && !this.still && !this.peopled(c.shot) && !f.close.length)
      for (let i = 0; i < 9; i++) {
        const near = i % 3;
        const size = [46, 74, 128][near];
        const run = SCENE_W + 400;
        const x = ((clock * [54, 84, 150][near] + i * 263) % run) - 200;
        const y = sh * (0.16 + 0.34 * ((i * 0.37) % 1)) + 20 * Math.sin(clock * 0.9 + i * 2);
        this.puppet(rook, actingAt('walk', clock * 0.9 + i * 0.21, 4), [x, y, size, size], 1, [0, 0], { ...fig, uInk: mul(haze, [0.5, 0.2, 0][near]), uGain: lamp * 0.5 });
      }
    // one who is only spoken of: a shadow on the glass itself, risen behind them all
    const told = this.tellNow(c);
    if (told && told !== this.ghost.key && this.ghost.on < 0.02) this.ghost.key = told;
    if (snap) {
      this.came.clear();
      this.late.clear();
    }
    if (snap) this.ghost.key = told ?? this.ghost.key;
    this.ghost.on = snap ? (told ? 1 : 0) : ease(this.ghost.on, told && told === this.ghost.key ? 1 : 0, dt, told ? 0.7 : 0.3);
    const gp = this.ghost.on > 0.01 ? this.paints.get(this.ghost.key) : undefined;
    if (gp) {
      const tall = gp.bottom - gp.top;
      // (a letter's lines are written as it is told of)
      const letter = this.ghost.key === 'letter';
      if (told === 'letter' && /\b(wrote|letter)\b/i.test(line?.text ?? '')) this.ghost.at ||= clock - (snap ? 9 : 0);
      if (!told) this.ghost.at = 0;
      const written = letter ? Math.min(LETTER_LINES - 0.01, this.still ? 99 : Math.max(0, clock - this.ghost.at - 0.8) * 1.3) : 0;
      const cell = Math.floor(written);
      const page = (i: number): number[] => (letter ? [i / (LETTER_LINES + 1), 0, 1 / (LETTER_LINES + 1), 1] : [0, 0, 1, 1]);
      const h = Math.min((letter ? 0.68 : 1) * 0.56 * sh / tall, (SCENE_W * 0.98) / (gp.aspect * gp.wide)) * (1 + 0.012 * stir * Math.sin(clock * 1.1));
      const y = fade - sh * (letter ? 0.19 : -0.015) + (1 - gp.bottom) * h + (1 - this.ghost.on) * h * 0.7;
      gl.figure(gp.tex, land.win, { ...fig, uA: page(cell), uB: page(Math.min(LETTER_LINES, cell + 1)), uU: letter ? Math.max(0, (written - cell - 0.6) / 0.4) : 0, uBox: [SCENE_W / 2 + (0.5 - gp.x) * h * gp.aspect + glide * 0.5, y, h * gp.aspect, h], uBend: [0.03 * stir * Math.sin(clock * 0.7), 0, 0, 0], uFlip: 1, uPierce: letter ? 2.4 : 0.8, uInk: mul(haze, letter ? 0.25 : 0.55), uGain: lamp * 0.9 });
    }
    // an army on the march behind its lord
    const crowd = this.crowd();
    if (crowd && this.near < 0.98) {
      const p = this.papers.get(this.paperKey(crowd, 0) ?? '');
      const n = p?.n.walk ?? 0;
      if (p && n)
        for (let i = 0; i < 11; i++) {
          const back = i % 2;
          const hh = sh * (back ? 0.075 : 0.1) * p.tall;
          const span = SCENE_W + 240;
          const x = span - (((i * 97 + clock * (this.still ? 0 : back ? 26 : 36)) % span) + 0) - 120;
          const a = actingAt('walk', clock + i * 0.37, n, this.still);
          this.puppet(p, a, [x, fade + 4 - (back ? 26 : 8) + this.near * hh, p.aspect * hh, hh], p.right ? -1 : 1, [0, 0], { ...fig, uInk: mul(haze, back ? 0.8 : 0.45), uGain: lamp * 0.35, uPierce: 0.8 });
        }
    }
    if (land.ground) gl.layer(land.ground, foot, { ...at(1), uFade: fade, uInk: [0, 0, 0], uCol: mul(look.col, 0.05), uReach: look.reach, uGain: lamp, uLight: L });

    // the figures, whole, acting
    const v = this.view;
    const ids = Object.keys(acts).filter((id) => acts[id].visible);
    // (no two stand in each other's paper: the closer the script has them, the nearer they stand, but never one over another)
    const tall = (id: string): number => {
      const a = acts[id];
      const m = scene.cast[id];
      const kind = this.cast[id]?.kind;
      const rel = m.role === 'duchess' ? 0.55 : Math.min(2.1, ((kind && kind !== 'standKing' && UNITS[kind] ? figureOf(this.sheetOf(id, a.look)!) * UNITS[kind].scale : 60) * (m.scale ?? 1)) / 60);
      return Math.min(0.5, v.h * (rel < 1 && m.role !== 'duchess' ? 0.35 + 0.65 * rel : rel)) * sh;
    };
    const homes = this.home(c.shot);
    const base = (x: number): number => SCENE_W / 2 + ((x - v.x) / v.span) * SCENE_W * 0.86;
    // (what each does of its own, where the script has it only stand: walking on as the film opens, speaking, turning to whoever speaks)
    const moves = ids.map((id) => {
      const a = acts[id];
      const p = this.papers.get(this.paperKey(id, a.look) ?? '');
      let own = 0;
      let facing: number = a.facing === 'right' ? 1 : -1;
      let act: Acting | null = null;
      if (!p) return { own, facing, act, off: 0 };
      const free = !this.still && !a.walking && a.pose === 'idle';
      const off = free && homes[id].x === a.x && !scene.shots[0].acts?.some((q) => q.who === id) ? opening(c.shot, c.shotT, len) : 0;
      const talker = line && line.who !== id && acts[line.who]?.visible ? acts[line.who] : null;
      if (off > 0) {
        const side = a.x <= SCENE_MID ? -1 : 1;
        facing = -side;
        act = actingAt('walk', c.shotT, p.n.walk ?? 1);
        return { own, facing, act, off: side * off };
      }
      if (free && line?.who === id) {
        const to = ids.filter((o) => o !== id).sort((q, w2) => Math.abs(acts[q].x - a.x) - Math.abs(acts[w2].x - a.x))[0];
        if (to) facing = Math.sign(acts[to].x - a.x) || facing;
        const g = gestureAt(c.t, length, line.tone);
        own = facing * PACE * g.step;
        const blow: Row | null = p.n.attack ? 'attack' : p.n.attack2 ? 'attack2' : null;
        if (g.walking && p.n.walk) act = actingAt('walk', c.t, p.n.walk);
        else if (blow && g.blow >= 0 && g.blow < playsFor(blow, p.n[blow]!)) act = actingAt(blow, g.blow, p.n[blow]!);
        else if (blow && g.raise > 0) act = { row: 'idle', a: 0, b: 0, u: g.raise };
      } else if (free && talker) facing = Math.sign(talker.x - a.x) || facing;
      return { own, facing, act, off: 0 };
    });
    this.lively = empty || !!crowd || told === 'letter' || kick[0] !== 0 || kick[1] !== 0 || moves.some((m) => !!m.act || m.off > 0) || ids.some((id) => acts[id].walking || acts[id].pose !== 'idle');
    // (each where it will stand, as wide as it is that way round; those the picture is not on go out to the sides)
    const grown = 1 + push * 1.2;
    const wanted = (id: string): boolean => !f.only || f.only.includes(id);
    const mid = f.only?.length ? f.only.reduce((n, id) => n + (homes[id]?.x ?? 0), 0) / f.only.length : 0;
    const on = ids.map((id, i) => {
      const p = this.papers.get(this.paperKey(id, acts[id].look) ?? '');
      const [l, r] = moves[i].facing > 0 ? [p?.back ?? 0, p?.fore ?? 0] : [p?.fore ?? 0, p?.back ?? 0];
      return { x: base(homes[id].x) + (moves[i].own / v.span) * SCENE_W * 0.86, l: l * tall(id) * grown, r: r * tall(id) * grown };
    });
    const mine = ids.map((_, i) => i).filter((i) => (f.only ? wanted(ids[i]) : on[i].x > -on[i].l && on[i].x < SCENE_W + on[i].r));
    // (too many or too broad for the picture: all of them a little smaller)
    const broad = mine.reduce((n, i) => n + on[i].l + on[i].r, 0);
    const fit = Math.min(1, (SCENE_W * 0.93 - GAP * Math.max(0, mine.length - 1)) / Math.max(1, broad));
    this.fit = snap ? fit : ease(this.fit, fit, dt, 0.25);
    const by = spread(mine.map((i) => ({ x: f.only ? Math.max(1, Math.min(SCENE_W - 1, on[i].x)) : on[i].x, l: on[i].l * fit, r: on[i].r * fit })), SCENE_W, GAP);
    const moved = ids.map((id, i) => {
      const k = mine.indexOf(i);
      if (k >= 0) return (f.only ? Math.max(1, Math.min(SCENE_W - 1, on[i].x)) - on[i].x : 0) + (mine.length === 1 && f.only ? SCENE_W / 2 + (on[i].l - on[i].r) * 0.4 * fit - Math.max(1, Math.min(SCENE_W - 1, on[i].x)) : by[k]);
      return f.only ? (homes[id].x < mid || (homes[id].x === mid && i % 2) ? Math.min(0, -on[i].r - 60 - on[i].x) : Math.max(0, SCENE_W + on[i].l + 60 - on[i].x)) : 0;
    });
    ids.forEach((id, i) => {
      const was = this.placed.get(id);
      this.placed.set(id, snap || was === undefined ? moved[i] : ease(was, moved[i], dt, 0.25));
    });
    this.seen.length = this.missing.length = 0;
    ids.forEach((id, i) => {
      const a = acts[id];
      const key = this.paperKey(id, a.look);
      const p = this.papers.get(key ?? '');
      if (!p || !gl.can('fig')) {
        if (key) {
          this.missing.push(id);
          this.late.set(id, clock);
        }
        return;
      }
      // (one whose paper was not cut in time rises on to the stage once it is)
      if (this.late.has(id) && !this.came.has(id)) this.came.set(id, clock);
      const rise = snap || !this.came.has(id) ? 1 : riseAt(clock - this.came.get(id)!);
      const { own, facing, act, off } = moves[i];
      const since = poseSince(scene, c, id, (sh2, l) => lineStart(sh2, l));
      let row = rowOf(a, (r) => !!p.n[r]);
      let t = a.walking ? a.walked : since;
      if (t > playsFor(row, p.n[row] ?? 1)) row = 'idle';
      // (standing, it holds its most upright frame, and breathes)
      const stood: Acting = { row: 'idle', a: p.stand, b: p.stand, u: 0 };
      const breath = stir * Math.sin(clock * 1.7 + i * 1.3);
      const acting = act ? (act.row === 'idle' ? { ...stood, u: act.u } : act) : row === 'idle' ? stood : actingAt(row, t, p.n[row] ?? 1, this.still);
      const h = tall(id) * this.fit * p.tall * grown * (1 + 0.006 * breath);
      const x = base(a.x) + ((own + off) / v.span) * SCENE_W * 0.86 + this.placed.get(id)! + (glide + kick[0]) * 1.2;
      if (x < -h || x > SCENE_W + h) return;
      const dir = this.turned(id, facing, clock, snap);
      const talks = line?.who === id && !still;
      const lean = 0.008 * breath * dir + (talks ? 0.02 * Math.max(0, Math.sin(clock * 4)) * dir : 0);
      const up = act && act.row === 'idle' ? (p.n.attack ? 'attack' : 'attack2') : null;
      const [back, fore] = [p.back, p.fore].map((q) => (q * h) / p.tall);
      if (this.near < 0.5) this.seen.push({ who: id, how: 'stage', x0: x - (dir > 0 ? back : fore), x1: x + (dir > 0 ? fore : back), top: fade + 10 - h / p.tall, foot: fade + 10, moving: a.walking || !!off || homes[id].x !== a.x });
      this.puppet(p, acting, [x, fade + 10 + (this.near + 1 - rise) * h * 1.05 + kick[1], p.aspect * h, h], dir * (p.right ? 1 : -1), [lean, 0], { ...fig, uInk: [0, 0, 0], uGain: lamp, uPierce: 1.15, ...(up ? { uB: this.cell(p, up, 0) } : {}) });
    });

    // the ones who fill the window, cut from their paintings: pushed up as they are wanted, drawn down after
    const now = f.close;
    for (const k of this.closes) if (k.down === null && !now.some((n) => n.who === k.who && n.side === k.side)) k.down = clock;
    for (const n of now) {
      const up = this.closes.find((k) => k.who === n.who && k.side === n.side && k.down === null);
      if (up) up.cut = n.cut ?? 'waist';
      else this.closes.push({ ...n, cut: n.cut ?? 'waist', up: snap ? clock - 9 : clock + (this.closes.length ? SINK_S * 0.6 : 0), down: null });
    }
    this.closes = this.closes.filter((k) => k.down === null || (!snap && clock - k.down < SINK_S));
    for (const k of this.closes) this.bust(k, c, snap ? 9 : dt, clock, acts, lamp, fig, kick, line?.who, line?.tone);
    if (this.closes.length && land.ground) gl.layer(land.ground, foot, { ...at(1), uFade: fade, uInk: [0, 0, 0], uCol: [0, 0, 0], uReach: 1, uGain: 0, uLight: L });
    if (land.near) gl.layer(land.near, foot, { ...at(1.5), uFade: fade, uInk: [0, 0, 0], uCol: mul(look.col, 0.02), uReach: look.reach, uGain: lamp, uLight: L });
    // the air
    const w = WEATHER[weather];
    if (w && !still) gl.specks(Math.round(w.n * stir * (this.saver ? 0.5 : 1)), w.kind, clock, mul(w.col, stir * Math.min(1, light.gain) * (0.35 + 0.65 * Math.min(1, light.reveal))), w.solid);
  }

  /** Which way a puppet's paper stands now, as it turns (1 to -1). */
  private turned(id: string, want: number, clock: number, snap: boolean): number {
    let t = this.turns.get(id);
    if (!t || snap) this.turns.set(id, (t = { dir: want, at: -9 }));
    if (t.dir !== want) {
      t.dir = want;
      t.at = clock;
    }
    const k = clock - t.at;
    const u = k >= TURN_S ? 1 : turnAt(k);
    return t.dir * (Math.abs(u) < 0.06 ? 0.06 : u);
  }

  private cell(p: Paper, r: Row, i: number): number[] {
    const n = (p.first[r] ?? 0) + i;
    return [(n % p.per) * p.cw, Math.floor(n / p.per) * p.ch, p.cw, p.ch];
  }

  private puppet(p: Paper, a: Acting, box: readonly number[], flip: number, bend: readonly [number, number], u: Record<string, number | readonly number[]>): void {
    this.gl.figure(p.tex, this.lands.get(this.land)!.win, { uA: this.cell(p, a.row, a.a), uB: this.cell(p, a.row, a.b), uU: a.u, uBox: box, uBend: [bend[0], bend[1], 0, 0], uFlip: flip, uPierce: 0, ...u });
  }

  private bust(k: Close, c: Cursor, dt: number, clock: number, acts: Record<string, ActorNow>, lamp: number, fig: Record<string, number | readonly number[]>, kick: readonly [number, number], speaker?: string, tone?: 'shout' | 'whisper'): void {
    const key = this.paintKey(k.who, c.shot);
    const p = key ? this.paints.get(key) : undefined;
    if (!p) {
      if (key) this.missing.push(k.who);
      k.up = clock;
      return;
    }
    const sh = this.gl.sh;
    const talks = speaker === k.who;
    const a = acts[k.who];
    const pair = k.side !== 'mid';
    const angle = this.scene.shots[c.shot].angle;
    const b = bodyAt(talks ? c.t : 0, clock, talks, talks ? tone : undefined, a?.pose ?? 'idle', poseSince(this.scene, c, k.who, (s, l) => lineStart(s, l)), k.who.length, this.stir === 0);
    // (the figure stands from under the picture's foot: its head high in the window, its waist in the dark of the ground)
    const tall = p.bottom - p.top;
    const full = tall > 0.62 && p.aspect < 0.9;
    // (the whole figure stands on the ground; from the waist it rises out of the dark; the face fills the glass)
    const own = key ? ownCut(key) : undefined;
    const side = !pair && own?.side === true;
    if (own?.whole || side) k.cut = 'whole';
    else if (p.small) k.cut = 'waist';
    const whole = !pair && k.cut === 'whole';
    let shown = pair ? 0.72 : whole ? 0.56 : k.cut === 'face' ? 1.4 : angle === 'low' ? 0.86 : 0.98;
    if (!full && !whole) shown *= 0.66;
    // (one whose painting is wide is drawn to the window's width)
    const width = ((shown * sh) / tall) * p.aspect * p.wide;
    shown *= Math.min(1, (SCENE_W * (pair ? 0.74 : k.cut === 'face' ? 1.9 : own?.fill ?? (whole ? 0.96 : 1.18))) / width);
    const bow = whole || pair ? 0 : ((p.crown - p.top) / tall) * shown;
    // (what is held above the head may go out of the picture: the head is what is looked at)
    const high = -bow + (side ? 0.17 : whole ? GROUND + 0.006 - shown : (angle === 'low' && k.cut !== 'face' ? 0.14 : pair ? 0.2 : k.cut === 'face' ? 0.13 : 0.15));
    // (from one cut to another it is moved in on, not cut to)
    k.tall = k.tall === undefined || this.still ? shown : ease(k.tall, shown, dt, 0.28);
    k.top = k.top === undefined || this.still ? high : ease(k.top, high, dt, 0.28);
    // (the whole figure stands in the middle by its breadth, its face by its head)
    const mid = k.cut === 'face' ? p.head : k.cut === 'whole' ? p.x : (p.x + p.head) / 2;
    k.mid = k.mid === undefined || this.still ? mid : ease(k.mid, mid, dt, 0.28);
    shown = k.tall;
    // (and always a little, all the while)
    const inOn = this.stir === 0 ? 0 : ((clock - k.up) % 12) / 6;
    const near = inOn > 1 ? 2 - inOn : inOn;
    const h = ((shown * sh) / tall) * b.grow * (1 + 0.09 * near * this.stir);
    const top = k.top * sh;
    // (moved in on, a face stays where it is and the body goes down into the dark)
    const foot = whole ? top + shown * sh : Math.max(top + h * tall, GROUND * sh + (full ? 12 : 90));
    const out = this.still ? 1 : k.down === null ? riseAt(clock - k.up) : sinkAt(clock - k.down);
    const flip = k.side === 'right' ? -1 : 1;
const w = h * p.aspect;
    // (of a pair, each stands to its side of the middle, a hand's breadth of light between their bodies)
    const [c0, c1] = p.core;
    const inner = SCENE_W / 2 + GAP * (k.side === 'left' ? -0.7 : 0.7);
    const at = side ? (0.5 - p.x) * w + (p.wide * w) / 2 - 24 : k.side === 'left' ? inner - (c1 - 0.5) * w : k.side === 'right' ? inner + (c1 - 0.5) * w : SCENE_W / 2 + (0.5 - k.mid) * w;
    const x = at + (this.still || pair ? 0 : (0.5 - near) * 44 * flip * this.stir) + (this.still ? 0 : (1 - Math.min(1, Math.max(0, out))) * (side ? -SCENE_W : -150) * flip) + kick[0] * 1.6;
    if (k.down === null) this.seen.push({ who: k.who, how: 'close', x0: flip > 0 ? x + (c0 - 0.5) * w : x - (c1 - 0.5) * w, x1: flip > 0 ? x + (c1 - 0.5) * w : x - (c0 - 0.5) * w, top: top + (whole || pair ? 0 : (p.crown - p.top) * h), foot });
    const y = foot + (side ? 0 : 1 - out) * (foot - top) * 0.95 - b.lift * h + (1 - p.bottom) * h + kick[1] * 1.6;
    const lit = talks || !speaker || !pair ? 1 : 0.55;
    const box = [x, y, h * p.aspect, h] as const;
    const bend = [b.bend * flip * 0.6, b.rot * flip] as const;
    this.gl.figure(p.tex, this.lands.get(this.land)!.win, { ...fig, uA: [0, 0, 1, 1], uB: [0, 0, 1, 1], uU: 0, uBox: box, uBend: [bend[0], bend[1], 0, 0], uFlip: flip, uPierce: lit, uInk: [0, 0, 0], uGain: lamp * lit });
    // (a foe's eyes burn, and flare as it speaks)
    const eyes = key ? EYES[key.replace(/^foe:/, '')] : undefined;
    if (!eyes || !this.scene.cast[k.who]) return;
    const blink = this.stir === 0 ? 1 : (clock * 0.37 + k.who.length * 0.3) % 1 < 0.035 ? 0.1 : 1;
    const hot = (talks ? 1.15 + 0.2 * Math.sin(clock * 11) : 0.85) * blink;
    for (const [ex, ey, er] of eyes.at) {
      const up = 1 - ey;
      let px = (ex - 0.5) * box[2] * flip + bend[0] * box[3] * up * up;
      let py = -up * box[3];
      const [cs, sn] = [Math.cos(bend[1] * up), Math.sin(bend[1] * up)];
      [px, py] = [cs * px - sn * py, sn * px + cs * py];
      const r = (er ?? 0.02) * box[3];
      this.gl.glow(x + px, y + py, r * 1.6, r * 1.6, mul(eyes.col ?? EYE_COL, hot * Math.min(1, lamp)), true);
    }
  }

  /** Everything the graphics held, let go with the film. */
  drop(): void {
    this.lost = true;
    this.canvas.removeEventListener('webglcontextlost', this.onLost);
    this.gl.drop();
    this.canvas.remove();
    this.papers.clear();
    this.paints.clear();
    this.lands.clear();
  }
}

/** What is read of a sheet's frame. */
interface Tex {
  frame: { x: number; y: number; width: number; height: number };
  source: { resolution: number; resource: CanvasImageSource };
}
