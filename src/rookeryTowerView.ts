// ROOKERY-TOWER (docs/notes/rookery-tower.md): the raven tower's loft on the screen, the room both the Rookery's tab (`hall.ts`) and a
// draw's stage (`rookeryView.ts`) stand in. Three paintings laid one over another (the night sky and the lands beyond; the wall with its
// window cut out and its perches; the letter desk) and the ravens between them: out in the sky a raven is drawn behind the wall, so the
// window's frame hides it as it should; in the room it is drawn over everything. `rookeryTowerRules.ts` says where everything stands and
// where a raven is at a moment; this only draws it. The room's life is the stylesheet's (`rookeryTower.css`): a few small pieces moved
// and faded by the compositor (the candles guttering, the stars, the moon's light); the ravens are drawn on two canvases of their own, by
// a draw's own loop as they fly and only as one stirs at rest, nothing running while the room is hidden, and all of it still with reduced motion.
//
// The paintings are the owner's: the room's (`src/art/rookery-tower/`, packed by `tools/rookery-tower/pack.py`) and the ravens
// (`src/art/ravens/`, cut by `tools/ravens/cut.py`): perched, lifting off (played backwards as it lands), flying, flying with a letter.

import { type Area, landOf } from './sim/board';
import { LOST_OVER } from './ravenLetters';
import { TOKENS_URL } from './ravenShared';
import { loadImage } from './render/loadImage';
import { stageRes } from './coolRules';
import { saverOn } from './settings';
import { AT_HOME, cageAt, DESK_LETTER, DESK_TOP, FLAMES, FLOCK_BOX, facesLeft, frameOf, homeSpot, horizonOf, notesAt, ROOM_TALL, SCONCES, SKY_BOX, SKY_FLOCK_BOX, type Pose, type RoomFit, type TowerBird } from './rookeryTowerRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The room's paintings, served and cached with the page (`build.mjs`). */
export const TOWER_URLS = { sky: 'ui/rookery-tower/sky.webp', heavens: 'ui/rookery-tower/heavens.webp', wall: 'ui/rookery-tower/wall.webp', fore: 'ui/rookery-tower/fore.webp', cage: 'ui/rookery-tower/cage.webp', notes: 'ui/rookery-tower/notes.webp' } as const;
/** The letter on the desk, folded and not yet sealed, and the sealed one at a raven's feet. */
export const FOLD_URL = 'ravens/letter-fold.webp';
export const NOTE_URL = 'ravens/letter-sealed.webp';
/** The ravens' sheets, each a strip of square frames: how many. */
export const RAVEN_SHEETS = { 'raven-perch': 4, 'raven-lift': 6, 'raven-fly': 8, 'raven-letter': 8 } as const;
export const sheetUrl = (name: keyof typeof RAVEN_SHEETS): string => `ravens/${name}.webp`;

/** A raven perched is an em (a share of the room's width); the sheets of the air are one bird in one cell, painted smaller, so drawn
 *  larger to be the same bird. Each cell's ground (where its feet stand), a share of its height, and its size in ems. */
const EM = 0.12;
const CELL = { sit: { size: 1, ground: 0.85 }, air: { size: 1.2, ground: 0.967 } } as const;
const SHEET_OF: Readonly<Record<Exclude<Pose, 'away'>, keyof typeof RAVEN_SHEETS>> = { perch: 'raven-perch', home: 'raven-perch', lift: 'raven-lift', land: 'raven-lift', fly: 'raven-fly', carry: 'raven-letter' };

/** The pictures the ravens are drawn from, loaded once and kept as bitmaps (about four megabytes, drawn from at every frame of a flight). */
type Pic = CanvasImageSource & { width: number; height: number };
const pics = new Map<string, Pic>();
const waiting = new Set<TowerRoom>();
const RAVEN_PICS = [...(Object.keys(RAVEN_SHEETS) as (keyof typeof RAVEN_SHEETS)[]).map(sheetUrl), NOTE_URL, TOKENS_URL];
let asked = false;
function loadPics(): void {
  if (asked) return;
  asked = true;
  for (const url of RAVEN_PICS)
    void loadImage(url).then((im) => (typeof createImageBitmap === 'function' ? createImageBitmap(im).catch(() => im) : im)).then((p) => {
      pics.set(url, p as Pic);
      for (const r of waiting) r.redraw();
      if (pics.size === RAVEN_PICS.length) waiting.clear();
    }, () => (asked = false));
}

/** A sheet with a glow round each of its birds, made once (gold for a hero's answer, violet and gold with Starfall worn): laid live, a
 *  blur would be drawn again at every beat. */
const glowing = new Map<string, HTMLCanvasElement>();
function glow(name: keyof typeof RAVEN_SHEETS, look: 'gold' | 'starfall'): Pic | undefined {
  const pic = pics.get(sheetUrl(name));
  const key = `${name}:${look}`;
  const had = glowing.get(key);
  if (had || !pic) return had ?? pic;
  const c = document.createElement('canvas');
  c.width = pic.width;
  c.height = pic.height;
  const g = c.getContext('2d')!;
  for (const [colour, blur] of look === 'gold' ? [['#f0b84a', 20], ['#f0b84a', 20], ['#ffd76a', 9], ['#ffd76a', 9]] as const : [['#f0c45a', 18], ['#f0c45a', 18], ['#c9a2ff', 8], ['#c9a2ff', 8]] as const) {
    g.shadowColor = colour;
    g.shadowBlur = blur;
    g.drawImage(pic, 0, 0);
  }
  glowing.set(key, c);
  return c;
}

/** One raven of the room: where it is, what it is doing and since when, and what a draw has given it. */
interface Bird {
  at: TowerBird;
  since: number;
  /** A hero answering: its token's place in the strip (its raven gold), or -1. */
  token: number;
}

/** One of the room's paintings, decoded as the room is made. (A picture, not a canvas: the pictures that hold still are flattened together
 *  by the browser, where a canvas of each is a layer more to lay at every frame, and cost a flight twice its slow frames.) */
export function painting(url: string, cls: string): HTMLImageElement {
  const img = el('img', cls);
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.src = url;
  void img.decode?.().catch(() => undefined);
  return img;
}

/** The room a draw will be staged in, made as the Rookery opens, its paintings decoded, so the draw's first frame has only to show it. */
let spare: TowerRoom | null = null;
export function readyRoom(): void {
  spare ??= new TowerRoom();
}
export function takeRoom(): TowerRoom {
  const room = spare ?? new TowerRoom();
  spare = null;
  return room;
}

/** A raven on its perch, at rest. */
function perched(home: number): TowerBird {
  const [x, y] = homeSpot(home);
  return { x, y, s: 1, rot: 0, flip: facesLeft(home), alpha: 1, where: 'room', pose: 'perch' };
}

export class TowerRoom {
  /** The room's box: lay it out to the size wanted, then `lay` the room in it. */
  readonly root = el('div', 'rtRoom');
  /** The whole room at its laid size, moved and scaled as one (`lay`): everything in the room is placed in it by shares. */
  readonly layer = el('div', 'rkLayer rtLayer');
  /** The ravens, drawn by the room's own hand on two canvases: those out in the sky under the wall, so the window's frame hides them as it
   *  should, and those in the room over everything. (Each once an element of its own: eleven moving layers with their wings beating cost a
   *  slow phone two frames in ten.) */
  private readonly skyFlock = el('canvas', 'rtFlock');
  private readonly flock = el('canvas', 'rtFlock');
  private drawn = '';
  private now = 0;
  private timer = 0;
  /** With motion reduced the ravens sit still. */
  reduced = false;
  /** COSMETICS: Starfall worn: the ravens glow violet and gold and fly with a trail of its stars. */
  starfall = false;
  /** The desk's letter and whatever is pressed on it (a draw's seal). */
  readonly desk = el('div', 'rtDesk');
  /** The desk at the foot of the room, and the empty cage hung from the rafters nearest to us. */
  private readonly fore = el('div', 'rtForeBox');
  private readonly cage = el('div', 'rtCage');
  private readonly wall = painting(TOWER_URLS.wall, 'rtWall');
  /** The letters waiting on the desk. */
  private readonly notes = el('div', 'rtNotes');
  private readonly birds: Bird[] = [];
  private readonly glints = new Map<Area, HTMLElement>();
  private fit: RoomFit = { lw: 0, lh: 0, x: 0, y: 0, k: 1, h: 0 };

  constructor() {
    const pic = painting;
    // (the sky: the lands lie still at its foot, and over them the heavens, the moon, the stars and the clouds, drift a little behind the
    //  arch, a few stars twinkling with them; the volcano's fire breathes on the horizon)
    const sky = el('div', 'rtSkyBox');
    sky.style.cssText = `left:${SKY_BOX.x0 * 100}%;top:${SKY_BOX.y0 * 100}%;width:${(SKY_BOX.x1 - SKY_BOX.x0) * 100}%;height:${(SKY_BOX.y1 - SKY_BOX.y0) * 100}%`;
    const heavens = el('div', 'rtHeavens');
    heavens.append(pic(TOWER_URLS.heavens, 'rtHeaven'));
    for (let i = 0; i < 9; i++) {
      const s = el('i', 'rtStar');
      const h = Math.imul(i + 3, 0x9e3779b1) >>> 0;
      s.style.cssText = `left:${22 + (h % 560) / 10}%;top:${8 + ((h >>> 9) % 700) / 10}%;animation-delay:-${((h >>> 18) % 50) / 10}s;animation-duration:${2.6 + ((h >>> 5) % 30) / 10}s`;
      heavens.append(s);
    }
    sky.append(pic(TOWER_URLS.sky, 'rtSky'), heavens, el('i', 'rtEmber'));
    this.desk.style.cssText = `left:${DESK_LETTER[0] * 100}%;top:${DESK_LETTER[1] * 100}%`;
    this.desk.append(pic(FOLD_URL, 'rtLetter'));
    this.fore.style.cssText = `top:${DESK_TOP * 100}%`;
    this.fore.append(pic(TOWER_URLS.fore, 'rtFore'));
    this.cage.append(pic(TOWER_URLS.cage, 'rtCagePic'));
    this.notes.append(pic(TOWER_URLS.notes, 'rtCagePic'));
    const lamp = ([x, y]: readonly [number, number], tip: boolean): HTMLElement => {
      const f = el('i', `rtFlame${tip ? ' tip' : ''}`);
      f.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
      f.append(el('i', 'rtFlameGlow'), ...(tip ? [el('i', 'rtFlameTip')] : []));
      return f;
    };
    // (the wall's candles have their flames painted: only their light is drawn, guttering. The desk's have bare wicks: a flame on each)
    this.layer.append(sky, this.skyFlock, this.wall, el('i', 'rtMoonlight'), ...SCONCES.map((p) => lamp(p, false)), this.fore, this.notes, ...FLAMES.map((p) => lamp(p, true)), this.cage);
    this.layer.append(this.desk, this.flock);
    this.root.append(this.layer);
    for (const [c, b] of [[this.skyFlock, SKY_FLOCK_BOX], [this.flock, FLOCK_BOX]] as const) c.style.cssText = `left:${b.x0 * 100}%;top:${b.y0 * 100}%;width:${(b.x1 - b.x0) * 100}%;height:${(b.y1 - b.y0) * 100}%`;
    for (let home = 0; home < AT_HOME; home++) this.birds.push({ at: perched(home), since: 0, token: -1 });
    if (pics.size < RAVEN_PICS.length) waiting.add(this);
    loadPics();
  }

  /** Lay the room in its box by `fit` (`roomFit`, `upperFit`): the layer's size, and its move and scale. */
  lay(fit: RoomFit): void {
    const sized = fit.lw !== this.fit.lw || fit.lh !== this.fit.lh;
    this.fit = fit;
    if (sized) {
      this.layer.style.width = `${fit.lw.toFixed(1)}px`;
      this.layer.style.height = `${fit.lh.toFixed(1)}px`;
      const res = stageRes(devicePixelRatio || 1, saverOn());
      for (const [c, b] of [[this.skyFlock, SKY_FLOCK_BOX], [this.flock, FLOCK_BOX]] as const) {
        c.width = Math.round(fit.lw * (b.x1 - b.x0) * res);
        c.height = Math.round(fit.lh * (b.y1 - b.y0) * res);
      }
      this.redraw();
    }
    this.layer.style.transform = `translate(${fit.x.toFixed(1)}px,${fit.y.toFixed(1)}px) scale(${fit.k.toFixed(4)})`;
  }

  /** Hang the cage in a box `w` wide whose top `under` px the page's own plates cover (`cageAt`). */
  hang(w: number, under = 0): void {
    const at = cageAt(this.fit, w, under);
    this.cage.style.cssText = `left:${(at.x * 100).toFixed(2)}%;top:${(at.y * 100).toFixed(2)}%;width:${(at.w * 100).toFixed(2)}%`;
  }

  /** Lay the waiting letters clear of the page's own buttons, which cover the room from `foot` css px down (`notesAt`). */
  layNotes(foot: number): void {
    const at = notesAt(this.fit, foot);
    this.notes.style.cssText = at ? `left:${(at.x * 100).toFixed(2)}%;top:${(at.y * 100).toFixed(2)}%;width:${(at.w * 100).toFixed(2)}%` : 'display:none';
  }

  /** Someone standing at the window (the Summoner, on the Rookery's tab): over the sky and the wall, under every light, raven and the desk. */
  atWindow(who: HTMLElement): void {
    this.wall.after(who);
  }

  /** A draw's raven brings a hero's answer: it is gold, with the hero's token (its place in the tokens' strip). */
  answers(home: number, token: number): void {
    this.birds[home].token = token;
  }

  /** Put a raven where the rules have it at this moment (`towerRavenAt`); `draw` then draws them all. */
  set(home: number, at: TowerBird, t: number): void {
    const b = this.birds[home];
    if (b.at.pose !== at.pose) b.since = t;
    b.at = at;
  }

  /** Where each raven is (the tools' and the tests' look at the room): its pose, whether it is out in the sky, and its middle (shares). */
  ravens(): { pose: Pose; sky: boolean; x: number; y: number }[] {
    return this.birds.map(({ at }) => ({ pose: at.pose, sky: at.where === 'sky', x: at.x, y: at.y - (EM * at.s) / 2 / ROOM_TALL }));
  }

  /** The room at rest: its ravens drawn again only as one of them stirs, looked at a few times a second, and not while it is hidden. */
  live(on: boolean): void {
    clearInterval(this.timer);
    this.timer = 0;
    if (!on) return;
    this.draw(performance.now());
    if (!this.reduced) this.timer = window.setInterval(() => {
      if (!this.root.isConnected) this.live(false);
      else if (!document.hidden) this.draw(performance.now());
    }, 200);
  }

  redraw(): void {
    this.drawn = '';
    this.draw(this.now);
  }

  /** Draw the ravens at `t` (ms, of whatever clock moves them), if any has moved or stirred since they were last drawn. */
  draw(t: number): void {
    this.now = t;
    if (!this.fit.lw) return;
    const frames = this.birds.map(({ at, since }, home) => (at.pose === 'away' ? -1 : frameOf(at.pose, home, t - since, t, this.reduced)));
    const key = this.birds.map(({ at }, i) => (at.pose === 'away' ? '' : `${at.pose}${frames[i]},${at.x.toFixed(4)},${at.y.toFixed(4)}`)).join(';');
    if (key === this.drawn) return;
    this.drawn = key;
    for (const [c, box, where] of [[this.skyFlock, SKY_FLOCK_BOX, 'sky'], [this.flock, FLOCK_BOX, 'room']] as const) {
      const some = this.birds.some((b) => b.at.where === where && b.at.pose !== 'away');
      // (a canvas with nobody on it is left alone once it is clear)
      if (!some && c.dataset.empty) continue;
      if (some) delete c.dataset.empty;
      else c.dataset.empty = '1';
      const g = c.getContext('2d')!;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      const res = c.width / (this.fit.lw * (box.x1 - box.x0));
      this.birds.forEach((b, i) => {
        if (b.at.where === where && frames[i] >= 0) this.drawBird(g, b, frames[i], res, box.x0, box.y0);
      });
    }
  }

  private drawBird(g: CanvasRenderingContext2D, b: Bird, frame: number, res: number, x0: number, y0: number): void {
    const { at } = b;
    const pose = at.pose as Exclude<Pose, 'away'>;
    const name = SHEET_OF[pose];
    const pic = b.token >= 0 && pose !== 'perch' ? glow(name, 'gold') : this.starfall ? glow(name, 'starfall') : pics.get(sheetUrl(name));
    if (!pic) return;
    const em = EM * this.fit.lw * res * at.s;
    const turn = (at.rot * Math.PI) / 180;
    // (its place is its feet's; painted facing right, mirrored to face left)
    g.setTransform(1, 0, 0, 1, (at.x - x0) * this.fit.lw * res, (at.y - y0) * this.fit.lh * res);
    g.rotate(turn);
    g.scale(at.flip ? -em : em, em);
    g.globalAlpha = at.alpha;
    const air = name !== 'raven-perch';
    if (this.starfall && air) {
      const trail = g.createLinearGradient(-1.7, 0, -0.35, 0);
      for (const [k, c] of [[0, '#b98cff00'], [0.6, '#b98cff'], [1, '#ffe08a']] as const) trail.addColorStop(k, c);
      g.fillStyle = trail;
      g.fillRect(-1.7, -0.52, 1.35, 0.06);
    }
    const { size, ground } = air ? CELL.air : CELL.sit;
    const w = pic.width / RAVEN_SHEETS[name];
    g.drawImage(pic, frame * w, 0, w, pic.height, -size / 2, -size * ground, size, size);
    // (home, its letter leaning at its feet)
    const note = pics.get(NOTE_URL);
    if (pose === 'home' && note) {
      g.save();
      g.translate(0.4, -0.18);
      g.rotate(0.21);
      g.drawImage(note, -0.15, -0.225, 0.3, 0.45);
      g.restore();
    }
    const tokens = pics.get(TOKENS_URL);
    if (b.token >= 0 && tokens && (pose === 'carry' || pose === 'land' || pose === 'home')) g.drawImage(tokens, b.token * tokens.height, 0, tokens.height, tokens.height, -0.8, -0.55, 0.62, 0.62);
    g.globalAlpha = 1;
  }

  /** A glint over a land on the horizon, made dark; `named` writes the land's name beside it. `light` lights it. */
  addGlint(land: Area, named: boolean): void {
    if (this.glints.has(land)) return;
    const [x, y] = horizonOf(land);
    const g = el('i', 'rtGlint');
    g.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
    g.append(el('i', 'rtSpark'));
    if (named) g.append(el('span', `rtLandName${x < 0.42 ? ' west' : x > 0.58 ? ' east' : ''}`, LOST_OVER[landOf(land)].replace(/^the /, '')));
    this.glints.set(land, g);
    this.skyFlock.before(g);
  }

  light(land: Area): void {
    const g = this.glints.get(land);
    if (g && !g.classList.contains('on')) g.classList.add('on');
  }
}
