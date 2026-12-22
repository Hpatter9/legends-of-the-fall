// SHADOW-SCENES (docs/notes/shadow-scenes.md): one film's stage, lit from behind: which window, who stands in it and where, what each is doing,
// and the light, a frame at a time, from the scene's own clock. What to do is `shadowRules.ts`; the drawing is `shadowGl.ts`; the paper
// lands `shadowLands.ts`. The figures are cut from the battle sheets the game has loaded already and from the painted films' paintings, so
// nothing is added to the game's size; all of it is let go as the film ends.

import { ALL_HEROES, UNITS } from '../sim/units';
import type { Scene, Weather } from '../sim/sceneScripts';
import type { Cast } from '../sim/sceneRules';
import { settings } from '../settings';
import { actorsAt, beats, lineStart, shotLength, type ActorNow, type Cursor } from './sceneClock';
import { battleSheet } from './awakenLook';
import { facesRightOf, figureOf, framesOf, loadAwakenedSheets, loadSomeSheets } from './sheets';
import { loadRulers, rulerTextures } from './rulerArt';
import { figArt, landArt } from './paintedArt';
import { figKeyOf, landAt, lookOf } from './paintedRules';
import { drawFar, drawGround, drawLetter, drawNear, drawRook, LETTER_LINES } from './shadowLands';
import { MARGIN, SCENE_W, ShadowGl, type Window } from './shadowGl';
import {
  actingAt, bodyAt, burstOf, CLOSE_S, EYES, gestureAt, keepsClose, opening, PACE, EYE_COL, framingOf, GROUND, KINDLE_S, lightAt, lookOfLand, playsFor, poseSince, spread, riseAt, rowOf, sinkAt, SINK_S, TURN_S, turnAt,
  toldOf, TOLD_SHEET, type Acting, type Framing, type LandLook, type Row,
} from './shadowRules';

const ROWS: readonly Row[] = ['idle', 'walk', 'attack', 'attack2', 'hurt', 'dead'];
/** A figure's height in its paper sheet, px, and a painting's. */
const PAPER_FIG = 190;
const PAINT_H = 760;
const SCENE_MID = 288;
/** Slower than this between frames (ms, over the last half second or so), and the picture is made smaller. */
const SLOW_MS = 36;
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
}
interface Land {
  look: LandLook;
  win: Window;
  far: WebGLTexture;
  ground: WebGLTexture;
  near?: WebGLTexture;
}
interface Close {
  who: string;
  side: 'mid' | 'left' | 'right';
  up: number;
  down: number | null;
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
const picture = async (url: string): Promise<HTMLImageElement> => {
  const i = new Image();
  i.src = url;
  await i.decode();
  return i;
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
  private drawn = 0;
  private pace = 20;
  private stepped = 0;
  private readonly ghost = { key: '', on: 0, at: 0 };
  private land = '';
  private landAt = 0;
  private leaving = -1;
  private last = 0;
  private snapNext = false;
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
  ) {
    this.canvas = gl.canvas;
    this.canvas.addEventListener('webglcontextlost', this.onLost);
  }

  /** A stage for this film, or null where the phone cannot draw it (the painted panels play it). */
  static for(scene: Scene, cast: Readonly<Record<string, Cast>>, still: boolean, saver: boolean): ShadowStage | null {
    const c = document.createElement('canvas');
    c.className = 'shStage';
    const gl = ShadowGl.on(c);
    return gl ? new ShadowStage(gl, scene, cast, still, saver) : null;
  }

  /** Bytes of pictures the stage has held at most (the canvas itself aside), for the measuring tool. */
  get most(): number {
    return this.gl.most;
  }

  /** Every window and figure the film shows made ready, one to a frame, so nothing is made while it plays. False if it cannot be. */
  async load(cssW: number, cssH: number): Promise<boolean> {
    try {
      const w = Math.min(this.saver ? 450 : 640, Math.round(cssW * Math.min(2, devicePixelRatio || 1)));
      this.gl.size(w, Math.round((w * cssH) / Math.max(1, cssW)));
      this.gl.compile();
      const s = this.scene;
      const looks = new Map<string, Set<number>>();
      const lands = new Set<string>();
      const paints = new Set<string>();
      s.shots.forEach((shot, i) => {
        lands.add(landAt(s, i));
        const acts = this.home(i);
        for (const id of Object.keys(s.cast)) {
          if (!acts[id].visible && !shot.acts?.some((a) => a.who === id && ('enter' in a || 'exit' in a))) continue;
          if (!looks.has(id)) looks.set(id, new Set());
          looks.get(id)!.add(acts[id].look);
        }
        for (const l of shot.lines ?? []) paints.add(this.told(l.text) ?? '');
        for (let b = 0; b <= (shot.lines?.length ?? 0); b++) for (const c of this.framing(i, b).close) paints.add(this.paintKey(c.who, i) ?? '');
      });
      paints.delete('');
      // the sheets (loaded with the game already, but for an awakened look seen for the first time)
      const kinds = Object.entries(this.cast).filter(([id]) => [...(looks.get(id) ?? [])].some((l) => l > 0)).map(([, c]) => c.kind).filter((k): k is string => !!k);
      if (kinds.length) await loadAwakenedSheets(kinds);
      if (Object.values(this.cast).some((c) => c.kind === 'standKing')) await loadRulers();
      const jobs: (() => void | Promise<void>)[] = [];
      const pictures = new Map([...paints].map((k) => [k, figArt(k as never)] as const));
      for (const land of lands) jobs.push(() => this.makeLand(land));
      for (const [id, set] of looks) for (const look of set) jobs.push(() => this.makePaper(id, look));
      if ([...lands].some((l) => lookOfLand(l).far === 'keep')) jobs.push(() => this.makePaint('keep', 'ui/war-table/keep-5.webp'));
      if (paints.has('letter')) jobs.push(() => this.makeLetter());
      if (s.shots.some((_, i) => !this.peopled(i))) jobs.push(() => this.makeRook());
      for (const k of paints) if (TOLD_SHEET[k]) jobs.push(() => this.makePaper('', 0, TOLD_SHEET[k]));
      for (const [k, a] of pictures) if (a && !TOLD_SHEET[k]) jobs.push(() => this.makePaint(k, a.url));
      for (const from = performance.now(); !this.gl.compiled && performance.now() - from < 5000; ) await nextFrame();
      // (as many to a frame as fit in half of one, so the dark is short and the page still answers a tap)
      let from = performance.now();
      for (const job of jobs) {
        await job();
        if (this.lost) return false;
        if (performance.now() - from < 8) continue;
        await nextFrame();
        from = performance.now();
      }
      return true;
    } catch (e) {
      console.warn('shadow scenes:', e);
      return false;
    }
  }

  /* ------------------------------------------------------------ what is made once */

  private sheetOf(id: string, look: number): string | null {
    const m = this.scene.cast[id];
    if (m.role === 'duchess') return 'duchess_goat';
    const kind = this.cast[id]?.kind;
    if (!kind || !UNITS[kind] || kind === 'standKing') return null;
    return ALL_HEROES.includes(kind) ? battleSheet(kind, look, 1) : UNITS[kind].sheet;
  }

  private paperKey(id: string, look: number): string | null {
    return this.cast[id]?.kind === 'standKing' ? 'king' : this.sheetOf(id, look);
  }

  private async makePaper(id: string, look: number, sheet?: string): Promise<void> {
    const key = sheet ?? this.paperKey(id, look);
    if (!key || this.papers.has(key)) return;
    const king = key === 'king';
    if (!king) await loadSomeSheets([key]);
    // (only the rows this film plays)
    const wants = new Set<Row>(sheet ? ['idle'] : ['idle', 'walk']);
    // (one who speaks steps up and raises what it carries)
    if (this.scene.shots.some((s) => s.lines?.some((l) => l.who === id))) wants.add('attack');
    for (const s of this.scene.shots)
      for (const a of s.acts ?? []) {
        if (a.who !== id) continue;
        if ('enter' in a || 'walk' in a || 'exit' in a) wants.add('walk');
        if ('pose' in a) wants.add(a.pose === 'strike' ? 'attack' : a.pose === 'cast' ? 'attack2' : a.pose === 'hurt' ? 'hurt' : a.pose === 'down' ? 'dead' : 'idle');
      }
    const list = (r: Row): readonly Tex[] => {
      if (king) return rulerTextures(settings().ruler, r === 'attack' ? 'strike' : r === 'attack2' ? 'cast' : r) ?? [];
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
    const k = (sheet ? 420 : PAPER_FIG) / figure;
    const total = [...rows.values()].reduce((n, l) => n + l.length, 0);
    const cw = Math.round(one.frame.width * k) + 6;
    const ch = Math.round(one.frame.height * k) + 6;
    const per = Math.max(1, Math.min(total, Math.floor(2048 / cw)));
    const [cv, g] = canvas(per * cw, Math.ceil(total / per) * ch);
    g.imageSmoothingQuality = 'high';
    const first: Paper['first'] = {};
    const n: Paper['n'] = {};
    let at = 0;
    for (const [r, l] of rows) {
      first[r] = at;
      n[r] = l.length;
      for (const t of l) {
        const res = t.source.resolution || 1;
        const f = t.frame;
        g.drawImage(t.source.resource, f.x * res, f.y * res, f.width * res, f.height * res, (at % per) * cw + 3, Math.floor(at / per) * ch + 3, cw - 6, ch - 6);
        at++;
      }
    }
    const res = one.source.resolution || 1;
    const right = king || facesRightOf(key);
    // (how far it reaches either side of its middle, standing: read from a thumbnail of its first frame)
    const [, tg] = canvas(48, 24);
    const i0 = first.idle!;
    tg.drawImage(cv, (i0 % per) * cw, Math.floor(i0 / per) * ch, cw, ch, 0, 0, 48, 24);
    const d = tg.getImageData(0, 0, 48, 24).data;
    let [x0, x1] = [24, 24];
    for (let q = 0; q < 48 * 24; q++) if (d[q * 4 + 3] > 90) [x0, x1] = [Math.min(x0, q % 48), Math.max(x1, (q % 48) + 1)];
    const reach = [((24 - x0) / 48) * (cw / (figure * k)), ((x1 - 24) / 48) * (cw / (figure * k))];
    this.papers.set(key, { back: reach[right ? 0 : 1], fore: reach[right ? 1 : 0],  tex: this.gl.paper(cv, (0.62 * k) / res, sheet ? 1 : 0), cw: cw / cv.width, ch: ch / cv.height, per, tall: ch / (figure * k), aspect: cw / ch, first, n, right });
    cv.width = cv.height = 1;
  }

  /** Whether anyone stands on the stage in a shot. */
  private peopled(shot: number): boolean {
    return Object.values(this.home(shot)).some((a) => a.visible) || this.scene.shots[shot].acts?.some((a) => 'enter' in a) === true;
  }

  private makeRook(): void {
    const [cv, g] = canvas(4 * 128, 128);
    drawRook(g, 128);
    this.papers.set('rook', { tex: this.gl.paper(cv, 0.8, 0), cw: 0.25, ch: 1, per: 4, tall: 1, aspect: 1, first: { walk: 0 }, n: { walk: 4 }, right: true, back: 0.5, fore: 0.5 });
  }

  private makeLetter(): void {
    const [w, h] = [250, 340];
    const [cv, g] = canvas((LETTER_LINES + 1) * w, h);
    drawLetter(g, w, h);
    this.paints.set('letter', { tex: this.gl.paper(cv, 0.7, 1), aspect: w / h, x: 0.5, top: 0.05, bottom: 0.95, wide: 0.8 });
    cv.width = 1;
  }

  private async makePaint(key: string, url: string): Promise<void> {
    const img = await picture(url);
    // (a small face is drawn up to size, and softened by as much, so its outline is a curve and not its pixels)
    const h = PAINT_H;
    const [cv, g] = canvas((h * img.naturalWidth) / img.naturalHeight, h);
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, cv.width, cv.height);
    // (where the figure lies in its picture, from a thumbnail of it)
    const [tiny, tg] = canvas(48, 72);
    tg.drawImage(cv, 0, 0, 48, 72);
    const d = tg.getImageData(0, 0, 48, 72).data;
    let [x0, x1, y0, y1] = [48, 0, 72, 0];
    for (let y = 0; y < 72; y++) for (let x = 0; x < 48; x++) if (d[(y * 48 + x) * 4 + 3] > 90) [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x + 1), Math.min(y0, y), Math.max(y1, y + 1)];
    if (x1 <= x0) [x0, x1, y0, y1] = [0, 48, 0, 72];
    tiny.width = 1;
    this.paints.set(key, { tex: this.gl.paper(cv, Math.max(1.1, (0.75 * h) / img.naturalHeight), img.naturalHeight < 300 ? 2 : 1), aspect: cv.width / cv.height, x: (x0 + x1) / 96, top: y0 / 72, bottom: y1 / 72, wide: (x1 - x0) / 48 });
    cv.width = cv.height = 1;
  }

  private async makeLand(land: string): Promise<void> {
    const look = lookOfLand(land);
    const art = landArt(land);
    const [small, g] = canvas(192, 288);
    for (const url of 'url' in art ? [art.url] : art.layers) g.drawImage(await picture(url), 0, 0, 192, 288);
    const win = this.gl.bake(small, look);
    await nextFrame();
    const sh = this.gl.sh;
    const [W, H] = [SCENE_W + MARGIN * 2, sh + MARGIN * 2];
    const seed = [...land].reduce((n, c) => (n * 31 + c.charCodeAt(0)) % 997, 7);
    const layer = (draw: (c: CanvasRenderingContext2D) => void): WebGLTexture => {
      const k = Math.min(1, 0.85 / this.gl.px);
      const [cv, c] = canvas(W * k, H * k);
      c.scale(k, k);
      draw(c);
      const t = this.gl.shape(cv);
      cv.width = cv.height = 1;
      return t;
    };
    const y = GROUND * sh + MARGIN;
    const far = layer((c) => drawFar(c, W, H, y - sh * 0.035, look.far, seed));
    const ground = layer((c) => drawGround(c, W, H, y, look.far, seed));
    await nextFrame();
    const near = look.near ? layer((c) => drawNear(c, W, H, look.near!, seed)) : undefined;
    this.lands.set(land, { look, win, far, ground, near });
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
  private acted(shot: number, who: string): Framing {
    const h = this.home(shot);
    const ids = Object.keys(h).filter((id) => h[id].visible && this.paperKey(id, 0));
    const near = ids.filter((id) => id !== who).sort((a, b) => Math.abs(h[a].x - h[who].x) - Math.abs(h[b].x - h[who].x))[0];
    const xs = [h[who].x, h[near ?? who].x];
    return { x: (xs[0] + xs[1]) / 2, span: Math.max(110, Math.abs(xs[0] - xs[1]) * 1.7), h: near ? 0.33 : 0.4, close: [] };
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

  /** One frame, or none more: a fault in the drawing gives the film back to the painted panels rather than ending it. */
  frame(c: Cursor, clock: number, kick: readonly [number, number], weather: Weather): void {
    if (this.lost) return;
    try {
      this.keepUp();
      this.draw(c, clock, kick, weather);
    } catch (e) {
      console.warn('shadow scenes:', e);
      this.lost = true;
    }
  }

  /** A phone that cannot keep up is given a smaller picture to draw, a step at a time: the paper's edges soften, and the film plays on. */
  private keepUp(): void {
    const now = performance.now();
    const gap = now - this.drawn;
    this.drawn = now;
    if (gap > 500 || this.still) return;
    this.pace = this.pace * 0.94 + gap * 0.06;
    if (this.pace < SLOW_MS || now - this.stepped < 1200 || this.gl.w <= 300) return;
    this.stepped = now;
    this.pace = 20;
    const w = Math.max(300, Math.round(this.gl.w * 0.78));
    this.gl.size(w, Math.round((w * this.gl.h) / this.gl.w));
  }

  /** `clock`: the film's own (s); `kick`: a shake (scene px). */
  private draw(c: Cursor, clock: number, kick: readonly [number, number], weather: Weather): void {
    const { gl, scene, still } = this;
    const s = scene.shots[c.shot];
    const snap = this.snapNext || still;
    this.snapNext = false;
    const dt = Math.max(0, Math.min(0.1, clock - this.last));
    this.last = clock;
    const sh = gl.sh;
    const len = shotLength(s);
    const line = s.lines?.[c.beat];
    // the window: one goes dark before the next is lit
    const want = landAt(scene, c.shot);
    if (want !== this.land) {
      if (snap || !this.land) {
        this.landAt = snap ? clock - KINDLE_S : clock;
        this.land = want;
        this.leaving = -1;
        this.view = null;
      } else if (this.leaving < 0) this.leaving = clock;
      else if (clock - this.leaving > DOWN_S) {
        this.land = want;
        this.landAt = clock;
        this.leaving = -1;
        this.view = null;
        this.closes = [];
      }
    }
    const land = this.lands.get(this.land)!;
    const { look } = land;
    const light = lightAt({
      sinceLand: clock - this.landAt, shotT: c.shotT, left: len - c.shotT, fx: s.fx ?? [], shout: line?.tone === 'shout' ? c.t : -1,
      burst: burstOf(s, c.shotT, (l) => lineStart(s, l)), clock, last: c.shot === scene.shots.length - 1, still,
    });
    // (a figure filling the window has the light flare round it)
    light.gain *= 1 + 0.25 * this.near;
    if (this.leaving >= 0) light.gain *= Math.max(0, 1 - (clock - this.leaving) / DOWN_S);
    // the framing, moved to rather than cut to
    const all = this.framing(c.shot, c.beat);
    const length = beats(s)[c.beat] ?? len;
    const onStage = all.close.every((k) => this.home(c.shot)[k.who]?.visible && this.paperKey(k.who, 0));
    let f = !all.close.length || keepsClose(s.angle, onStage, still ? 0 : c.t, length) ? all : this.acted(c.shot, all.close[all.close.length - 1].who);
    // (among three or more, the picture moves in on the one speaking and whoever they speak to)
    if (f === all && !still && !all.close.length && line && c.t > 0.8 && this.home(c.shot)[line.who]?.visible && this.paperKey(line.who, 0) && Object.values(this.home(c.shot)).filter((a) => a.visible).length > 2) f = this.acted(c.shot, line.who);
    if (!this.view || snap) this.view = { ...f };
    else for (const k of ['x', 'span', 'h'] as const) this.view[k] = ease(this.view[k], f[k], dt, 0.3);
    this.near = snap ? (f.close.length ? 1 : 0) : ease(this.near, f.close.length ? 1 : 0, dt, 0.16);
    const u = Math.min(1, c.shotT / Math.max(0.5, len));
    const glide = still ? 0 : s.move === 'pan' || s.move === 'track' ? (0.5 - u) * 44 : Math.sin(clock * 0.21) * 10;
    const push = still ? 0 : s.move === 'pullOut' ? 0.05 * (1 - u) : s.move === 'pushIn' ? 0.05 * u : s.move === 'snapZoom' ? 0.06 * Math.min(1, c.shotT / 0.2) : 0.02;
    const zoom = 1.01 + push + this.near * 0.03;
    // (over an empty land the sun goes down as we watch)
    const L = [look.light[0] * SCENE_W, (look.light[1] + (still || this.peopled(c.shot) ? 0 : 0.09 * u)) * sh] as const;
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
    gl.layer(land.far, foot, { ...at(0.6), uFade: fade, uInk: haze, uCol: mul(look.col, 0.12), uReach: look.reach * 1.2, uGain: lamp, uLight: L });

    const fig = { uLight: L, uCol: look.col, uReach: look.reach * 1.5 };
    // the last keep on its hill, its windows cut through
    const castle = look.far === 'keep' ? this.paints.get('keep') : undefined;
    if (castle) {
      const kh = 560 * (1 + push);
      gl.figure(castle.tex, land.win, { ...fig, uA: [0, 0, 1, 1], uB: [0, 0, 1, 1], uU: 0, uBox: [SCENE_W / 2 + (glide + kick[0]) * 0.7, fade + 26, kh * castle.aspect, kh], uBend: [0, 0, 0, 0], uFlip: 1, uPierce: 1.6, uInk: mul(haze, 0.3), uGain: lamp });
    }
    // a land with nobody in it is not still: rooks go over, near and far
    const rook = this.papers.get('rook');
    if (rook && !still && !this.peopled(c.shot) && !f.close.length)
      for (let i = 0; i < 9; i++) {
        const near = i % 3;
        const size = [46, 74, 128][near];
        const run = SCENE_W + 400;
        const x = ((clock * [54, 84, 150][near] + i * 263) % run) - 200;
        const y = sh * (0.16 + 0.34 * ((i * 0.37) % 1)) + 20 * Math.sin(clock * 0.9 + i * 2);
        this.puppet(rook, actingAt('walk', clock * 0.9 + i * 0.21, 4), [x, y, size, size], 1, [0, 0], { ...fig, uInk: mul(haze, [0.5, 0.2, 0][near]), uGain: lamp * 0.5 });
      }
    const acts = actorsAt(scene, c);
    // one who is only spoken of: a shadow on the glass itself, risen behind them all
    let told = this.told(line?.text);
    // (and it stays while the same one goes on speaking)
    if (!told && line) {
      const said = scene.shots.slice(0, c.shot + 1).flatMap((q, i) => (i < c.shot ? q.lines ?? [] : (q.lines ?? []).slice(0, c.beat)));
      for (let i = said.length - 1; i >= 0 && said[i].who === line.who && !told; i--) told = this.told(said[i].text);
    }
    if (told && told !== this.ghost.key && this.ghost.on < 0.02) this.ghost.key = told;
    if (snap) this.ghost.key = told ?? this.ghost.key;
    this.ghost.on = snap ? (told ? 1 : 0) : ease(this.ghost.on, told && told === this.ghost.key ? 1 : 0, dt, told ? 0.7 : 0.3);
    const wild = this.papers.get(TOLD_SHEET[this.ghost.key] ?? '');
    if (wild && this.ghost.on > 0.01) {
      // (one that has fought is seen moving, as it does)
      const hh = Math.min(0.5 * sh * wild.tall, (SCENE_W * 1.06 * wild.tall) / Math.max(0.4, wild.back + wild.fore));
      this.puppet(wild, actingAt('idle', clock * 0.6, wild.n.idle ?? 1, still), [SCENE_W / 2 + glide * 0.5, fade - sh * 0.03 + (1 - this.ghost.on) * hh * 0.7, wild.aspect * hh, hh], wild.right ? -1 : 1, [0, 0], { ...fig, uInk: mul(haze, 0.55), uGain: lamp * 0.9, uPierce: 0.9 });
    }
    const gp = this.ghost.on > 0.01 ? this.paints.get(this.ghost.key) : undefined;
    if (gp) {
      const tall = gp.bottom - gp.top;
      // (a letter's lines are written as it is told of)
      const letter = this.ghost.key === 'letter';
      if (told === 'letter' && /\b(wrote|letter)\b/i.test(line?.text ?? '')) this.ghost.at ||= clock - (snap ? 9 : 0);
      if (!told) this.ghost.at = 0;
      const written = letter ? Math.min(LETTER_LINES - 0.01, still ? 99 : Math.max(0, clock - this.ghost.at - 0.8) * 1.3) : 0;
      const cell = Math.floor(written);
      const page = (i: number): number[] => (letter ? [i / (LETTER_LINES + 1), 0, 1 / (LETTER_LINES + 1), 1] : [0, 0, 1, 1]);
      const h = Math.min((letter ? 0.68 : 1) * 0.56 * sh / tall, (SCENE_W * 0.98) / (gp.aspect * gp.wide)) * (still ? 1 : 1 + 0.012 * Math.sin(clock * 1.1));
      const y = fade - sh * (letter ? 0.19 : 0.03) + (1 - gp.bottom) * h + (1 - this.ghost.on) * h * 0.7;
      gl.figure(gp.tex, land.win, { ...fig, uA: page(cell), uB: page(Math.min(LETTER_LINES, cell + 1)), uU: letter ? Math.max(0, (written - cell - 0.6) / 0.4) : 0, uBox: [SCENE_W / 2 + (0.5 - gp.x) * h * gp.aspect + glide * 0.5, y, h * gp.aspect, h], uBend: [still ? 0 : 0.03 * Math.sin(clock * 0.7), 0, 0, 0], uFlip: 1, uPierce: letter ? 2.4 : 0.8, uInk: mul(haze, letter ? 0.25 : 0.55), uGain: lamp * 0.9 });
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
          const x = span - (((i * 97 + clock * (still ? 0 : back ? 26 : 36)) % span) + 0) - 120;
          const a = actingAt('walk', clock + i * 0.37, n, still);
          this.puppet(p, a, [x, fade + 4 - (back ? 26 : 8) + this.near * hh, p.aspect * hh, hh], p.right ? -1 : 1, [0, 0], { ...fig, uInk: mul(haze, back ? 0.8 : 0.45), uGain: lamp * 0.35 });
        }
    }
    gl.layer(land.ground, foot, { ...at(1), uFade: fade, uInk: [0, 0, 0], uCol: mul(look.col, 0.05), uReach: look.reach, uGain: lamp, uLight: L });

    // the figures, whole, acting
    const v = this.view;
    const ids = Object.keys(acts).filter((id) => acts[id].visible);
    // (no two stand in each other's paper: the closer the script has them, the nearer they stand, but never one over another)
    const tall = (id: string): number => {
      const a = acts[id];
      const m = scene.cast[id];
      const kind = this.cast[id]?.kind;
      const rel = m.role === 'duchess' ? 0.55 : Math.min(2.1, ((kind && kind !== 'standKing' && UNITS[kind] ? figureOf(this.sheetOf(id, a.look)!) * UNITS[kind].scale : 60) * (m.scale ?? 1)) / 60);
      return Math.min(0.5, v.h * rel) * sh;
    };
    const homes = this.home(c.shot);
    const base = (x: number): number => SCENE_W / 2 + ((x - v.x) / v.span) * SCENE_W * 0.86;
    const on = ids.map((id) => {
      const p = this.papers.get(this.paperKey(id, acts[id].look) ?? '');
      const [l, r] = acts[id].facing === 'right' ? [p?.back ?? 0, p?.fore ?? 0] : [p?.fore ?? 0, p?.back ?? 0];
      return { x: base(homes[id].x), l: l * tall(id), r: r * tall(id) };
    });
    // (too many or too broad for the picture: all of them a little smaller)
    const broad = on.filter((o) => o.x > -o.l && o.x < SCENE_W + o.r).reduce((n, o) => n + o.l + o.r, 0);
    const fit = Math.min(1, (SCENE_W * 1.2) / Math.max(1, broad));
    const placed = spread(on.map((o) => ({ x: o.x, l: o.l * fit, r: o.r * fit })), SCENE_W);
    ids.forEach((id, i) => {
      const a = acts[id];
      const p = this.papers.get(this.paperKey(id, a.look) ?? '');
      if (!p) return;
      // (what it does of its own, where the script has it only stand: walking on as the film opens, speaking, turning to whoever speaks)
      let own = 0;
      let facing: number = a.facing === 'right' ? 1 : -1;
      let act: Acting | null = null;
      const free = !still && !a.walking && a.pose === 'idle';
      const off = free && homes[id].x === a.x && !scene.shots[0].acts?.some((q) => q.who === id) ? opening(c.shot, c.shotT) : 0;
      const talker = line && line.who !== id && acts[line.who]?.visible ? acts[line.who] : null;
      if (off > 0) {
        const side = a.x <= SCENE_MID ? -1 : 1;
        own = side * off;
        facing = -side;
        act = actingAt('walk', c.shotT, p.n.walk ?? 1);
      } else if (free && line?.who === id) {
        const to = ids.filter((o) => o !== id).sort((q, w2) => Math.abs(acts[q].x - a.x) - Math.abs(acts[w2].x - a.x))[0];
        if (to) facing = Math.sign(acts[to].x - a.x) || facing;
        const g = gestureAt(c.t, length, line.tone);
        const room = to ? Math.max(0, Math.min(1, (Math.abs(acts[to].x - a.x) - 24) / 60)) : 1;
        own = facing * PACE * g.step * room;
        const blow: Row | null = p.n.attack ? 'attack' : p.n.attack2 ? 'attack2' : null;
        if (g.walking && p.n.walk) act = actingAt('walk', c.t, p.n.walk);
        else if (blow && g.blow >= 0 && g.blow < playsFor(blow, p.n[blow]!)) act = actingAt(blow, g.blow, p.n[blow]!);
        else if (blow && g.raise > 0) act = { row: 'idle', a: 0, b: 0, u: g.raise };
      } else if (free && talker) facing = Math.sign(talker.x - a.x) || facing;
      const since = poseSince(scene, c, id, (sh2, l) => lineStart(sh2, l));
      let row = rowOf(a, (r) => !!p.n[r]);
      let t = a.walking ? a.walked : since;
      if (t > playsFor(row, p.n[row] ?? 1)) row = 'idle';
      if (row === 'idle') t = clock + i * 0.31;
      const acting = act ?? actingAt(row, t, p.n[row] ?? 1, still);
      const h = tall(id) * fit * p.tall * (1 + push * 0.8);
      const x = base(a.x) + (own / v.span) * SCENE_W * 0.86 + placed[i] + (glide + kick[0]) * 1.2;
      if (x < -h || x > SCENE_W + h) return;
      const dir = this.turned(id, facing, clock, snap);
      const talks = line?.who === id && !still;
      const lean = talks ? 0.02 * Math.max(0, Math.sin(clock * 4)) * dir : 0;
      const up = act && act.row === 'idle' ? (p.n.attack ? 'attack' : 'attack2') : null;
      this.puppet(p, acting, [x, fade + 10 + this.near * h * 1.05 + kick[1], p.aspect * h, h], dir * (p.right ? 1 : -1), [lean, 0], { ...fig, uInk: [0, 0, 0], uGain: lamp, ...(up ? { uB: this.cell(p, up, 0) } : {}) });
    });

    // the ones who fill the window, cut from their paintings: pushed up as they are wanted, drawn down after
    const now = f.close;
    for (const k of this.closes) if (k.down === null && !now.some((n) => n.who === k.who && n.side === k.side)) k.down = clock;
    for (const n of now) {
      const up = this.closes.find((k) => k.who === n.who && k.side === n.side && k.down === null);
      if (!up) this.closes.push({ ...n, up: snap ? clock - 9 : clock + (this.closes.length ? SINK_S * 0.6 : 0), down: null });
    }
    this.closes = this.closes.filter((k) => k.down === null || (!snap && clock - k.down < SINK_S));
    for (const k of this.closes) this.bust(k, c, clock, acts, lamp, fig, kick, line?.who, line?.tone);
    if (this.closes.length) gl.layer(land.ground, foot, { ...at(1), uFade: fade, uInk: [0, 0, 0], uCol: [0, 0, 0], uReach: 1, uGain: 0, uLight: L });
    if (land.near) gl.layer(land.near, foot, { ...at(1.5), uFade: fade, uInk: [0, 0, 0], uCol: mul(look.col, 0.02), uReach: look.reach, uGain: lamp, uLight: L });
    // the air
    const w = WEATHER[weather];
    if (w && !still) gl.specks(Math.round(w.n * (this.saver ? 0.5 : 1)), w.kind, clock, mul(w.col, Math.min(1, light.gain) * (0.35 + 0.65 * Math.min(1, light.reveal))), w.solid);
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

  private bust(k: Close, c: Cursor, clock: number, acts: Record<string, ActorNow>, lamp: number, fig: Record<string, number | readonly number[]>, kick: readonly [number, number], speaker?: string, tone?: 'shout' | 'whisper'): void {
    const key = this.paintKey(k.who, c.shot);
    const p = key ? this.paints.get(key) : undefined;
    if (!p) return;
    const sh = this.gl.sh;
    const talks = speaker === k.who;
    const a = acts[k.who];
    const pair = k.side !== 'mid';
    const angle = this.scene.shots[c.shot].angle;
    const b = bodyAt(talks ? c.t : 0, clock, talks, talks ? tone : undefined, a?.pose ?? 'idle', poseSince(this.scene, c, k.who, (s, l) => lineStart(s, l)), k.who.length, this.still);
    // (the figure stands from under the picture's foot: its head high in the window, its waist in the dark of the ground)
    const tall = p.bottom - p.top;
    const full = tall > 0.62 && p.aspect < 0.9;
    let shown = (pair ? 0.72 : angle === 'extreme' ? 1.25 : angle === 'low' ? 0.86 : 0.98) * (full ? 1 : 0.66);
    // (one whose painting is wide is drawn to the window's width)
    const width = ((shown * sh) / tall) * p.aspect * p.wide;
    shown *= Math.min(1, (SCENE_W * (pair ? 0.86 : 1.18)) / width);
    // (it is moved in on, a little, all the while)
    const inOn = this.still ? 0 : Math.min(1, (clock - k.up) / (CLOSE_S * 2.4));
    const h = ((shown * sh) / tall) * b.grow * (1 + 0.07 * inOn);
    const top = (angle === 'low' ? 0.14 : pair ? 0.2 : 0.15) * sh;
    const foot = Math.max(top + shown * sh, GROUND * sh + (full ? 12 : 90));
    const out = this.still ? 1 : k.down === null ? riseAt(clock - k.up) : sinkAt(clock - k.down);
    const flip = k.side === 'right' ? -1 : 1;
    const x = (k.side === 'left' ? 0.25 : k.side === 'right' ? 0.73 : 0.5) * SCENE_W + (this.still ? 0 : (0.5 - inOn) * 34 * flip + (1 - Math.min(1, Math.max(0, out))) * -150 * flip) + kick[0] * 1.6 + (0.5 - p.x) * h * p.aspect * flip;
    const y = foot + (1 - out) * (foot - top) * 0.95 - b.lift * h + (1 - p.bottom) * h + kick[1] * 1.6;
    const lit = talks || !speaker || !pair ? 1 : 0.55;
    const box = [x, y, h * p.aspect, h] as const;
    const bend = [b.bend * flip * 0.6, b.rot * flip] as const;
    this.gl.figure(p.tex, this.lands.get(this.land)!.win, { ...fig, uA: [0, 0, 1, 1], uB: [0, 0, 1, 1], uU: 0, uBox: box, uBend: [bend[0], bend[1], 0, 0], uFlip: flip, uPierce: lit, uInk: [0, 0, 0], uGain: lamp * lit });
    // (a foe's eyes burn, and flare as it speaks)
    const eyes = key ? EYES[key.replace(/^foe:/, '')] : undefined;
    if (!eyes || !this.scene.cast[k.who]) return;
    const blink = this.still ? 1 : (clock * 0.37 + k.who.length * 0.3) % 1 < 0.035 ? 0.1 : 1;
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
