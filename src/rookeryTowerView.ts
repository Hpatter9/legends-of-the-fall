// ROOKERY-TOWER (docs/notes/rookery-tower.md): the raven tower's loft on the screen, the room both the Rookery's tab (`hall.ts`) and a
// draw's stage (`rookeryView.ts`) stand in. Three paintings laid one over another (the night sky and the lands beyond; the wall with its
// window cut out and its perches; the letter desk) and the ravens between them: out in the sky a raven is drawn behind the wall, so the
// window's frame hides it as it should; in the room it is drawn over everything. `rookeryTowerRules.ts` says where everything stands and
// where a raven is at a moment; this only draws it. The room's life is the stylesheet's (`rookeryTower.css`): a few small pieces moved
// and faded by the compositor (the ravens shifting on their perches, the candles guttering, the stars, the moon's light), nothing
// painted a frame, nothing running while the room is hidden, and all of it still with reduced motion.
//
// The paintings are the owner's: the room's (`src/art/rookery-tower/`, packed by `tools/rookery-tower/pack.py`) and the ravens
// (`src/art/ravens/`, cut by `tools/ravens/cut.py`): perched, lifting off (played backwards as it lands), flying, flying with a letter.

import type { Area } from './sim/board';
import { LOST_OVER } from './ravenLetters';
import { AT_HOME, cageAt, DESK_LETTER, DESK_TOP, FLAMES, facesLeft, homeSpot, horizonOf, restOf, SCONCES, SKY_BOX, type RoomFit, type TowerBird } from './rookeryTowerRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The room's paintings, served and cached with the page (`build.mjs`). */
export const TOWER_URLS = { sky: 'ui/rookery-tower/sky.webp', heavens: 'ui/rookery-tower/heavens.webp', wall: 'ui/rookery-tower/wall.webp', fore: 'ui/rookery-tower/fore.webp', cage: 'ui/rookery-tower/cage.webp' } as const;
/** The letter on the desk, folded and not yet sealed, and the sealed one at a raven's feet. */
export const FOLD_URL = 'ravens/letter-fold.webp';
export const NOTE_URL = 'ravens/letter-sealed.webp';
/** The ravens' sheets, each a strip of square frames: how many. */
export const RAVEN_SHEETS = { 'raven-perch': 4, 'raven-lift': 6, 'raven-fly': 8, 'raven-letter': 8 } as const;
export const sheetUrl = (name: keyof typeof RAVEN_SHEETS): string => `ravens/${name}.webp`;

/** A raven from a painted sheet: a box showing one frame of the strip, stepped by the stylesheet. */
function sheetFigure(name: keyof typeof RAVEN_SHEETS, cls: string): HTMLElement {
  const box = el('i', `${cls} rtSheet`);
  box.style.cssText = `background-image:url("${sheetUrl(name)}");background-size:${RAVEN_SHEETS[name] * 100}% 100%`;
  return box;
}

/** One raven of the room: its box, and what was last set on it (a piece is restyled only when something changes). */
interface Bird {
  box: HTMLElement;
  at: string;
  pose: string;
  where: 'room' | 'sky';
  alpha: string;
}

export class TowerRoom {
  /** The room's box: lay it out to the size wanted, then `lay` the room in it. */
  readonly root = el('div', 'rtRoom');
  /** The whole room at its laid size, moved and scaled as one (`lay`): everything in the room is placed in it by shares. */
  readonly layer = el('div', 'rkLayer rtLayer');
  private readonly skyBirds = el('div', 'rtSkyBirds');
  private readonly roomBirds = el('div', 'rtBirds');
  /** The desk's letter and whatever is pressed on it (a draw's seal). */
  readonly desk = el('div', 'rtDesk');
  /** The desk at the foot of the room, and the empty cage hung from the rafters nearest to us. */
  private readonly fore = el('div', 'rtForeBox');
  private readonly cage = el('div', 'rtCage');
  private readonly birds: Bird[] = [];
  private readonly glints = new Map<Area, HTMLElement>();
  private fit: RoomFit = { lw: 0, lh: 0, x: 0, y: 0, k: 1, h: 0 };

  /** `warm`: a picture's address already fetched and decoded, if it has been (`warmRookery`). */
  constructor(warm: (url: string) => string = (u) => u) {
    const pic = (url: string, cls: string): HTMLImageElement => {
      const img = el('img', cls);
      img.src = warm(url);
      img.alt = '';
      img.decoding = 'async';
      img.draggable = false;
      return img;
    };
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
    const lamp = ([x, y]: readonly [number, number], tip: boolean): HTMLElement => {
      const f = el('i', `rtFlame${tip ? ' tip' : ''}`);
      f.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
      f.append(el('i', 'rtFlameGlow'), ...(tip ? [el('i', 'rtFlameTip')] : []));
      return f;
    };
    // (the wall's candles have their flames painted: only their light is drawn, guttering. The desk's have bare wicks: a flame on each)
    this.layer.append(sky, this.skyBirds, pic(TOWER_URLS.wall, 'rtWall'), el('i', 'rtMoonlight'), ...SCONCES.map((p) => lamp(p, false)), this.fore, ...FLAMES.map((p) => lamp(p, true)), this.cage);
    this.layer.append(this.desk, this.roomBirds);
    this.root.append(this.layer);
    for (let home = 0; home < AT_HOME; home++) {
      const box = el('div', 'rtBird');
      const rest = restOf(home);
      box.style.cssText = `--round:${rest.round.toFixed(2)}s;--from:-${rest.from.toFixed(2)}s`;
      box.append(sheetFigure('raven-perch', 'rtSit'), sheetFigure('raven-lift', 'rtLift'), sheetFigure('raven-fly', 'rtFly'), sheetFigure('raven-letter', 'rtCarry'), pic(NOTE_URL, 'rtNote'));
      this.roomBirds.append(box);
      this.birds.push({ box, at: '', pose: '', where: 'room', alpha: '' });
    }
    this.rest();
  }

  /** Lay the room in its box by `fit` (`roomFit`, `upperFit`): the layer's size, and its move and scale. */
  lay(fit: RoomFit): void {
    const sized = fit.lw !== this.fit.lw || fit.lh !== this.fit.lh;
    this.fit = fit;
    if (sized) {
      this.layer.style.width = `${fit.lw.toFixed(1)}px`;
      this.layer.style.height = `${fit.lh.toFixed(1)}px`;
      // (the ravens are placed in the layer's own px: laid afresh at its new size)
      for (const b of this.birds) b.at = '';
      this.rest();
    }
    this.layer.style.transform = `translate(${fit.x.toFixed(1)}px,${fit.y.toFixed(1)}px) scale(${fit.k.toFixed(4)})`;
  }

  /** Hang the cage in a box `w` wide whose top `under` px the page's own plates cover (`cageAt`). */
  hang(w: number, under = 0): void {
    const at = cageAt(this.fit, w, under);
    this.cage.style.cssText = `left:${(at.x * 100).toFixed(2)}%;top:${(at.y * 100).toFixed(2)}%;width:${(at.w * 100).toFixed(2)}%`;
  }

  /** Someone standing behind the desk (the Summoner, on the Rookery's tab): over the wall and its ravens' beam, under the desk. */
  behindDesk(who: HTMLElement): void {
    this.fore.before(who);
  }

  /** A raven's box (`home`: 0 to 9 a perch, 10 the sill), for what a draw hangs on it (a token, a glow). */
  bird(home: number): HTMLElement {
    return this.birds[home].box;
  }

  /** Every raven at home, at rest. */
  rest(): void {
    for (let home = 0; home < AT_HOME; home++) this.sit(home);
  }

  /** A raven on its perch, at rest. */
  sit(home: number): void {
    const [x, y] = homeSpot(home);
    this.set(home, { x, y, s: 1, rot: 0, flip: facesLeft(home), alpha: 1, where: 'room', pose: 'perch' });
  }

  /** Put a raven where the rules have it at this moment (`towerRavenAt`). Only what has changed is set. */
  set(home: number, at: TowerBird): void {
    const b = this.birds[home];
    if (b.pose !== at.pose) {
      b.pose = at.pose;
      b.box.dataset.pose = at.pose;
    }
    if (at.pose === 'away') return;
    if (b.where !== at.where) {
      b.where = at.where;
      (at.where === 'sky' ? this.skyBirds : this.roomBirds).append(b.box);
    }
    const tr = `translate(${(at.x * this.fit.lw).toFixed(1)}px,${(at.y * this.fit.lh).toFixed(1)}px) rotate(${at.rot.toFixed(1)}deg) scale(${(at.flip ? -at.s : at.s).toFixed(3)},${at.s.toFixed(3)})`;
    if (b.at !== tr) {
      b.at = tr;
      b.box.style.transform = tr;
    }
    const alpha = at.alpha < 1 ? at.alpha.toFixed(2) : '';
    if (b.alpha !== alpha) {
      b.alpha = alpha;
      b.box.style.opacity = alpha;
    }
  }

  /** A glint over a land on the horizon, made dark; `named` writes the land's name beside it. `light` lights it. */
  addGlint(land: Area, named: boolean): void {
    if (this.glints.has(land)) return;
    const [x, y] = horizonOf(land);
    const g = el('i', 'rtGlint');
    g.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
    g.append(el('i', 'rtSpark'));
    if (named) g.append(el('span', `rtLandName${x < 0.42 ? ' west' : x > 0.58 ? ' east' : ''}`, LOST_OVER[land].replace(/^the /, '')));
    this.glints.set(land, g);
    this.skyBirds.before(g);
  }

  light(land: Area): void {
    const g = this.glints.get(land);
    if (g && !g.classList.contains('on')) g.classList.add('on');
  }
}
