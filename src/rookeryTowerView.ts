// ROOKERY-TOWER (docs/notes/rookery-tower.md): the raven tower's loft on the screen, the room both the Rookery's tab (`hall.ts`) and a
// draw's stage (`rookeryView.ts`) stand in. Three paintings laid one over another (the night sky and the lands beyond; the wall with its
// window cut out and its perches; the letter desk) and the ravens between them: out in the sky a raven is drawn behind the wall, so the
// window's frame hides it as it should; in the room it is drawn over everything. `rookeryTowerRules.ts` says where everything stands and
// where a raven is at a moment; this only draws it. The room's life is the stylesheet's (`rookeryTower.css`): a few small pieces moved
// and faded by the compositor (the ravens shifting on their perches, the candles guttering, the stars, the moon's light), nothing
// painted a frame, nothing running while the room is hidden, and all of it still with reduced motion.
//
// The paintings drop in by file name: `src/art/rookery-tower/{sky,wall,fore}.webp` (`tools/rookery-tower/pack.py`; until the owner's
// land they are stand-ins composed from paintings the game has, `standin.py`), and RAVENS stage 4's raven sheets
// (`src/art/ravens/raven-{perch,fly,letter}.webp`, and this stage's `raven-lift.webp`), each standing in as a drawn bird until it lands.

import type { Area } from './sim/board';
import { LOST_OVER } from './ravenLetters';
import { AT_HOME, DESK_LETTER, FLAMES, facesLeft, homeSpot, horizonOf, restOf, SKY_BOX, type RoomFit, type TowerBird } from './rookeryTowerRules';

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text = ''): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};

/** The room's three layers, served and cached with the page (`build.mjs`). */
export const TOWER_URLS = { sky: 'ui/rookery-tower/sky.webp', wall: 'ui/rookery-tower/wall.webp', fore: 'ui/rookery-tower/fore.webp' } as const;
/** The letter a raven carries (the quest board's sealed letter, until RAVENS stage 4's `letter-sealed.webp`). */
export const NOTE_URL = 'ui/quest-board/paper-letter-sealed.webp';

/** RAVENS stage 4's raven sheets that have landed (`src/art/ravens/`, by name), each a strip of square frames. */
const HAVE: readonly string[] = typeof __RAVEN_ART__ !== 'undefined' ? __RAVEN_ART__ : [];
/** A sheet's frames and how long its strip takes (s). */
const SHEETS = { 'raven-perch': [4, 0], 'raven-fly': [8, 0.64], 'raven-letter': [8, 0.64], 'raven-lift': [6, 0.36] } as const;

/** A raven from a painted sheet, if it has landed: a box showing one frame of the strip, stepped by the stylesheet. */
function sheetFigure(name: keyof typeof SHEETS, cls: string): HTMLElement | null {
  if (!HAVE.includes(name)) return null;
  const [frames, secs] = SHEETS[name];
  const box = el('i', `${cls} rtSheet`);
  box.style.cssText = `background-image:url("ravens/${name}.webp");background-size:${frames * 100}% 100%;--frames:${frames};${secs ? `animation-duration:${secs}s;` : ''}`;
  return box;
}

/** The raven perched, drawn (the stand-in until `raven-perch.webp` lands): a black bird facing right, its feet at the box's foot. */
function sitFigure(): HTMLElement {
  const box = el('i', 'rtSit');
  box.innerHTML = '<svg viewBox="0 0 34 34" aria-hidden="true"><path class="rkBody" d="M4.5 30.5 L9.5 20 Q10.5 11.5 17 9 Q19.5 4.6 24.2 5.2 Q26.6 5.6 27.6 7.6 L32.5 9.6 L27.4 10.9 Q26.6 16 23.4 20.6 Q20 25.6 14 26.4 L8.5 33 Z"/><path class="rtWingFold" d="M12 22.5 Q13 14.5 19.5 11.5 Q22.5 17 18.5 22.6 Q15.5 25.2 12 22.5 Z"/><path class="rtLegs" d="M16 26 L16.4 31.5 M19.6 25 L20.4 31.5 M14.4 31.6 H18.4 M18.6 31.6 H22.6"/><circle class="rkEye" cx="26" cy="7.7" r=".85"/></svg>';
  return box;
}

/** The raven in flight, drawn (the stand-in until `raven-fly.webp` lands): the flight's own black bird, its wings beating. */
export function ravenFigure(): HTMLElement {
  const box = el('i', 'rkBird');
  box.innerHTML = '<svg viewBox="0 0 40 26" aria-hidden="true"><path class="rkBody" d="M3 17 L7 14 Q13 10 22 11.5 Q27 9.5 31 10.6 L38.5 12.2 L31.6 13.8 Q28 16.2 22 16 Q14 18 8 16.4 Z"/><path class="rkWing up" d="M13 12.5 Q15 2 27 1 Q23 6 23 12.4 Z"/><path class="rkWing down" d="M13 14 Q16 23.5 26.5 24 Q22.5 19 22.6 15 Z"/><circle class="rkEye" cx="31.2" cy="11.4" r=".75"/></svg>';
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
    const sky = pic(TOWER_URLS.sky, 'rtSky');
    sky.style.cssText = `left:${SKY_BOX.x0 * 100}%;top:${SKY_BOX.y0 * 100}%;width:${(SKY_BOX.x1 - SKY_BOX.x0) * 100}%;height:${(SKY_BOX.y1 - SKY_BOX.y0) * 100}%`;
    // (the sky's life: a few stars that twinkle, each on its own time, and the moon's light breathing over the window)
    const stars = el('div', 'rtStars');
    stars.style.cssText = sky.style.cssText;
    for (let i = 0; i < 12; i++) {
      const s = el('i');
      const h = Math.imul(i + 3, 0x9e3779b1) >>> 0;
      s.style.cssText = `left:${22 + (h % 560) / 10}%;top:${6 + ((h >>> 9) % 480) / 10}%;animation-delay:-${((h >>> 18) % 50) / 10}s;animation-duration:${2.6 + ((h >>> 5) % 30) / 10}s`;
      stars.append(s);
    }
    const note = pic(NOTE_URL, 'rtLetter');
    this.desk.style.cssText = `left:${DESK_LETTER[0] * 100}%;top:${DESK_LETTER[1] * 100}%`;
    this.desk.append(note);
    this.layer.append(sky, stars, this.skyBirds, pic(TOWER_URLS.wall, 'rtWall'), el('i', 'rtMoonlight'), pic(TOWER_URLS.fore, 'rtFore'));
    for (const [x, y] of FLAMES) {
      const f = el('i', 'rtFlame');
      f.style.cssText = `left:${x * 100}%;top:${y * 100}%`;
      f.append(el('i', 'rtFlameGlow'), el('i', 'rtFlameTip'));
      this.layer.append(f);
    }
    this.layer.append(this.desk, this.roomBirds);
    this.root.append(this.layer);
    for (let home = 0; home < AT_HOME; home++) {
      const box = el('div', 'rtBird');
      const rest = restOf(home);
      box.style.cssText = `--round:${rest.round.toFixed(2)}s;--from:-${rest.from.toFixed(2)}s`;
      const lift = sheetFigure('raven-lift', 'rtLift');
      box.append(
        sheetFigure('raven-perch', 'rtSit') ?? sitFigure(),
        sheetFigure('raven-fly', 'rtFly') ?? Object.assign(ravenFigure(), { className: 'rkBird rtFly' }),
        ...(sheetFigure('raven-letter', 'rtCarry') ? [sheetFigure('raven-letter', 'rtCarry')!] : []),
        ...(lift ? [lift] : []),
        pic(NOTE_URL, 'rtNote'),
      );
      if (lift) box.classList.add('hasLift');
      if (box.querySelector('.rtCarry')) box.classList.add('hasCarry');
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
