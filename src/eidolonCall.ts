// The Eidolon's call on the page (EIDOLONS batch 4, docs/notes/eidolons.md; the rules and timings are `eidolonRules.ts`, the sim's call is
// `sim/eidolons.ts`, the horn's fill `sim/warHorn.ts`). Three parts:
//
// - **The War Horn**, in the fight in the board's bottom corner (HORN-CORNER): the horn's painting (`horn-empty`) with its lit
//   painting (`horn-light`) revealed from the mouthpiece to the bell as it fills, and a glow along it that grows with it. A gain streams motes
//   of light into it (a boss wave's is a rush). Full, it turns to its ready painting with a warm aura of drifting runes and a sheen crossing
//   it, steady (nothing blinks). A tap when full blows it (a confirm the first time). Before the first Eidolon is bound the horn is not the
//   player's yet (HORN-GIFT, `hornHeld`). HORN-QUIET (docs/notes/horn-quiet.md): it is on no menu, and in a fight it shows only while it
//   can be blown (`hornShown`): it rises in with its chime as the fight is armed with it, and fades once blown. Which Eidolon answers it,
//   and how full it is, are the Pact Gallery's (the Eidolon Shrine's page).
// - **The call's cinematic**, built on the ultimate's moment (the dim, the hit-stop, the shake, the element's painted bursts, the flash) at
//   a larger scale: the horn swings up and is blown, a summoning circle draws itself across the board, the sky tears open in the Eidolon's
//   colour, its painted figure rises large between letterbox bars, breathing, with motes drifting off it, its name and title stamp in, then
//   its attack in beats (each with its bursts across the board, a flash and a sound; the first with the hit-stop and the full shake, and the
//   sim's strike let through on it so the foes fall under the blow), and the board is washed in its colour as the figure fades up and out.
//   The first call of each Eidolon always plays in full and cannot be skipped; after that a tap skips once a second has played, and the
//   Settings switch gives the short version. Reduced motion: no sweeps or shakes, the figure and words fade in and out held still. Battery
//   saver: fewer motes and bursts, the same beats.
// - **The sheets**: the first blow's confirm (the fight held while it is open), the horn's card at the camp (its fill, how it fills, the
//   Eidolons bound, a tap choosing the one that answers).
//
// It never changes the battle except through the sim's own order (`orderEidolon`); the page's fight loop asks `holds` before stepping it,
// and steps one tick when `wantsTick` (the strike).

import type { Battle, BattleEvent } from './sim/battle';
import type { Meta } from './sim/meta';
import { heartGift } from './sim/vaelkharHeart';
import { armEidolon, canCallEidolon, eidolonById, eidolonFullName, hornBlown, type Eidolon } from './sim/eidolons';
import { orderEidolon } from './sim/orders';
import { boundOf, chosenOf, hornHeld, hornOf, hornReady, seenCall, strikeLanded } from './sim/warHorn';
import { beatTimes, buildAt, hornShown, HORN_GONE_MS, HORN_RISE_MS, CALL_OVER_MS, strikeOverdue, BOARD_ZOOM, canSkip, CHOREO, EYES, hornLook, hornWords, lineOf, LOOKS, momentOf, motesFor, NO_EIDOLON, reactionOf, shotAt, skipTarget, TAP_ON_MS, SNAP_MS, SNAP_ZOOM, type MomentTimes, type Shot } from './eidolonRules';
import { breathReach, exitPoint, hitAt, markTime, marksOf, maxRuns, PASS, passPose, passShare, runFrom, SOURCES, spriteFrame, spritePlace, SPRITES as MONS, wakeRate, type AttackSource, type EidolonSprite, type Mark, type PassSpec, type Sprite } from './eidolonPass';
import askelSprite from './art/eidolons/sprites/askel.png';
import askelBreath from './art/eidolons/sprites/askel-breath.png';
import nivraSprite from './art/eidolons/sprites/nivra.png';
import nivraBreath from './art/eidolons/sprites/nivra-breath.png';
import aurelanSprite from './art/eidolons/sprites/aurelan.png';
import aurelanBreath from './art/eidolons/sprites/aurelan-breath.png';
import voltaraSprite from './art/eidolons/sprites/voltara.png';
import voltaraBreath from './art/eidolons/sprites/voltara-breath.png';
import gormSprite from './art/eidolons/sprites/gorm.png';
import vaelkharSprite from './art/eidolons/sprites/vaelkhar.png';
import vaelkharBreath from './art/eidolons/sprites/vaelkhar-breath.png';
import flameFire from './art/fx/vfx/flame_fire.png';
import sparkleFire from './art/fx/vfx/sparkle_fire.png';
import puffFire from './art/fx/vfx/puff_fire.png';
import fireExplosion from './art/fx/magic/fire_explosion.png';
import puffIce from './art/fx/vfx/puff_ice.png';
import statusIce from './art/fx/vfx/status_ice.png';
import pillarLight from './art/fx/vfx/pillar_light.png';
import sparkleLight from './art/fx/vfx/sparkle_light.png';
import lightNova from './art/fx/magic/light_nova.png';
import lightningStrike from './art/fx/magic/lightning_strike.png';
import lightningBurst from './art/fx/magic/lightning_burst.png';
import puffSand from './art/fx/vfx/puff_sand.png';
import earthBurst from './art/fx/magic/earth_burst.png';
import dustWhite from './art/fx/vfx/dust_white.png';
import smokeDark from './art/fx/vfx/smoke_dark.png';
import darkCircle from './art/fx/magic/dark_circle.png';
import { pictureFrame, ULT_CAM, zoomAboutPt } from './ultCameraRules';
import { fxUrl, groundSheets, nodeSheet, pageSheets, warmDueOf } from './eidolonWarmRules';
import { HornFan } from './hornFan';
import { defaultPick, fanNodes, READY_WAIT_MS, WARM_AFTER_MS } from './hornFanRules';
import { bakeBright, bakeGlow, CallCanvas, holdImage } from './callCanvas';
import { boulderPiece, chipPiece, driftPiece, emberPiece, flarePiece, fxPiece, glowBakes, markPiece, pillarGlow, stagePieces, stageScale, wakePiece, type CallEnv } from './callPieces';
import { faultLine, fxBudget, FX_CELL, jagged, pillarOrder, RING, spreadShocks, STRIKE_FX, type FxStrip, type StrikeLook } from './eidolonFx';
import { riderWord, type Fx } from './render/fx';
import type { Container, Sprite as GroundSprite } from 'pixi.js';
import { at as tileTop, depth as tileDepth, TH, TW } from './render/iso';
import { tileAt } from './sim/board';
import { GroundSheet, groundDecal, groundFrames, loadGroundSheet, type GroundTile } from './render/groundSheet';
import { BLOW, BLOW_FEEL, cracksFrame, DETONATIONS, SMOKE_SPOTS, pillarAt, pillarMs, riseIn, risePass, scorchFrame, sigilEnd, sigilFrame, sigilSpot, stageBudget, STAGED, wavePlan, WAVE_MS, type StagedLook, type StageTile, type WaveTile } from './eidolonStage';
import { play, playAll, duck, scoreAt, scoreOff, warmScore } from './render/sound';
import { HUSH } from './render/audioRules';
import { EpicRun, warmFigure } from './eidolonEpic';
import { EPIC_GROUND, iceFrame, ringTiles, EPIC_SHORT, epicHits, epicMoment, isEpic, standPoints, vaelkharFrame } from './eidolonEpicRules';
import { CALL_STYLE, FILM_DRIFT, filmAt, filmOf, isShadow, SHADOW_FILMS, shadowMoment, shadowUrl, type CallStyle } from './eidolonShadowRules';
import { coneGround, foeMiddle, keptAim, SHAPE, strikeShape, type EidolonAim } from './sim/eidolonShapes';
import { menuFoot, menuNote, ornateMenu, type OrnateMenu } from './ornateMenu';
import { settings, saverOn } from './settings';
import { screenShakes } from './render/juiceRules';
import { isBoss } from './sim/foes';
import { CLEAR_POSTER } from './eidolonFilmRules';
import { BLOWS, blowOf, hasHands, quakeAt, type BlowSpec, type LaneOnPage } from './eidolonBlowRules';
import { hideDuchessCard } from './duchessFightView';
import { hideQuip } from './quipView';
import { BlowScene, loadBlowArt, Rehearsal, REHEARSE_MS, warmBlow, type Mended, type Thrown, type TileEdge } from './render/blowView';

export interface EidolonCallOpts {
  meta: () => Meta;
  save: () => void;
  fx?: Fx;
  /** The middle of a fighter on the page (client px), for the light and bursts; null when it cannot be told. */
  anchor: (id: number) => { x: number; y: number } | null;
  /** A tile's ground on the page (client px). */
  tile: (u: number, v: number) => { x: number; y: number } | null;
  /** EIDOLON-EPIC: a fighter thrown up into the air by the blow (Gorm's pillars launch the foes on them), px over its ground; 0 sets it down. */
  toss?: (id: number, px: number) => void;
  /** EIDOLON-EPIC: a point of the ground on the page (client px), fractional tiles and off the board too, at the nearest tile's height. */
  ground?: (u: number, v: number) => { x: number; y: number } | null;
  /** After the strike: a hero's reaction line (the page shows it as a quip from a hero standing). */
  /** A call has begun, by its Eidolon. */
  begun?: (id: string) => void;
  cheer?: (b: Battle, text: string) => void;
  /** The board's picture (the page's canvas): the cinematic's camera frames it (a scale about a point), and puts it back after. */
  stage?: () => HTMLElement | null;
  /** ULT-CAMERA: the room of the page the player really sees (client px), where the call's strike is framed. */
  safe?: () => { x0: number; y0: number; x1: number; y1: number };
  /** ULT-EPIC 2: whether Auto is on (the ultimates fire by themselves): a call is then the short one, after an Eidolon's first. */
  auto?: () => boolean;
  /** HORN-QUIET: the fight's horn has come or gone (the page lays what stands over it again). */
  hornLaid?: () => void;
  /** EIDOLON-RESTAGE: the board's stage and its world, for the blow a film comes back to, drawn there; and a fighter posed by the blow (looks only; null puts it back). */
  pixi?: () => { stage: Container; world: Container };
  pose?: (id: number, t: Thrown | null) => void;
  /** A copy of a fighter's body as it stands now, in the board's world. */
  copy?: (id: number) => GroundSprite | null;
}

const URL_OF = (name: string) => `eidolons/${name}.webp`;
export const figureUrl = (id: string) => URL_OF(`${id}-figure`);
export const cardUrl = (id: string) => URL_OF(`${id}-card`);

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', text?: string): HTMLElementTagNameMap[K] => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
};
/** How long after its film has left the screen its player is shut (ms). */
const FILM_SHUT_MS = 450;
/** A film's picture as it stands, at half its size. */
const pictureOf = (v: HTMLVideoElement): HTMLCanvasElement => {
  const c = el('canvas');
  c.width = Math.round(v.videoWidth / 2);
  c.height = Math.round(v.videoHeight / 2);
  c.getContext('2d')!.drawImage(v, 0, 0, c.width, c.height);
  return c;
};
/** A film's last picture, from a player of its own that is never seen (null: this browser gives none without playing it). */
const lastPicture = (url: string): Promise<HTMLCanvasElement | null> =>
  new Promise((ok) => {
    const v = el('video');
    v.poster = CLEAR_POSTER;
    v.muted = true;
    v.playsInline = true;
    v.preload = 'auto';
    const done = (c: HTMLCanvasElement | null) => {
      clearTimeout(late);
      v.removeAttribute('src');
      v.load();
      ok(c);
    };
    const late = setTimeout(() => done(null), 6000);
    v.addEventListener('loadeddata', () => (v.currentTime = Math.max(0, v.duration - 0.02)), { once: true });
    v.addEventListener('seeked', () => done(v.videoWidth ? pictureOf(v) : null), { once: true });
    v.addEventListener('error', () => done(null), { once: true });
    v.src = url;
  });
const img = (src: string, cls: string): HTMLImageElement => {
  const i = el('img', cls);
  i.alt = '';
  i.decoding = 'async';
  i.draggable = false;
  i.src = src;
  return i;
};
/** EIDOLON-CALL-2: the pack strips (six frames of 32 px, already in the game and credited) the pass, the trail and the attack are drawn with. */
const SPRITES: Readonly<Record<Sprite, string>> = {
  flame: flameFire, embers: sparkleFire, firePuff: puffFire, fireBurst: fireExplosion, icePuff: puffIce, iceGlint: statusIce, pillar: pillarLight,
  sparkLight: sparkleLight, nova: lightNova, bolt: lightningStrike, ring: lightningBurst, sand: puffSand, earth: earthBurst, dust: dustWhite,
  smoke: smokeDark, darkCircle: darkCircle,
};
/** EIDOLON-SMOOTH 2: the debris' colour filter by element (the stylesheet's `.el-dark .ecChip` and `.el-lightning .ecChip`), worked into
 *  the strip's pixels once. */
const CHIP_TINT: Readonly<Partial<Record<string, string>>> = { dark: 'hue-rotate(235deg) saturate(1.4)', lightning: 'sepia(1) saturate(3.2) hue-rotate(-18deg) brightness(1.1)' };

/** EIDOLON-FX: an effect strip of the strike (`eidolonFx.ts`), loaded by URL (the service worker keeps them), at a point (client px): it
 *  plays its frames once (or on, `loop`) after `delay` ms, so a whole strike is laid out at the blow and rolls on by itself, frozen with
 *  the rest in the hit-stop. A negative delay starts it part-way, so the frozen frame is already the bright one. */
const FX_URL = fxUrl;
function fxEl(st: FxStrip, x: number, y: number, o: { delay?: number; mul?: number; cls?: string; filter?: string } = {}): HTMLElement {
  const d = el('i', `ecFx${st.foot ? ' foot' : ''}${o.cls ? ` ${o.cls}` : ''}`);
  const size = Math.round(FX_CELL * st.scale * (o.mul ?? 1));
  d.style.width = d.style.height = `${size}px`;
  d.style.left = `${Math.round(x)}px`;
  d.style.top = `${Math.round(y)}px`;
  d.style.backgroundImage = `url(${FX_URL(st.sheet)})`;
  d.style.backgroundSize = `${st.n * 100}% 100%`;
  d.style.setProperty('--hold', `${st.n > 1 ? (st.hold / (st.n - 1)) * 100 : 0}%`);
  if (o.filter) d.style.filter = o.filter;
  const delay = Math.round(o.delay ?? 0);
  d.style.setProperty('--life', `${st.ms + 300}ms`);
  d.style.setProperty('--delay', `${Math.max(0, delay)}ms`);
  // (a strip with a delay stays unseen until its time, then plays: `ecFxIn` holds it hidden, so frame one never shows early)
  const wait = delay > 0 ? `, ecFxIn 1ms linear ${delay}ms both` : '';
  d.style.animation = st.loop
    ? `ecFxPlay ${st.ms}ms steps(${st.n}, jump-none) ${delay}ms infinite${wait}`
    : `ecFxPlay ${st.ms}ms steps(${st.n}, jump-none) ${delay}ms both${wait}, ecFxEnd 240ms ease-in ${delay + st.ms - 120}ms forwards`;
  return d;
}

/** The sprite Eidolons' sheets (the owner's addition: `eidolonPass.ts` `SPRITES`). */
const MON_SHEETS: Readonly<Record<EidolonSprite['sheet'], string>> = { askel: askelSprite, nivra: nivraSprite, aurelan: aurelanSprite, voltara: voltaraSprite, gorm: gormSprite, vaelkhar: vaelkharSprite };
/** Their breaths, beams and bolts (EIDOLON-FX: each its own strip, drawn from the mouth or hands across the foes). */
const MON_BREATHS: Readonly<Partial<Record<EidolonSprite['sheet'], string>>> = { askel: askelBreath, nivra: nivraBreath, aurelan: aurelanBreath, voltara: voltaraBreath, vaelkhar: vaelkharBreath };

/** The full call's strike to aftermath (ms): the aftershocks' delays in `eidolonFx.ts` are set to it, and the short call's are scaled. */
const STRIKE_FX_SPAN = 730;

const reducedNow = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A War Horn widget: the three paintings stacked, the glow, the sheen and the aura, and its words. */
export class HornView {
  readonly root: HTMLButtonElement;
  private words: HTMLElement;
  private motes: HTMLElement;
  private last = '';
  constructor(cls: string, label: string) {
    this.root = el('button', `ehHorn ${cls}`);
    this.root.type = 'button';
    this.root.setAttribute('aria-label', label);
    const art = el('span', 'ehArt');
    art.append(el('i', 'ehAura'), img(URL_OF('horn-empty'), 'ehEmpty'), img(URL_OF('horn-light'), 'ehLight'), el('i', 'ehFill'), img(URL_OF('horn-ready'), 'ehReady'), el('i', 'ehSheen'));
    this.motes = el('span', 'ehMotes');
    this.words = el('b', 'ehWords');
    this.root.append(art, this.motes, this.words);
  }
  /** Show a fill (and whether an Eidolon can answer it). Only writes when something changed. */
  set(fill: number, ready: boolean, spent = false): void {
    const look = hornLook(fill);
    const key = `${look.share.toFixed(3)}|${ready}|${spent}`;
    if (key === this.last) return;
    this.last = key;
    this.root.style.setProperty('--fill', look.share.toFixed(3));
    this.root.style.setProperty('--glow', look.glow.toFixed(2));
    this.root.dataset.state = spent ? 'spent' : look.full ? (ready ? 'ready' : 'none') : 'filling';
    this.words.textContent = spent ? 'Blown' : hornWords(fill);
  }
  /** Motes of light stream in and swell where they land (a boss wave's gain is a rush, a foe's a single mote). */
  gain(amount: number): void {
    if (amount <= 0 || reducedNow()) return;
    const n = motesFor(amount, saverOn());
    for (let i = 0; i < n; i++) {
      const m = el('i');
      const a = (i / n) * Math.PI * 2 + i * 0.7;
      const r = 26 + ((i * 37) % 22);
      m.style.setProperty('--dx', `${Math.round(Math.cos(a) * r)}px`);
      m.style.setProperty('--dy', `${Math.round(Math.sin(a) * r - 10)}px`);
      m.style.animationDelay = `${i * (amount >= 100 ? 45 : 90)}ms`;
      m.addEventListener('animationend', () => m.remove());
      this.motes.append(m);
    }
  }
}

interface Playing {
  /** ULT-CAMERA: the strike's frame on the board's picture, once the camera has left for the foes' side. */
  strikeFrame?: { zoom: number; tx: number; ty: number };
  e: Eidolon;
  m: MomentTimes;
  first: boolean;
  t: number;
  beats: number[];
  beatsDone: number;
  /** The foes the strike struck (their ids), read from its events. */
  struck: number[];
  /** DUCHESS-EIDOLON: the heroes it has given back to, and whether it raised them. */
  mended: Map<number, boolean>;
  /** What it took from each (EIDOLON-RESTAGE: the blow after a film shows its own numbers). */
  took: Map<number, number>;
  /** Waiting for the strike's tick (the page steps one), and whether it has come. */
  releasing: boolean;
  /** FREEZE-FIX: how long it has waited for that tick (real ms, `STRIKE_WAIT_MS` at most). */
  waited: number;
  struckDone: boolean;
  stopLeft: number;
  shot: Shot | '';
  /** A snap zoom on a blow: how long it has left, and where. */
  snapLeft: number;
  calls: number;
  /** EIDOLON-CALL-2: its pass across the screen and its attack's source. */
  spec: PassSpec;
  src: AttackSource;
  /** The ground line the pass runs along (a share of the screen's height: the foes' rows). */
  ground: number;
  /** The trail it leaves, each mark's time and its elements (laid down as it passes). */
  marks: { mark: Mark; at: number; els: HTMLElement[]; sp: { set: (on: boolean, lit: boolean, now: number) => void }; on: boolean }[];
  /** The point at the edge or in the sky it left by (client px). */
  exit: { x: number; y: number };
  fig: HTMLElement;
  shadow: HTMLElement;
  /** The wake's motes owed (fractions carried frame to frame). */
  wakeOwed: number;
  /** The source has flared and the runs are laid out. */
  built: boolean;
  /** The runs to come: from, to (client px), when they start, how long they take; and those drawn. */
  runs: { from: { x: number; y: number }; to: { x: number; y: number }; at: number; ms: number; el?: HTMLElement }[];
  /** The sprite that performs the attack on the board (none for an Eidolon no pack has), its element, and where it comes from and stands
   *  (client px, set as it comes on); when the build-up begins. */
  mon: EidolonSprite | null;
  monEl: HTMLElement | null;
  /** Its breath's flame (Askel's), drawn from its mouth across the foes. */
  breathEl: HTMLElement | null;
  /** Where its attack aims (the foes' middle, client px). */
  monAim: { x: number; y: number } | null;
  monFrom: { x: number; y: number } | null;
  monStand: { x: number; y: number } | null;
  buildT: number;
  /** EIDOLON-BLENDER: its staged ground show (the sigil, the pillar, the strike across the tiles), for an Eidolon that has one. */
  stage: StageRun | null;
  /** EIDOLON-EPIC: the new call's show (the creature performing its attack), begun once the painting has gone; its pace. */
  epic: EpicRun | null;
  epicPace: number;
  /** ASKEL-SHADOW-CALL: the attack's film, for a call told as a shadow play; which of its sounds have gone, and whether it was skipped. */
  film: HTMLVideoElement | null;
  /** This call is told by a film: on the board there is only its blow. */
  asFilm: boolean;
  /** Its blow on the board has begun. */
  blown: boolean;
  /** What the blow needs has been made ready under its film. */
  rehearsed: boolean;
  filmCues: number;
  filmOff: boolean;
  /** The fight's music is let go for its held quiet (`hush`). */
  hushed: boolean;
}

/** EIDOLON-BLENDER: one call's staged show. Its clock is the call's while it plays (so it freezes on the blow and follows a skip) and
 *  runs on by itself afterwards, while the sigil and the scorched ground cool under the fight. */
interface StageRun {
  look: StagedLook;
  m: MomentTimes;
  t: number;
  /** The sigil's tile and its place on the page; the board's scale (screen px to one of its own). */
  spot: StageTile | null;
  k: number;
  sigil: GroundSheet | null;
  glow: HTMLElement | null;
  pillar: boolean;
  /** The scorched tiles: each patch and when it was burnt (on the show's clock). */
  scorch: { sp: GroundSprite; at: number }[];
  /** The tiles the fire crosses (laid at the build-up, scorched at the blow). */
  plan: WaveTile[];
  /** The ground broken open (under the pillar, under the blow): each sheet and when it broke. */
  cracks: { sheet: GroundSheet; at: number }[];
  /** When the blow landed and where (the foes' middle on the page); whether the embers are falling yet. */
  blowAt: number | null;
  mid: { x: number; y: number } | null;
  embers: boolean;
  /** The aftershock has gone off. */
  shook: boolean;
}

export class EidolonCall {
  /** The horn in the fight (the page places it: the board's bottom-right corner, HORN-CORNER). */
  readonly horn = new HornView('ehFight', 'The War Horn');
  private layer: HTMLElement;
  private sheet: OrnateMenu | null = null;
  private b: Battle | null = null;
  private p: Playing | null = null;
  private reduced = reducedNow();
  /** A sheet is up in a fight (the confirm): the page holds the fight. */
  sheetOpen = false;

  constructor(private opts: EidolonCallOpts) {
    this.layer = el('div', 'ecLayer');
    this.layer.hidden = true;
    this.layer.addEventListener('click', (e) => {
      e.stopPropagation();
      const p = this.p;
      // (a film may be skipped the first time too)
      if (p && canSkip(p.t, p.first && !p.asFilm)) this.skip();
    });
    document.body.append(this.layer);
    this.horn.root.addEventListener('click', () => this.tapFight());
    // (HORN-GIFT, HORN-QUIET: hidden from the start, until a fight can blow it)
    this.horn.root.hidden = true;
    this.refresh(null);
    if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', (e) => (this.reduced = e.matches));
  }

  /* ------------------------------------------------------------------ the fight */

  /** A fight begins: it may call the chosen Eidolon when the horn is full (`mid`: the wave's boss is a mid-boss; `trial`: a trial against
   *  a great being, given as the Eidolon whose trial it is where the page knows it). EIDOLON-HORN: armed with every bound Eidolon, so the
   *  horn's fan may call any of them. */
  arm(b: Battle, mid = false, trial: boolean | string = false, walking = false): void {
    this.b = b;
    const m = this.opts.meta();
    const id = chosenOf(m);
    this.trialOf = typeof trial === 'string' ? trial : undefined;
    this.walking = walking;
    if (hornReady(m) && id) armEidolon(b, id, { mid, trial: !!trial, gift: heartGift(m), may: boundOf(m) });
    this.refresh(b);
    // (the figure, the sheets and the ground's pictures made ready before they are needed, so the cinematic never waits on them)
    this.warm(id);
    this.warmNodes();
  }
  /** EIDOLON-HORN: the Eidolon whose own trial this fight is (it cannot answer there). */
  private trialOf: string | undefined;
  /** Duchess is on the field herself in this fight. */
  private walking = false;

  /** ASKEL-SHADOW-CALL: which call is played (today's, unless the owner's comparison asks for the other), and the films already fetched, each
   *  held whole as a blob, so a call never waits on one and Safari will play it offline (`eidolonFilm.ts`). */
  style: CallStyle = CALL_STYLE;
  private readonly films = new Map<string, string>();
  private readonly filmsAsked = new Set<string>();
  /** Fetch an Eidolon's film ahead of its call; resolves true once it is in hand. */
  /** EIDOLON-RESTAGE: each film's last picture, taken from it as it is fetched: the board opens it on the cut, and copying it out of the playing film then
   *  cost a frame. Not there: it is copied then, as before. */
  private lasts = new Map<string, HTMLCanvasElement>();
  private rehearsal: Rehearsal | null = null;
  /** (`trial`: another film tried in its place by the filming tool, `tools/eidolon-restage/film.mjs`) */
  async warmShadow(id: string, trial?: (typeof SHADOW_FILMS)[string]): Promise<boolean> {
    if (trial) (SHADOW_FILMS as Record<string, typeof trial>)[id] = trial;
    if (!(id in SHADOW_FILMS)) return false;
    const cuts = [filmOf(id, true), filmOf(id, false)];
    // (its music beside it, never waited for)
    for (const f of cuts) if (!trial) warmScore(f.file);
    await Promise.all(cuts.map(async (f) => {
      if (this.films.has(f.file) || this.filmsAsked.has(f.file)) return;
      this.filmsAsked.add(f.file);
      try {
        const r = await fetch(shadowUrl(f));
        if (!r.ok) throw new Error(String(r.status));
        const url = URL.createObjectURL(await r.blob());
        this.films.set(f.file, url);
        void lastPicture(url).then((c) => c && this.lasts.set(f.file, c));
      } catch {
        // (asked for again at the next fight; this one's call is today's)
        this.filmsAsked.delete(f.file);
      }
    }));
    return cuts.every((f) => this.films.has(f.file));
  }

  /** EIDOLON-SMOOTH: the chosen Eidolon's pictures made ready ahead of its call, whether or not the horn is full yet (it may fill in the
   *  fight): each fetched and decoded now and held, so none is decoded on the frame it first shows, and the ground's sheets loaded for
   *  the board (which hands them to the graphics card before the fight: `texReady.ts`). Once for each Eidolon chosen. */
  private readonly warmed = new Set<string>();
  private readonly held: HTMLImageElement[] = [];
  /** EIDOLON-HORN: each warmed Eidolon's pictures, decoded (a pick waits on these behind the horn's flourish). */
  private readonly decoded = new Map<string, Promise<unknown>>();
  private warm(id: string | null | undefined, full = true): void {
    if (!id) return;
    if (this.style === 'film') void this.warmShadow(id);
    if (warmDueOf(id, this.warmed)) {
      this.warmed.add(id);
      const mon = MONS[id];
      const urls = [figureUrl(id), cardUrl(id), ...pageSheets(id), ...Object.values(SPRITES)];
      if (mon) urls.push(MON_SHEETS[mon.sheet], MON_BREATHS[mon.sheet] ?? askelBreath);
      // (held, so their decoded pictures stay. EIDOLON-SMOOTH 2: held where the call's canvases draw from (`callCanvas.ts`). EIDOLON-HORN:
      //  kept for each Eidolon warmed, as any bound one may answer; the decoding is off the page's thread)
      const held = urls.map(holdImage);
      this.held.push(...held);
      this.decoded.set(id, Promise.allSettled(held.map((i) => (typeof i.decode === 'function' ? i.decode() : Promise.resolve()))));
    }
    // (EIDOLON-HORN: what costs the page's own thread (the glows under its strips, the ground's sheets, the stand-in's scaled painting)
    //  is done for the chosen Eidolon as before, and for another only once it is picked from the fan, behind the horn's flourish: done for
    //  all five others as the fan opened, it held one frame for seconds on a slow phone)
    if (!full || this.baked.has(id)) return;
    const done: Promise<unknown>[] = [this.decoded.get(id) ?? Promise.resolve()];
    this.baked.add(id);
    const after = (img: HTMLImageElement, f: () => unknown) => {
      if (typeof img.decode === 'function') done.push(img.decode().then(f, () => undefined));
      else img.addEventListener('load', () => f(), { once: true });
    };
    const e = eidolonById(id);
    if (e) for (const g of glowBakes(id, LOOKS[e.element].glow, e.element === 'dark')) {
      after(holdImage(g.src), () => (g.glow ? bakeGlow(g.src, g.cols, g.rows, g.glow, g.scale) : bakeBright(g.src)));
    }
    for (const sh of groundSheets(id)) done.push(loadGroundSheet(sh));
    // (EIDOLON-RESTAGE: the shaders of the blow its film comes back to)
    if (this.style === 'film' && id in SHADOW_FILMS && this.opts.pixi) {
      warmBlow(id, this.opts.pixi().stage);
      done.push(loadBlowArt(id));
    }
    // (EIDOLON-EPIC: the stand-in creature's painting brought down to its size once, as soon as it is decoded)
    if (isEpic(id)) {
      // (and each of its effect sheets drawn once, small, so its first real draw mid-call does not pay to bring the picture up)
      const prime = document.createElement('canvas');
      prime.width = prime.height = 2;
      const pg = prime.getContext('2d');
      for (const u of pageSheets(id).filter((x) => x.includes('/epic-') || x.includes('/motion-'))) {
        const im = holdImage(u);
        after(im, () => pg?.drawImage(im, 0, 0, 2, 2));
      }
      after(holdImage(figureUrl(id)), () => warmFigure(figureUrl(id)));
    }
    this.ready.set(id, Promise.allSettled(done));
  }
  /** EIDOLON-HORN: the Eidolons whose page work is done or under way, and each one's promise of being ready to call. */
  private readonly baked = new Set<string>();
  private readonly ready = new Map<string, Promise<unknown>>();

  /** Each frame: the page's battle (a new wave's deploy shows the horn as the save holds it, not the last fight's blown one). */
  see(b: Battle): void {
    if (this.b === b) return;
    // (a call that has struck plays out over the next board as it always did, and this is asked again once it is over. One that has
    // not struck never can now, the board being another fight's: it is dropped (FREEZE-FIX: it used to stand waiting for a strike the
    // new fight would never make, and the new fight's result waited on it for good))
    if (this.p?.struckDone) return;
    if (this.p) {
      this.dropStage();
      this.end();
    }
    // (EIDOLON-RESTAGE: its last flames are the board's before)
    this.dropBlow();
    this.b = b;
    this.closeSheet();
    // (FIX-RUNS: and the horn's ring, left open over the next board's deploy)
    this.pickWait = false;
    if (this.fan.open) this.fan.close();
    document.body.classList.remove('eidSoon');
    // (EIDOLON-SMOOTH: a new board, its heroes still being placed: the chosen Eidolon's pictures are made ready now; EIDOLON-HORN: and
    //  every other bound one's portrait, cheaply)
    this.warm(chosenOf(this.opts.meta()));
    this.warmNodes();
    // (a fight already going: armed now. FIX-RUNS: never a duel, which begins without a deploy and is the champion's alone)
    if (b.phase === 'fight' && !b.eidolon && !b.duel) {
      const id = chosenOf(this.opts.meta());
      if (id && hornReady(this.opts.meta())) armEidolon(b, id, { gift: heartGift(this.opts.meta()), may: boundOf(this.opts.meta()) });
    }
    this.refresh(b);
  }

  /** The horn's look in the fight. */
  refresh(b: Battle | null = this.b): void {
    const m = this.opts.meta();
    const spent = !!b && hornBlown(b);
    this.horn.set(hornOf(m), hornReady(m), spent);
    // (HORN-QUIET: shown only while it can be blown: it rises in with its chime, and once blown it fades and goes)
    const show = hornShown({ held: hornHeld(m), ready: hornReady(m), armed: !!b?.eidolon, spent });
    this.showHorn(show, spent);
  }

  /** HORN-QUIET: the fight's horn appearing (a short rise and its chime; a plain fade with reduced motion) or going (a fade once blown;
   *  at once otherwise). The page lays Advance and the Auto switch over it as it shows, and back as it goes (`placeTopHud`). */
  private hornTimer = 0;
  private showHorn(show: boolean, spent: boolean): void {
    const r = this.horn.root;
    const up = !r.hidden && !r.classList.contains('ehGone');
    if (show === up) return;
    clearTimeout(this.hornTimer);
    if (show) {
      r.classList.remove('ehGone');
      r.hidden = false;
      r.classList.remove('ehRise');
      void r.offsetWidth;
      r.classList.add('ehRise');
      play('holyChime');
      requestAnimationFrame(() => this.opts.hornLaid?.());
      this.hornTimer = window.setTimeout(() => r.classList.remove('ehRise'), HORN_RISE_MS);
      return;
    }
    r.classList.remove('ehRise');
    if (!spent) {
      r.hidden = true;
      this.opts.hornLaid?.();
      return;
    }
    // (blown: it fades where it stood, so the call that starts from it starts from its place)
    r.classList.add('ehGone');
    this.hornTimer = window.setTimeout(() => {
      r.hidden = true;
      r.classList.remove('ehGone');
      this.opts.hornLaid?.();
    }, HORN_GONE_MS);
  }

  /** The fight's horn tapped. */
  private tapFight(): void {
    const b = this.b;
    const m = this.opts.meta();
    if (!b || b.phase !== 'fight' || this.p) return;
    if (!hornReady(m) || !b.eidolon) {
      const words = !boundOf(m).length ? NO_EIDOLON : hornOf(m) < 1000 ? `The War Horn is ${hornWords(hornOf(m))}: boss waves and fallen foes fill it` : 'The horn was filled after this fight began: blow it in the next';
      this.note(words);
      return;
    }
    if (!canCallEidolon(b)) return;
    // (EIDOLON-HORN: the fan of the bound Eidolons opens; a second tap on the horn puts it away)
    if (this.fan.open) return this.fan.cancel();
    this.openFan(b);
  }

  /* ------------------------------------------------------------------ EIDOLON-HORN: the fan */

  /** The horn's fan (`hornFan.ts`): which bound Eidolon answers. */
  private readonly fan = new HornFan({
    hornUrl: URL_OF('horn-ready'),
    portrait: (id) => holdImage(nodeSheet(id)),
    corner: () => this.horn.root,
    reduced: () => this.reduced || reducedNow(),
    picked: (id) => this.pickFromFan(id),
    cancelled: () => {
      document.body.classList.remove('eidSoon');
      this.refresh();
    },
  });
  /** A pick waiting on its pictures behind the horn's flourish. */
  private pickWait = false;

  /** Every bound Eidolon's portrait fetched as a board is first seen (small); the rest of its sheets wait for the fan. */
  private warmNodes(): void {
    for (const id of boundOf(this.opts.meta())) holdImage(nodeSheet(id));
  }

  /** Open the fan: the fight held (the page's clock, through `holds`), each node's Eidolon warmed in full from now. */
  private openFan(b: Battle): void {
    const m = this.opts.meta();
    const nodes = fanNodes(boundOf(m), b.eidolon?.id, this.trialOf, this.walking);
    this.fan.show(nodes);
    // (EIDOLON-RESTAGE: the HUD is made ready to slide while the fan is up)
    document.body.classList.toggle('eidSoon', this.style === 'film');
    // (each node's sheets fetched and decoded once the burst has played, so the burst is not kept waiting on them)
    setTimeout(() => {
      if (this.fan.open) for (const n of nodes) if (!n.why) this.warm(n.id, false);
    }, WARM_AFTER_MS);
  }

  /** A node picked (its flare played): once its pictures are decoded, or after a short wait behind the horn's flourish, the fan closes and
   *  that Eidolon is called (the first blow's confirm first, as before). */
  private pickFromFan(id: string): void {
    const b = this.b;
    const e = eidolonById(id);
    if (!b || !e || b.phase !== 'fight' || !canCallEidolon(b)) return this.fan.close();
    const go = () => {
      this.pickWait = false;
      this.fan.waiting(false);
      this.fan.close();
      if (this.b !== b || b.phase !== 'fight' || !canCallEidolon(b)) return;
      if (!this.opts.meta().eidolons?.confirmed) return this.confirm(e);
      this.blow(e);
    };
    // (its page work begins now if it was not the chosen one: the fight is held, the screen dimmed, the horn's flourish up)
    this.warm(id);
    const ready = this.ready.get(id);
    if (!ready) return go();
    let done = false;
    const once = () => {
      if (done) return;
      done = true;
      go();
    };
    this.pickWait = true;
    // (decoded already: the next turn of the loop; else the horn's flourish shows until they are, or until the wait runs out)
    const slow = setTimeout(() => this.fan.waiting(true), 60);
    void ready.then(() => {
      clearTimeout(slow);
      once();
    });
    setTimeout(once, READY_WAIT_MS);
  }

  /** THE FALL: the horn blown for a player who has not touched it: this Eidolon called as if picked. */
  blowFor(id: string): void {
    if (this.pickWait || this.playing) return;
    play('horn');
    this.pickFromFan(id);
  }

  /** The Eidolon the fan lights first: the one chosen at the camp, while it can answer. */
  defaultPick(): string | null {
    const b = this.b;
    return b?.eidolon ? defaultPick(fanNodes(boundOf(this.opts.meta()), b.eidolon.id, this.trialOf, this.walking)) : null;
  }

  /** A short note by the horn (it fades). */
  private note(words: string): void {
    this.horn.root.parentElement?.querySelector('.ehNote')?.remove();
    const n = el('div', 'ehNote', words);
    const r = this.horn.root.getBoundingClientRect();
    n.style.left = `${Math.max(8, Math.min(innerWidth - 248, r.left - 4))}px`;
    // (HORN-CORNER: under a horn in a top row, over one in the bottom corner, so it never lies over the hero rows or off the screen)
    if (r.top + r.height / 2 > innerHeight / 2) n.style.bottom = `${innerHeight - r.top + 6}px`;
    else n.style.top = `${r.bottom + 6}px`;
    document.body.append(n);
    n.addEventListener('animationend', () => n.remove());
  }

  /** The first blow: a confirm, the fight held while it is up. */
  private confirm(e: Eidolon): void {
    this.sheetOpen = true;
    // (FIX-UI: a standard drawer: Not now, a tap outside, Back and Escape all leave the horn full)
    const menu = ornateMenu({ id: 'hornAsk', kind: 'drawer', asked: true, eyebrow: 'Once a fight', title: 'Blow the War Horn?', onClose: () => ((this.sheet = null), (this.sheetOpen = false)) });
    this.sheet = menu;
    menu.root.addEventListener('click', (ev) => ev.target === menu.root && menu.close());
    menu.body.append(this.cardOf(e, true));
    menuNote(menu.body, 'It empties, and the Eidolon strikes the whole field. Auto never blows it.');
    menuFoot(menu, {
      back: { word: 'Not now' },
      primary: {
        label: 'Blow the horn',
        onClick: () => {
          const m = this.opts.meta();
          (m.eidolons ??= { horn: 0 }).confirmed = true;
          menu.close();
          this.blow(e);
        },
      },
    });
  }

  closeSheet(): void {
    this.sheet?.close();
  }

  /** An Eidolon's card: its painting, name, title, element and rider. */
  private cardOf(e: Eidolon, chosen: boolean): HTMLElement {
    const c = el('div', `ehCard el-${e.element}${chosen ? ' on' : ''}`);
    const words = el('div', 'ehCardWords');
    words.append(el('b', '', e.name), el('small', '', e.title), el('em', '', `${e.attack} · ${e.element}`), el('span', '', e.rider));
    c.append(img(cardUrl(e.id), 'ehCardArt'), words);
    return c;
  }

  /** Blow it: the sim takes the order and the cinematic begins, the fight held. The save's horn empties as the strike lands (`strikeLanded`): quitting
   *  before it gives nothing but the wave again, and after it cannot keep a full horn and a struck boss. */
  private blow(e: Eidolon): void {
    const b = this.b;
    const m = this.opts.meta();
    // (EIDOLON-EPIC: a shaped strike aimed from what the player sees: Askel's cone from the side of the screen he will stand on)
    this.aim = this.aimFor(e);
    if (!b || !orderEidolon(b, e.id, this.aim)) return;
    // (FIX-RUNS: the horn itself is spent as the strike lands, `noteEvents`; what is saved now is the first blow's confirm)
    const first = !seenCall(m, e.id);
    this.opts.save();
    this.refresh(b);
    this.start(e, first);
  }

  /** Whether the page should hold the fight: a confirm is open, or the cinematic plays (except the one tick of the strike). */
  get holds(): boolean {
    // (EIDOLON-HORN: the horn's fan open, or a pick waiting on its pictures, holds it too: the page's clock only)
    return this.sheetOpen || this.fan.open || this.pickWait || (!!this.p && !this.p.releasing);
  }
  /** The cinematic is playing (the page waits for it before a fight's result). */
  get playing(): boolean {
    return !!this.p;
  }
  /** ULT-SHOW: the full cinematic is playing (the fight runs at x1 under it, whatever the speed; the short call keeps the speed). */
  get long(): boolean {
    return this.playing && this.longCall;
  }
  private longCall = false;
  /** The strike's tick is due: the page steps the fight once. */
  get wantsTick(): boolean {
    return !!this.p?.releasing;
  }

  /** A tick's events: the strike has come (its struck foes noted, the fight held again); true when the fight is to be held. */
  noteEvents(b: Battle, events: readonly BattleEvent[]): boolean {
    // (FIX-RUNS: the strike has landed, whatever has become of its show: the horn is spent, and saved so at once)
    if (strikeLanded(this.opts.meta(), events)) this.opts.save();
    const p = this.p;
    if (!p) return false;
    // (EIDOLON-EPIC: a later hit of the strike has come: the fight is held again)
    if (p.struckDone && events.some((e) => e.kind === 'eidolon' && e.phase === 'hit')) {
      p.releasing = false;
      this.tookOf(p, events);
      this.blowOn?.struck(p.took, (id) => !b.units.some((u) => u.id === id && u.alive));
    }
    if (events.some((e) => e.kind === 'eidolon' && e.phase === 'call')) {
      p.struck = events.flatMap((e) => (e.kind === 'hit' && e.eidolon ? [e.to] : []));
      // (DUCHESS-EIDOLON: her first beat gives back to the heroes and strikes nobody: her blow is told on those the next will strike)
      if (!p.struck.length) p.struck = (b.eidolon?.next?.[0]?.foes ?? []).map((f) => f.id);
      for (const e of events) {
        if (e.kind === 'revive') p.mended.set(e.to, true);
        else if (e.kind === 'heal' && !p.mended.has(e.to)) p.mended.set(e.to, false);
      }
      this.tookOf(p, events);
      p.releasing = false;
      p.struckDone = true;
      this.refresh(b);
    }
    return this.holds;
  }

  /** What a hit of the strike took from each, added up (EIDOLON-RESTAGE). */
  private tookOf(p: Playing, events: readonly BattleEvent[]): void {
    for (const e of events) if (e.kind === 'hit' && e.eidolon) p.took.set(e.to, (p.took.get(e.to) ?? 0) + e.dmg);
  }

  /** FREEZE-FIX: the fight is over, and no show outlives it. A call that has not struck never will: it goes. One whose strike ended the
   *  fight keeps its last second (`OVER_MS`), its blows all landed. Asked every frame while the fight stays over. */
  fightOver(): void {
    const p = this.p;
    if (!p) return;
    if (!p.struckDone) {
      this.dropStage();
      this.dropEpic();
      return this.end();
    }
    p.stopLeft = 0;
    // (EIDOLON-RESTAGE: the blow after a film is short, and seen whole: the page's result waits for it, `blowWait`)
    if (p.asFilm) {
      if (!this.blowEnded) this.blowLeft = Math.max(0, p.m.RESUME - p.t);
      this.blowEnded = true;
      return;
    }
    // (EIDOLON-RESTAGE: the creature goes with the call: none is left standing over the result)
    p.epic?.leave(this.pieceClock);
    if (p.t < p.m.RESUME - CALL_OVER_MS) p.t = p.m.RESUME - CALL_OVER_MS;
  }

  /** The fight is over or left: the cinematic and the sheet go. */
  clear(): void {
    this.fan.close();
    this.pickWait = false;
    this.dropStage();
    this.dropEpic();
    this.dropBlow();
    if (this.p) this.end();
    this.closeSheet();
    this.b = null;
  }

  /* ------------------------------------------------------------------ EIDOLON-RESTAGE: the blow a film comes back to */

  /** The blow on the board after a film (`render/blowView.ts`), or its last flames burning on under the fight; when it began on the call's clock, its
   *  pace, its own clock (the flames'), and whether the strike ended the fight. */
  private blowOn: BlowScene | null = null;
  private blowAt = 0;
  private blowPace = 1;
  private blowClock = 0;
  private blowAfter = 0;
  private blowEnded = false;
  private blowLeft = 0;
  private blowId = 'askel';
  private blowSpec: BlowSpec = BLOWS.askel;
  /** The ground its fire scorched, under every fighter: laid a few tiles a frame, cooling well into the fight. */
  private burnt: { sp: GroundSprite; at: number; phase: number }[] = [];
  private toBurn: { u: number; v: number; late: number }[] = [];

  /** The HUD away or back (the body's classes: `eidolons.css`). */
  private hud(away: boolean): void {
    const c = document.body.classList;
    if (away === c.contains('eidAway')) return;
    c.toggle('eidAway', away);
    if (away) {
      c.add('eidScene');
      clearTimeout(this.hudTimer);
    } else {
      c.remove('eidSoon');
      this.hudTimer = window.setTimeout(() => c.remove('eidScene'), 500);
    }
  }
  private hudTimer = 0;

  /** A film has the screen, or its blow: the fight's own camera stands still under it. */
  get staged(): boolean {
    return !!this.p?.asFilm;
  }
  /** SWING-READY: a film covers the board, its blow not being made ready yet: work done now is seen by nobody. */
  get covered(): boolean {
    const p = this.p;
    return !!p?.film && !p.rehearsed && p.film.style.visibility === 'visible';
  }
  /** How long the page's result waits for a film's blow that ended the fight to be seen (ms; 0: not at all). */
  get blowWait(): number {
    return this.blowEnded ? this.blowLeft : 0;
  }
  /** The strike has landed on the film's last picture (`v`; null when it was skipped or never shown): the board comes back on it. */
  private startBlow(p: Playing, v: HTMLVideoElement | null): void {
    const b = this.b;
    const pixi = this.opts.pixi?.();
    p.blown = true;
    this.rehearsal?.drop();
    this.rehearsal = null;
    this.dropBlow();
    if (!b || !pixi) return;
    const byId = new Map(b.units.map((u) => [u.id, u]));
    const foes = p.struck.flatMap((id) => {
      const u = byId.get(id);
      const at = u && this.pageOf(u.u, u.v);
      return u && at ? [{ id, at, dmg: p.took.get(id) ?? 0, felled: !u.alive, boss: isBoss(u.def), hands: hasHands(u.def) }] : [];
    });
    // (the one raised first: its light is the first home)
    const mended: Mended[] = BLOWS[p.e.id].element !== 'heath' && BLOWS[p.e.id].element !== 'dawn' ? [] : [...p.mended].sort((x, y) => Number(y[1]) - Number(x[1]) || x[0] - y[0]).slice(0, 6).flatMap(([id, risen]) => {
      const u = byId.get(id);
      const at = u && u.side === 'hero' && u.alive && this.pageOf(u.u, u.v);
      return u && at ? [{ id, at, risen }] : [];
    });
    const last = v && v.readyState >= 2 && v.videoWidth ? this.lasts.get(filmOf(p.e.id, p.m.BARS).file) ?? pictureOf(v) : null;
    this.blowId = p.e.id;
    this.blowAt = p.t;
    this.blowSpec = blowOf(p.e.id, p.m.BARS);
    this.blowPace = (p.m.RESUME - p.m.STRIKE) / this.blowSpec.beats.END;
    this.blowClock = this.blowAfter = 0;
    this.blowOn = new BlowScene({
      id: p.e.id, spec: this.blowSpec, stage: pixi.stage, world: pixi.world, foes, last, pace: this.blowPace, saver: saverOn(), k: this.boardK(), numbers: settings().numbers, edges: BLOWS[p.e.id].element === 'volt' || BLOWS[p.e.id].element === 'stone' ? this.edgesRound(foes.map((f) => byId.get(f.id)!)) : [],
      lane: this.laneOnPage(strikeShape(b, p.e.id, this.aim).lane?.u ?? 0), mended,
      pose: (id, t) => this.opts.pose?.(id, t), copy: (id) => this.opts.copy?.(id) ?? null,
    });
    const shape = strikeShape(b, p.e.id, this.aim);
    // (what its element leaves on the ground: the cone's, scorched; or the ring's, iced over from its middle out)
    const c = shape.centre ?? shape.mid;
    this.toBurn = BLOWS[p.e.id].ground === 'none' ? [] : BLOWS[p.e.id].ground === 'ice' ? ringTiles(b.board, Math.round(c.u), Math.round(c.v), SHAPE.RING).map((t) => ({ u: t.u, v: t.v, late: t.d * 45 }))
      : BLOWS[p.e.id].ground === 'broken' ? ringTiles(b.board, Math.round(shape.mid.u), Math.round(shape.mid.v), 2).map((t) => ({ u: t.u, v: t.v, late: (BLOWS[p.e.id].beats.HOLD + BLOWS[p.e.id].beats.HOLD_MS + quakeAt(t.d)) * this.blowPace }))
      : shape.apex ? coneGround(b, shape.apex, shape.dir ?? 0, SHAPE.CONE_HALF, foes.map((f) => byId.get(f.id)!)).map((t) => ({ ...t, late: 0 }))
        : foes.map((f) => byId.get(f.id)!).map((u) => ({ u: Math.round(u.u), v: Math.round(u.v), late: BLOWS[p.e.id].beats.SPENT * this.blowPace }));
  }
  /** DUCHESS-EIDOLON: her lane as it lies on the page: from the heroes' side to the foes'. */
  private laneOnPage(u: number): LaneOnPage {
    const b = this.b!, v = b.board.d - 1, w = b.board.w - 1, k = this.boardK();
    const start = this.pageOf(u, v) ?? { x: 0, y: 0 }, far = this.pageOf(u, 0);
    // (a tile's step told from the board's whole breadth, so that a hill at one end hardly tilts it)
    const l = this.pageOf(0, v), r = this.pageOf(w, v);
    return {
      start, along: far ? { x: (far.x - start.x) / v, y: (far.y - start.y) / v } : { x: (TW / 2) * k, y: (-TH / 2) * k },
      across: l && r ? { x: (r.x - l.x) / w, y: (r.y - l.y) / w } : { x: (TW / 2) * k, y: (TH / 2) * k },
    };
  }
  /** The front edges of the tiles round these fighters, the nearest first. */
  private edgesRound(of: readonly { u: number; v: number }[]): TileEdge[] {
    const b = this.b;
    if (!b || !of.length) return [];
    const mu = of.reduce((a, f) => a + f.u, 0) / of.length, mv = of.reduce((a, f) => a + f.v, 0) / of.length;
    const k = this.boardK(), out: TileEdge[] = [];
    for (let u = Math.floor(mu - 4); u <= mu + 4; u++)
      for (let v = Math.floor(mv - 4); v <= mv + 4; v++) {
        const at = tileAt(b.board, u, v) && this.pageOf(u, v);
        if (!at) continue;
        const d = Math.hypot(u - mu, v - mv);
        const foot = { x: at.x, y: at.y + (TH / 2) * k };
        out.push({ a: { x: at.x - (TW / 2) * k, y: at.y }, b: foot, d }, { a: foot, b: { x: at.x + (TW / 2) * k, y: at.y }, d });
      }
    return out.sort((x, y) => x.d - y.d).slice(0, saverOn() ? 24 : 56);
  }
  private stepBlow(dt: number, ms: number): void {
    const s = this.blowOn;
    if (!s) return;
    this.blowClock += Math.min(dt, 120);
    const beats = this.blowSpec.beats;
    const done = this.b?.phase === 'fight' ? 0 : Math.max(0, Math.min(1, (ms / this.blowPace - beats.END) / 350));
    s.frame(ms, this.blowClock, done);
    this.stepBurnt(ms);
    if (s.done) this.dropBlow(true);
  }
  private stepBurnt(ms: number): void {
    const b = this.b;
    const ice = BLOWS[this.blowId].ground === 'ice';
    const decal = EPIC_GROUND[this.blowId];
    const frames = decal && groundFrames(decal);
    if (!b || !frames) return;
    for (const t of this.toBurn.splice(0, ice ? 12 : 6)) {
      const tile = tileAt(b.board, t.u, t.v);
      const layer = this.opts.fx?.groundAt(t.u, t.v);
      if (!tile || !layer) continue;
      const sp = groundDecal(decal, frames, layer, ...tileTop(t.u, t.v, tile.h), (t.u * 7 + t.v * 13) % 2 === 1);
      this.burnt.push({ sp, at: ms + t.late, phase: (t.u + t.v) * 90 });
    }
    const end = this.blowSpec.beats.END * this.blowPace;
    for (const c of this.burnt) {
      if (c.sp.destroyed) continue;
      // (scorched, it glows through the blow and cools as the light comes back and after; iced, it lies until the fight runs again, and melts)
      const i = ice ? iceFrame(ms, c.at, end + 1100 + c.phase * 0.6, c.phase) : scorchFrame({ scorch: decal } as StagedLook, (ms - c.at) * 0.4, false);
      if (i === -1 && ms > c.at) c.sp.destroy();
      else {
        c.sp.visible = i >= 0;
        if (i >= 0) c.sp.texture = frames[i];
      }
    }
  }
  /** Take it away; `burning`: its scorched ground is left to cool. */
  private dropBlow(burning = false): void {
    this.blowOn?.drop();
    if (burning && this.burnt.some((c) => !c.sp.destroyed)) return;
    this.blowOn = null;
    this.blowEnded = false;
    this.toBurn = [];
    for (const c of this.burnt) if (!c.sp.destroyed) c.sp.destroy();
    this.burnt = [];
  }

  /* ------------------------------------------------------------------ the cinematic */

  /** The board's layer (the trail, the runs, the walls, the aftermath): framed with the board's picture. */
  private board: HTMLElement = el('div', 'ecBoard');
  /** EIDOLON-BLENDER: what stands in front of the painting (the flames at the pillar's foot). */
  private front: HTMLElement = el('div', 'ecBoard ecFront');
  /** The staged show playing, or still cooling under the fight after its call. */
  private stageRun: StageRun | null = null;
  /** EIDOLON-SMOOTH 2: the call's strips are pieces drawn on canvases in its layer (`callCanvas.ts`), by a clock of the call's own: it
   *  runs with the page's frames, stands still through the freeze on the blow, and runs on while the call goes. */
  private cc = new CallCanvas();
  private pieceClock = 0;
  private outAt: number | null = null;
  private env: CallEnv = { reduced: false, out: () => this.outAt };
  /** The element's glow colour (the glows under the call's strips are made in it). */
  private glowHex = '#ffd66e';

  private start(e: Eidolon, first: boolean): void {
    // (DUCHESS-EIDOLON: the page's own goat goes from its edge when it is Duchess who is called)
    this.opts.begun?.(e.id);
    // (ULT-CAMERA: the picture's place on the page is read afresh for each call)
    this.stageAt0 = null;
    // (ULT-EPIC 2: in full it is this Eidolon's own length, 4 to 10 s by its weight; with Auto on, the short call)
    const full = first || (settings().eidolonFull && !this.opts.auto?.());
    // (ASKEL-SHADOW-CALL: told as a film, it has none of the show on the board but its blow)
    const asFilm = isShadow(this.style, e.id, e.id in SHADOW_FILMS && this.films.has(filmOf(e.id, full).file), this.reduced);
    const epic = isEpic(e.id) && !asFilm;
    const m = (asFilm && shadowMoment(e.id, full)) || (epic && epicMoment(e.id, !full)) || momentOf(first, settings().eidolonFull, e.id, !!this.opts.auto?.());
    this.longCall = !!m.BARS;
    const calls = (this.opts.meta().eidolons?.calls ?? 0) + 1; // (this one with them)
    let spec = PASS[e.id] ?? PASS.askel;
    const src = SOURCES[e.id] ?? SOURCES.askel;
    const look = LOOKS[e.element];
    const L = this.layer;
    L.replaceChildren();
    L.className = `ecLayer el-${e.element}${m.BARS ? ' full' : ' short'}${this.reduced ? ' still' : ''}${saverOn() ? ' saver' : ''}${epic ? ' epic' : ''}${asFilm ? ' shadow' : ''}`;
    L.style.setProperty('--glow', look.glow);
    L.style.setProperty('--deep', look.deep);
    L.style.setProperty('--wash', look.wash);
    L.style.setProperty('--dim', String(m.DIM));
    L.hidden = false;
    const W = innerWidth;
    const H = innerHeight;
    // (the ground line it runs along: the foes' rows on the board, so its prints fall among them)
    const ground = this.foeGround();
    this.board = el('div', 'ecBoard');
    this.cc.begin(saverOn());
    this.pieceClock = 0;
    this.outAt = null;
    this.env.reduced = this.reduced;
    this.glowHex = look.glow;
    // (EIDOLON-BLENDER: a staged Eidolon's sigil lies where its painting comes on, and the painting leaps out of the pillar there)
    this.dropStage();
    // (EIDOLON-EPIC: a new call has none of the old staged show: no sigil, no pillar; its painting crosses as the pass alone)
    const stage = epic || asFilm ? null : this.stageFor(e, m, ground);
    if (stage?.spot) spec = risePass(spec, stage.spot.x / W, stage.spot.y / H, ground);
    this.stageRun = stage;
    L.classList.toggle('staged', !!stage);
    // (the trail, laid down as it passes: a pool of the element's light and the mark's strip at each)
    // (EIDOLON-SMOOTH 2: the pools are elements (lights, blended with the board); the marks' strips are pieces on a canvas over them)
    const marks = (asFilm ? [] : marksOf(spec, ground)).map((mark) => {
      const x = mark.x * W;
      const y = mark.y * H;
      const pool = el('i', 'ecPool');
      pool.style.left = `${Math.round(x)}px`;
      pool.style.top = `${Math.round(y)}px`;
      this.board.append(pool);
      const sp = markPiece(SPRITES[src.mark], x, y, src.mark !== 'ring' && src.mark !== 'smoke', spec.gait === 'swoop' ? 2.2 : 1.3, this.pieceClock, this.env);
      return { mark, at: markTime(m, mark), els: [pool], sp, on: false };
    });
    if (marks.length) this.cc.add(this.board, ...marks.map((k) => k.sp.piece));
    const ex = exitPoint(spec, ground);
    const exit = { x: ex.x * W, y: ex.y * H };
    if (src.from !== 'trail') {
      const gate = el('i', 'ecGate');
      gate.style.left = `${Math.round(exit.x)}px`;
      gate.style.top = `${Math.round(exit.y)}px`;
      this.board.append(gate);
    }
    // (the figure, its feet placed each frame; a soft shadow on the ground under it)
    const fig = el('div', `ecFig${spec.flip ? ' flip' : ''}`);
    fig.style.height = fig.style.width = `${Math.round(spec.size * H)}px`;
    fig.style.visibility = 'hidden';
    fig.append(img(figureUrl(e.id), ''));
    const shadow = el('i', 'ecShadow');
    shadow.style.visibility = 'hidden';
    if (asFilm) fig.style.visibility = 'hidden';
    const dim = el('i', 'ecDim');
    const wash = el('i', 'ecWash');
    const bars = el('div', 'ecBars');
    bars.append(el('i', 'top'), el('i', 'bot'));
    const name = el('div', 'ecName');
    name.append(el('small', '', e.title.replace(/^the /, 'The ')), el('b', '', e.name), el('em', '', e.attack));
    // (its line as it passes, beside its face: its first words the first time)
    const say = el('div', 'ecSay');
    const face = img(cardUrl(e.id), '');
    const [fx, fy] = EYES[e.id] ?? [0.5, 0.4];
    face.style.objectPosition = `${fx * 100}% ${fy * 100}%`;
    const said = el('p');
    // (DUCHESS-EIDOLON: she only bleats: what is heard as she comes is told, in plain italics)
    if (e.told) said.append(el('i', 'ecTold', lineOf(e, first, calls)));
    else said.append(el('b', '', e.name), document.createTextNode(`“${lineOf(e, first, calls)}”`));
    say.append(face, said);
    const hornBlast = el('div', 'ecHorn');
    hornBlast.append(el('i', 'ecCone'), img(URL_OF('horn-blast'), 'ecHornArt'), el('i', 'ecRing'));
    // (HORN-CORNER, HORN-RIGHT: the call starts from the horn's button. In a bottom corner the great horn rises out of it and comes to rest
    // just above it: from the left it lies along the left edge, from the right along the right edge, turned to face the field; a horn in a
    // top row keeps the old place)
    const from = this.horn.root.getBoundingClientRect();
    if (from.width > 0 && from.top + from.height / 2 > innerHeight / 2) {
      const size = innerWidth * 0.44;
      const right = from.left + from.width / 2 > innerWidth / 2;
      const left = right ? Math.min(innerWidth - size, from.right + 4 - size) : Math.max(0, from.left - 4);
      const bottom = innerHeight - from.top + 4;
      if (right) hornBlast.style.setProperty('--sx', '-1');
      hornBlast.classList.add('fromBtn');
      hornBlast.style.left = `${Math.round(left)}px`;
      hornBlast.style.bottom = `${Math.round(bottom)}px`;
      hornBlast.style.setProperty('--hx', `${Math.round(from.left + from.width / 2 - (left + size / 2))}px`);
      hornBlast.style.setProperty('--hy', `${Math.round(from.top + from.height / 2 - (innerHeight - bottom - size / 2))}px`);
    }
    const flash = el('i', 'ecFlash');
    const skip = el('small', 'ecSkip', first ? '' : 'Tap to skip');
    this.front = el('div', 'ecBoard ecFront');
    L.append(dim, wash, this.board, shadow, fig, this.front, hornBlast, bars, name, say, flash, skip);
    this.p = {
      e, m, first, t: 0, beats: beatTimes(m, CHOREO[e.id]?.length ?? 3), beatsDone: 0, struck: [], mended: new Map(), took: new Map(), releasing: false, waited: 0, struckDone: false, stopLeft: 0, shot: '', snapLeft: 0, calls,
      spec, src, ground, marks, exit, fig, shadow, wakeOwed: 0, built: false, runs: [],
      mon: null, monEl: null, breathEl: null, monAim: null, monFrom: null, monStand: null, buildT: asFilm ? m.BUILD : m.SPRITE, stage,
      epic: null, epicPace: full ? 1 : EPIC_SHORT,
      film: asFilm ? this.filmFor(filmOf(e.id, full).file) : null, asFilm, blown: false, rehearsed: false, filmCues: 0, filmOff: false, hushed: false,
    };
    // (EIDOLON-EPIC: a new call's beats are its hits: one tick let through for each)
    if (this.p.film) L.insertBefore(this.p.film, flash);
    if (epic) this.p.beats = epicHits(e.id, m, !full);
    // (a film ends on one blow)
    if (asFilm) this.p.beats = blowOf(e.id, m.BARS).hits.map((h) => m.STRIKE + Math.round((h * (m.RESUME - m.STRIKE)) / blowOf(e.id, m.BARS).beats.END));
    // (EIDOLON-EPIC: the new call's creature performs the attack itself: no sprite, no runs; the show begins as the painting goes)
    this.dropEpic();
    if (epic && this.b) {
      const b = this.b;
      this.p.epic = new EpicRun(e.id, strikeShape(b, e.id, this.aim), {
        cc: this.cc, host: this.board, layer: L, env: this.env, glow: look.glow, b, fx: this.opts.fx, page: (u, v) => this.pageOf(u, v), k: this.boardK(),
        figure: figureUrl(e.id), reduced: this.reduced, saver: saverOn(), shake: settings().shake, pace: this.p.epicPace,
        toss: this.opts.toss,
        // (EIDOLON-EPIC 3: a small push-in of the camera on a point of the show, `k` times closer, and back (k 1))
        push: (at, k, ms) => {
          const pl = this.p;
          if (!pl?.strikeFrame || this.reduced) return;
          const f = pl.strikeFrame;
          this.applyFrame(k === 1 ? f : this.snapOnto(f, { x: at.x * f.zoom + f.tx, y: at.y * f.zoom + f.ty }, k), ms);
        },
      });
    }
    // (the owner's addition: the sprite that comes onto the board and performs the attack, when a pack has one)
    const mon = epic || asFilm ? null : MONS[e.id] ?? null;
    if (mon) {
      const k = mon.px / mon.fh;
      const d = el('i', 'ecMon');
      d.style.width = `${Math.round(mon.fw * k)}px`;
      d.style.height = `${Math.round(mon.px)}px`;
      d.style.backgroundImage = `url(${MON_SHEETS[mon.sheet]})`;
      d.style.backgroundSize = `${Math.round(mon.perRow * mon.fw * k)}px ${Math.round(mon.rows * mon.px)}px`;
      d.style.filter = mon.glow;
      d.style.visibility = 'hidden';
      this.board.append(d);
      let breathEl: HTMLElement | null = null;
      if (mon.breath) {
        breathEl = el('i', 'ecBreath');
        breathEl.style.backgroundImage = `url(${MON_BREATHS[mon.sheet] ?? askelBreath})`;
        breathEl.style.visibility = 'hidden';
        this.board.append(breathEl);
      }
      Object.assign(this.p, { mon, monEl: d, breathEl, buildT: buildAt(m, true) });
    }
    // (a bubble or Duchess's card already up goes as the horn sounds: nothing lies over a call, `callHoldRules.ts`)
    hideQuip();
    hideDuchessCard();
    duck(true, 'eidolon');
    if (m.HORN < m.PASS) play('horn');
    play('riseSummon');
  }

  /** ASKEL-SHADOW-CALL: the film's element, loaded now behind the horn; it stays unseen until its cut and its first picture are there. */
  private filmFor(file: string): HTMLVideoElement {
    const v = el('video', 'ecFilm');
    v.poster = CLEAR_POSTER;
    v.muted = true;
    v.playsInline = true;
    v.setAttribute('playsinline', '');
    v.disablePictureInPicture = true;
    v.preload = 'auto';
    v.style.visibility = 'hidden';
    v.src = this.films.get(file) ?? '';
    return v;
  }

  /** The film kept to the call's clock (never the other way), its sounds let go as it reaches them; its last picture held until the
   *  strike has come, and gone with it. One that will not show in time is passed over: the strike comes at once. */
  private film(p: Playing): void {
    const v = p.film;
    if (!v) return;
    const waiting = !p.struckDone && !p.filmOff && p.t >= p.m.STRIKE;
    const at = filmAt(p.e.id, p.m, p.t, p.filmOff);
    if (at === null && !waiting) {
      // (the strike has landed: its last picture is handed to the board, which tears it open; a skip cuts it, and the blow begins without it)
      if (p.t >= p.m.EXIT || p.filmOff) {
        if (p.struckDone) this.startBlow(p, !p.filmOff && v.style.visibility === 'visible' ? v : null);
        this.dropFilm(p);
      }
      else if (v.readyState >= 1 && !v.currentTime) v.currentTime = Math.max(0.001, filmAt(p.e.id, p.m, p.m.EXIT) ?? 0);
      return;
    }
    if (at === null) return v.pause();
    if (v.readyState >= 2) v.style.visibility = 'visible';
    else if (v.error || p.t > p.m.EXIT + 700) {
      if (v.style.visibility === 'hidden') return this.skip();
    }
    if (v.paused) void v.play().catch(() => undefined);
    if (!v.seeking && Math.abs(v.currentTime - at) > FILM_DRIFT) v.currentTime = at;
    // (under the film's last second the blow is made ready, a piece a frame)
    if (!p.rehearsed && p.t >= p.m.STRIKE - REHEARSE_MS && v.style.visibility === 'visible') {
      p.rehearsed = true;
      const pixi = this.opts.pixi?.();
      const foe = this.b?.units.find((u) => u.side === 'foe' && u.alive);
      if (pixi) this.rehearsal = new Rehearsal(pixi.stage, p.e.id, this.lasts.get(filmOf(p.e.id, p.m.BARS).file) ?? null, () => (foe && this.opts.copy?.(foe.id)) || null, () => riderWord(p.e.id));
    }
    if (this.rehearsal && !this.rehearsal.step()) {
      this.rehearsal.drop();
      this.rehearsal = null;
    }
    const { file, cues, hush } = filmOf(p.e.id, p.m.BARS);
    if (v.style.visibility === 'visible') scoreAt(file, at);
    this.hush(p, at * 1000 >= hush[0] && at * 1000 < hush[1]);
    while (p.filmCues < cues.length && cues[p.filmCues][0] <= at * 1000) {
      const [when, cue, gain, rate] = cues[p.filmCues++];
      // (a short call starts part-way: what is long past is not sounded)
      if (at * 1000 - when < 200) playAll([{ cue, gain, rate }]);
    }
  }
  private hush(p: Playing, on: boolean): void {
    if (p.hushed === on) return;
    p.hushed = on;
    duck(on, HUSH);
  }
  private dropFilm(p: Playing): void {
    this.hush(p, false);
    scoreOff();
    this.rehearsal?.drop();
    this.rehearsal = null;
    const v = p.film;
    if (!v) return;
    p.film = null;
    v.pause();
    // (EIDOLON-JOIN: unseen from now, and its player shut a moment later, not on the frame the board comes back on. The empty element goes with
    //  the call's layer: taken out here, or out of the layout, it had the page laid out again under the blow)
    v.style.visibility = 'hidden';
    // (for the filming tools, which wait on a film that is up)
    v.dataset.gone = '1';
    setTimeout(() => {
      v.removeAttribute('src');
      v.load();
    }, FILM_SHUT_MS);
  }

  /** The board's middle on the page. */
  private boardMid(): { x: number; y: number } {
    const b = this.b;
    const p = b ? this.opts.tile(Math.floor(b.board.w / 2), Math.floor(b.board.d * 0.4)) : null;
    return p ?? { x: innerWidth / 2, y: innerHeight * 0.42 };
  }

  /** The foes' middle on the page (client px): where the strike's great burst lands. */
  private foeMid(ids?: readonly number[]): { x: number; y: number } {
    const b = this.b;
    const foes = (b?.units ?? []).filter((u) => (ids ? ids.includes(u.id) : u.side === 'foe' && u.alive));
    const pts = foes.map((u) => this.opts.tile(u.u, u.v)).filter((x): x is { x: number; y: number } => !!x);
    if (!pts.length) return this.boardMid();
    return { x: pts.reduce((a, c) => a + c.x, 0) / pts.length, y: pts.reduce((a, c) => a + c.y, 0) / pts.length };
  }

  /** The foes' rows on the page, as a share of its height (where the pass runs). */
  private foeGround(): number {
    const b = this.b;
    const foes = b?.units.filter((u) => u.side === 'foe' && u.alive) ?? [];
    let y: number | undefined;
    if (b && foes.length) {
      const ys = foes.map((u) => this.opts.tile(u.u, u.v)?.y).filter((v): v is number => v !== undefined);
      if (ys.length) y = ys.reduce((a, c) => a + c, 0) / ys.length;
    }
    if (y === undefined && b) y = this.opts.tile(Math.floor(b.board.w / 2), Math.floor(b.board.d * 0.25))?.y;
    // (a little in front of them, towards the heroes, so what it leaves runs up the board to them)
    return Math.max(0.26, Math.min(0.62, (y ?? innerHeight * 0.36) / innerHeight + 0.07));
  }

  /** FIX-RUNS: the fight is paused, or Settings is open over it, and the page asks for no more frames: the film stands where it is and its music
   *  goes (it used to run on under the card to its end, and jump back as the fight went on). The next frame takes both up again. */
  hold(): void {
    const p = this.p;
    if (!p?.film) return;
    p.film.pause();
    scoreOff();
    this.hush(p, false);
  }

  /** Each frame: move the cinematic on by `dt` real ms (unless `paused`: a scene holds everything). */
  /** `free`: the page could step the fight this frame (nothing else holds it): only then does the wait for the strike's tick count. */
  frame(dt: number, paused = false, free = true): void {
    const p = this.p;
    // (EIDOLON-RESTAGE: after a film's call its last flames burn on under the fight)
    if (!p && !paused && this.blowOn) {
      this.blowAfter += Math.min(dt, 250);
      this.stepBlow(dt, this.blowPace * this.blowSpec.beats.END + this.blowAfter);
    }
    // (EIDOLON-BLENDER: after a call the sigil and the scorched ground go on cooling under the fight)
    if (!p && !paused && this.stageRun) {
      this.stageRun.t += Math.min(dt, 120);
      this.stepStage(this.stageRun);
    }
    // (EIDOLON-EPIC: after a call its scorched ground goes on cooling under the fight)
    if (!p && !paused && this.epicRun) {
      this.epicRun.step(this.pieceClock + Math.min(dt, 250));
      if (this.epicRun.done) this.dropEpic();
    }
    // (EIDOLON-SMOOTH 2: the call is going: its pieces play on over the fight until its layer is cleared)
    if (!p && !paused && !this.layer.hidden) {
      this.pieceClock += Math.min(dt, 250);
      this.cc.draw(this.pieceClock);
    }
    if (paused) this.hold();
    if (!p || paused) return;
    let step = Math.min(dt, 120);
    // (the freeze on the first blow: everything of the cinematic stands still)
    if (p.stopLeft > 0) {
      // (the freeze takes hold of the pieces a frame after the blow laid them, as it did of the stylesheet's animations: the class
      //  that held those was set here, on the frame after)
      if (!this.layer.classList.contains('stop')) {
        this.pieceClock += Math.min(dt, 250);
        this.cc.draw(this.pieceClock);
      }
      p.stopLeft -= step;
      this.layer.classList.toggle('stop', p.stopLeft > 0);
      return;
    }
    // (the pieces' clock: the page's own time, as the stylesheet's animations kept, but for the freeze)
    this.pieceClock += Math.min(dt, 250);
    // (the strike's tick has not come yet: wait for it on the first beat, so the blow and the falls land together)
    const firstBeat = p.beats[0];
    if (!p.struckDone && p.t + step >= firstBeat) {
      step = Math.max(0, firstBeat - p.t);
      if (!p.releasing && p.t + step >= firstBeat) p.releasing = true;
    }
    // (FREEZE-FIX: the strike is waited for only so long; if the fight never made it (it ended, or the order was lost), the call plays
    // on to its end without it rather than stand on its first blow for good, the fight's result waiting behind it)
    if (p.releasing && !p.struckDone) {
      if (free) p.waited += Math.min(dt, 120);
      if (strikeOverdue(p.waited) || this.b?.phase !== 'fight') {
        console.warn(`the Eidolon's strike never came (${p.e.id}): the call plays on without it`);
        p.releasing = false;
        p.struckDone = true;
      }
    }
    const was = p.t;
    p.t += step;
    const shot = shotAt(p.m, p.t);
    if (shot !== p.shot) {
      p.shot = shot;
      this.layer.dataset.stage = shot;
      // (ULT-EPIC 2: which of the three stages the shot belongs to, for art hung on a stage: `eidolonStages`)
      this.layer.dataset.act = shot === 'strike' ? 'strike' : shot === 'after' || shot === 'resume' ? 'aftermath' : 'windup';
      if (shot === 'pass') play(p.src.passSound);
      if (shot === 'sprite' && p.mon) play(p.mon.comes === 'fly' ? 'windGust' : 'dash');
      this.frameShot(p, shot);
    }
    this.pass(p, was, step);
    this.film(p);
    if (p.asFilm) {
      // (skipped, or the film never shown: it went before the strike came, and the blow begins on it all the same)
      if (p.struckDone && !p.film && !p.blown) this.startBlow(p, null);
      // (the HUD goes with the horn, and comes back with the light: the board is never seen bright between the two)
      const beats = blowOf(p.e.id, p.m.BARS).beats;
      this.hud(p.t < p.m.STRIKE + beats.LIGHT * this.blowPace || !this.blowOn);
      if (this.blowOn) this.stepBlow(dt, p.t - this.blowAt);
    }
    if (p.stage) {
      p.stage.t = p.t;
      this.stepStage(p.stage);
    }
    this.sprite(p);
    // (EIDOLON-EPIC: the show begins as the painting has gone, on the pieces' clock, and is stepped with it)
    if (p.epic) {
      if (this.epicRun !== p.epic && p.t >= p.m.EXIT) {
        this.epicRun = p.epic;
        p.epic.start(this.pieceClock);
        // (the pass's trail is the painting's: it goes with it, so the show starts on a clean field)
        for (const k of p.marks) {
          for (const x of k.els) x.classList.remove('on', 'lit');
          k.sp.set(false, false, this.pieceClock);
        }
      }
      if (this.epicRun === p.epic) p.epic.step(this.pieceClock);
    }
    if (!p.built && p.t >= p.buildT) this.build(p);
    // (the runs due start now)
    for (const r of p.runs) if (!r.el && p.t >= r.at) r.el = this.run(p, r.from, r.to, r.ms);
    // (the snap zoom on a blow eases back to the wide shot)
    if (p.snapLeft > 0) {
      p.snapLeft -= step;
      if (p.snapLeft <= 0) this.frameShot(p, p.shot as Shot, 260);
    }
    while (p.beatsDone < p.beats.length && p.t >= p.beats[p.beatsDone] && (p.beatsDone > 0 || p.struckDone)) this.beat(p, p.beatsDone++);
    this.cc.draw(this.pieceClock);
    if (p.t >= p.m.RESUME) this.end();
  }

  /** The pass: the figure placed on its path (feet at its point, leaning, facing its way), its shadow under it, the trail's marks laid down
   *  as it reaches them, the wake falling behind. Reduced motion: it fades in where it would be mid-way and out again, held still. */
  private pass(p: Playing, was: number, step: number): void {
    // (EIDOLON-JOIN: a film call has no pass and no marks, only a figure never seen; and asking the page's size here, on the strike's frame,
    //  had it laid out there and then)
    if (p.asFilm) return;
    const { m, spec } = p;
    const W = innerWidth;
    const H = innerHeight;
    const on = p.t >= m.PASS && p.t < m.EXIT;
    const u = this.reduced ? 0.5 : passShare(m, p.t);
    const pose = passPose(spec, u, p.ground);
    const size = spec.size * H;
    p.fig.style.visibility = p.shadow.style.visibility = on ? 'visible' : 'hidden';
    if (on) {
      p.fig.style.transform = `translate(${Math.round(pose.x * W - size / 2)}px, ${Math.round(pose.y * H - size)}px) rotate(${pose.rot.toFixed(1)}deg)`;
      if (this.reduced) {
        const k = passShare(m, p.t);
        p.fig.style.opacity = String(Math.min(1, k * 5, (1 - k) * 5));
      } else if (p.stage?.spot) {
        // (EIDOLON-BLENDER: out of the pillar: first the fire's own white, then itself)
        const k = riseIn(m, p.t);
        p.fig.style.opacity = k.toFixed(2);
        p.fig.style.filter = k < 1 ? `brightness(${(1 + 2.5 * (1 - k)).toFixed(2)})` : '';
      }
      const gy = spec.gait === 'swoop' || spec.gait === 'float' ? (p.ground + 0.03) * H : pose.y * H;
      // (the shadow shrinks as a leap lifts it off the ground)
      const lift = Math.max(0, Math.min(1, (gy - pose.y * H) / (H * 0.25)));
      p.shadow.style.transform = `translate(${Math.round(pose.x * W)}px, ${Math.round(gy)}px) scale(${(1 - lift * 0.5).toFixed(2)})`;
      p.shadow.style.opacity = String(1 - lift * 0.6);
      // (the wake: a mote of its element every so often, falling behind its feet)
      p.wakeOwed += (wakeRate(saverOn(), this.reduced) * step) / 1000;
      const dir = spec.path[spec.path.length - 1][0] >= spec.path[0][0] ? 1 : -1;
      while (p.wakeOwed >= 1) {
        p.wakeOwed -= 1;
        const fx = pose.x * W - dir * size * (0.15 + ((p.t * 7) % 13) / 60);
        const fy = (spec.gait === 'float' || spec.gait === 'swoop' ? pose.y * H - size * 0.35 : pose.y * H - size * 0.12) + (((p.t * 13) % 17) - 8);
        if (fx < -20 || fx > W + 20) continue;
        this.cc.add(this.board, wakePiece(SPRITES[p.src.wake], fx, fy, 1.2 + ((p.t * 3) % 7) / 10, -dir * 14, p.src.wake === 'smoke' || p.src.wake === 'sand' ? -10 : -30, this.pieceClock));
      }
    }
    // (the marks it has reached: laid down, with a footfall's sound and, for the titan, a thud)
    for (const k of p.marks) {
      if (k.on || p.t < k.at) continue;
      k.on = true;
      for (const x of k.els) x.classList.add('on');
      k.sp.set(true, false, this.pieceClock);
      if (was < k.at && k.at <= p.t && p.t < p.m.EXIT) {
        if (p.src.stepSound) play(p.src.stepSound);
        if (spec.gait === 'stomp' && !this.reduced && settings().shake) this.opts.fx?.rumble(0.22);
      }
    }
  }

  /** The sprite on the board: it comes on from the side the painting left by, stands before the foes, attacks (its blow on the strike) and
   *  goes back the way it came. Placed by the clock, so a skip finds it where it should be. */
  private sprite(p: Playing): void {
    const sp = p.mon;
    const d = p.monEl;
    if (!sp || !d) return;
    const f = spriteFrame(sp, p.m, p.t);
    if (!f) {
      d.style.visibility = 'hidden';
      return;
    }
    if (!p.monStand) this.placeMon(p, sp);
    const at = spritePlace(p.m, p.t, p.monFrom!, p.monStand!);
    const k = sp.px / sp.fh;
    const w = sp.fw * k;
    const flip = this.monFlip(p, sp);
    d.style.visibility = 'visible';
    d.style.opacity = at.alpha.toFixed(2);
    d.style.backgroundPosition = `${-Math.round(f.i * w)}px ${-Math.round(f.row * sp.px)}px`;
    d.style.transform = `translate(${Math.round(at.x - w / 2)}px, ${Math.round(at.y - sp.px)}px)${flip ? ' scaleX(-1)' : ''}`;
    // (its breath: the flame's own strip, from its mouth out across the foes, reaching them as the strike lands)
    const br = p.breathEl;
    if (br && sp.breath) {
      const reach = breathReach(sp, p.m, p.t);
      const mouth = this.monMouth(p);
      const aim = p.monAim;
      if (!reach || !mouth || !aim) {
        br.style.visibility = 'hidden';
        return;
      }
      // (EIDOLON-FX: out the way it faces, tilted at most a little towards the foes' height: a sprite held inside the screen can stand
      // close to the foes' middle, and its breath must still pour across them, never back over itself)
      const face = p.monStand && aim.x < p.monStand.x ? -1 : 1;
      const dx = face * Math.max(Math.abs(aim.x - mouth.x), innerWidth * 0.35);
      const dy = Math.max(-0.3 * Math.abs(dx), Math.min(0.3 * Math.abs(dx), aim.y - mouth.y));
      // (long enough to sweep across the foes: past their middle, at least half the screen)
      const len = Math.max(innerWidth * 0.55, Math.hypot(dx, dy) * 1.6);
      const k = sp.px / sp.fh;
      const h = sp.breath.fh * k * (0.55 + 0.35 * reach);
      const i = Math.floor(p.t / 90) % sp.breath.n;
      const w = len * reach;
      br.style.visibility = 'visible';
      br.style.width = `${Math.round(w)}px`;
      br.style.height = `${Math.round(h)}px`;
      br.style.backgroundSize = `${Math.round(w * sp.breath.n)}px ${Math.round(h)}px`;
      br.style.backgroundPosition = `${-Math.round(i * w)}px 0`;
      br.style.opacity = p.t >= p.m.AFTER ? reach.toFixed(2) : '1';
      // (pointing left it is mirrored, not turned upside down)
      br.style.transform = `translate(${Math.round(mouth.x)}px, ${Math.round(mouth.y - h / 2)}px) rotate(${Math.atan2(dy, dx).toFixed(3)}rad)${dx < 0 ? ' scaleY(-1)' : ''}`;
    }
  }

  /** Which way the sprite faces: the way it is going as it comes on and leaves, at the foes as it attacks. */
  private monFlip(p: Playing, sp: EidolonSprite): boolean {
    if (!p.monStand || !p.monFrom) return false;
    const attacking = p.t >= p.m.BUILD && p.t < p.m.AFTER;
    const right = attacking && p.monAim ? p.monAim.x >= p.monStand.x : p.t >= p.m.AFTER ? p.monFrom.x >= p.monStand.x : p.monStand.x >= p.monFrom.x;
    return right !== sp.facesRight;
  }

  /** Where the sprite comes from (the edge the painting left by, along the ground, or down from the sky for a flier) and where it stands
   *  (just in front of the foes, towards the heroes, held inside the screen). */
  private placeMon(p: Playing, sp: EidolonSprite): void {
    const W = innerWidth;
    const H = innerHeight;
    const b = this.b;
    const pts = (b?.units.filter((u) => u.side === 'foe' && u.alive) ?? []).map((u) => this.opts.tile(u.u, u.v)).filter((x): x is { x: number; y: number } => !!x);
    const mid = pts.length ? { x: pts.reduce((a, c) => a + c.x, 0) / pts.length, y: pts.reduce((a, c) => a + c.y, 0) / pts.length } : this.boardMid();
    const left = p.exit.x < W / 2;
    // (it stands, or a flier hangs, to the side of the foes it came from, so it breathes or strikes across them (EIDOLON-FX: the fliers'
    // own sheets are side-on too, so they no longer hang in front))
    const sx = mid.x + (left ? -1 : 1) * W * 0.3;
    const stand = { x: Math.max(W * 0.2, Math.min(W * 0.8, sx)), y: Math.min(H * 0.7, mid.y + H * (sp.comes === 'run' ? 0.07 : 0.03)) };
    p.monAim = mid;
    const half = (sp.fw * sp.px) / sp.fh / 2;
    const from = sp.comes === 'fly' ? { x: left ? W * 0.15 : W * 0.85, y: -20 } : { x: left ? -half - 10 : W + half + 10, y: stand.y };
    p.monStand = stand;
    p.monFrom = from;
  }

  /** The sprite's mouth or fists, where its element leaves it (client px), once it stands. */
  private monMouth(p: Playing): { x: number; y: number } | null {
    const sp = p.mon;
    if (!sp || !p.monStand || !p.monFrom) return null;
    const w = (sp.fw * sp.px) / sp.fh;
    const flip = (p.monAim ? p.monAim.x >= p.monStand.x : p.monStand.x >= p.monFrom.x) !== sp.facesRight;
    const mx = flip ? 1 - sp.mouth[0] : sp.mouth[0];
    return { x: p.monStand.x - w / 2 + mx * w, y: p.monStand.y - sp.px + sp.mouth[1] * sp.px };
  }

  /** The figure has gone: the source flares (the trail's marks, the sky or the edge it left by), and the element is sent from there to each
   *  foe standing, arriving as the strike lands. Lightning first leaps from spark to spark along the trail. */
  private build(p: Playing): void {
    p.built = true;
    // (EIDOLON-EPIC: the creature gathers its attack itself)
    if (p.epic) return;
    const b = this.b;
    // (ASKEL-SHADOW-CALL: the film gathers it)
    if (p.asFilm) return;
    play(p.src.buildSound);
    for (const k of p.marks) {
      for (const x of k.els) x.classList.add('on', 'lit');
      k.sp.set(true, true, this.pieceClock);
    }
    this.board.querySelector('.ecGate')?.classList.add('on');
    // (the marks flare into the element's own fire, frost, light, sparks, stone or smoke)
    for (const k of p.marks) this.cc.add(this.board, flarePiece(SPRITES[p.src.flare], k.mark.x * innerWidth, k.mark.y * innerHeight, p.src.flare === 'flame', 1.4, 450, this.pieceClock, this.env));
    if (!b) return;
    const left = Math.max(120, p.m.STRIKE - p.t - 30);
    // (EIDOLON-FX: the charge: the element gathers into a ring closing on the foes' middle, arriving as the strike lands)
    const mid = this.foeMid();
    const kind = STRIKE_FX[p.e.id]?.sig.charge ?? 'ring';
    const charge = el('i', `ecCharge ${kind}`);
    if (kind === 'none') charge.style.display = 'none';
    charge.style.left = `${Math.round(mid.x)}px`;
    charge.style.top = `${Math.round(mid.y)}px`;
    charge.style.setProperty('--ms', `${Math.round(left)}ms`);
    this.board.append(charge);
    if (p.mon?.fromSprite) {
      if (!p.monStand) this.placeMon(p, p.mon);
      const mouth = this.monMouth(p);
      if (mouth) this.cc.add(this.board, flarePiece(SPRITES[p.src.flare], mouth.x, mouth.y, false, 1.6, 450, this.pieceClock, this.env));
    }
    const aspect = innerWidth / innerHeight;
    let at = p.t;
    let ms = left;
    if (p.src.run === 'arc' && p.marks.length > 1) {
      // (lightning leaps along the hanging sparks first, then down onto the foes)
      const hop = Math.round(left * 0.4 / (p.marks.length - 1));
      p.marks.slice(1).forEach((k, i) => {
        const a = p.marks[i].mark;
        p.runs.push({ from: { x: a.x * innerWidth, y: a.y * innerHeight }, to: { x: k.mark.x * innerWidth, y: k.mark.y * innerHeight }, at: p.t + i * hop, ms: hop + 60 });
      });
      at = p.t + left * 0.4;
      ms = left * 0.6;
    }
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive).slice(0, maxRuns(saverOn()));
    if (p.mon && !p.monStand) this.placeMon(p, p.mon);
    const mouth = p.mon?.fromSprite ? this.monMouth(p) : null;
    if (p.stage) this.stagedLead(p, p.stage, mouth, left);
    for (const f of foes) {
      const to = this.opts.tile(f.u, f.v);
      if (!to) continue;
      // (the owner's addition: the sprite breathes or strikes it out itself)
      if (mouth) {
        // (a breath's fire races out with its flame, from the moment it opens its jaws)
        const from = p.mon ? Math.max(at, hitAt(p.mon, p.m)) : at;
        p.runs.push({ from: mouth, to, at: from, ms: Math.max(120, p.m.STRIKE - from - 30) });
        continue;
      }
      const share = runFrom(p.src, p.marks.map((k) => k.mark), { x: p.exit.x / innerWidth, y: p.exit.y / innerHeight }, { x: to.x / innerWidth, y: to.y / innerHeight }, aspect);
      p.runs.push({ from: { x: share.x * innerWidth, y: share.y * innerHeight }, to, at, ms });
    }
  }

  /** One run: a streak drawn out from `from` to `to` behind a racing head of the element. (EIDOLON-SMOOTH 2: a run stays elements, the
   *  one strip of the call that does: each run's head lies over its own streak and under the streaks of the runs after it, which a
   *  canvas over them all could not keep; they are a handful, for the half second of the build-up.) */
  private run(p: Playing, from: { x: number; y: number }, to: { x: number; y: number }, ms: number): HTMLElement {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    const len = Math.max(4, Math.hypot(dx, dy));
    const r = el('div', `ecRun run-${p.src.run} go`);
    r.style.left = `${Math.round(from.x)}px`;
    r.style.top = `${Math.round(from.y)}px`;
    r.style.rotate = `${Math.atan2(dy, dx)}rad`;
    r.style.setProperty('--len', `${Math.round(len)}px`);
    r.style.setProperty('--ms', `${Math.round(ms)}ms`);
    const head = el('i', 'ecHead');
    const sp = el('i', 'ecSp loop mid');
    sp.style.backgroundImage = `url(${SPRITES[p.src.head]})`;
    sp.style.left = sp.style.top = '0px';
    head.append(sp);
    r.append(el('i', 'ecStreak'), head);
    this.board.append(r);
    return r;
  }

  /** One beat of the attack: its bursts across the board, a flash, its sound; the first (the strike) with the hit-stop and the full shake,
   *  the element rising over each foe struck where its run arrived, and the aftermath left on their ground. */
  private beat(p: Playing, i: number): void {
    if (p.epic) return this.epicBeat(p, i);
    // (after a film the blow is a scene of its own, `startBlow`: here only its sounds, and the tick a later hit waits for)
    if (p.asFilm) {
      playAll([...(blowOf(p.e.id, p.m.BARS).sounds[i] ?? [])]);
      if (i > 0 && this.b?.eidolon?.next?.length) p.releasing = true;
      return;
    }
    const b = this.b;
    const fx = this.opts.fx;
    const look = LOOKS[p.e.element];
    const saver = saverOn();
    const plan = CHOREO[p.e.id]?.[i] ?? 'foes';
    if (b && fx) {
      let spots: ({ unit: number } | { u: number; v: number })[] =
        plan === 'foes' ? p.struck.map((unit) => ({ unit })) : plan.map(([x, y]) => ({ u: Math.round(x * (b.board.w - 1)), v: Math.round(y * (b.board.d - 1)) }));
      if (!spots.length) spots = [{ u: Math.floor(b.board.w / 2), v: Math.floor(b.board.d * 0.3) }];
      fx.ultImpact(b, p.e.element === 'spirit' ? 'light' : p.e.element, spots.slice(0, saver ? 2 : 5));
      if (i === 0) {
        fx.hitStop(p.m.HIT_STOP);
        fx.rumble(this.reduced || !settings().shake ? 0 : p.m.SHAKE * (p.stage ? BLOW_FEEL.shake : STRIKE_FX[p.e.id]?.sig.shake.amp ?? 1));
      }
    }
    if (i === 0) this.landed(p);
    // (EIDOLON-BLENDER: the second and third detonations roll through the foes)
    if (i > 0 && p.stage) this.stagedDetonation(p.stage, i);
    if (i === 0 && !this.reduced && settings().shake) p.stopLeft = p.m.HIT_STOP;
    // (a snap zoom on the first blow, on the foes struck)
    const at = i === 0 && b && p.struck.length ? this.opts.anchor(p.struck[0]) : null;
    if (i === 0) {
      // (ULT-CAMERA: over the strike's own frame, a little closer about the first foe struck, so the snap never throws the frame away)
      if (p.strikeFrame && !this.reduced) this.applyFrame(this.snapOnto(p.strikeFrame, at ?? this.foeMid(p.struck), SNAP_ZOOM / 1.1), SNAP_MS, true);
      else this.frameBoard(SNAP_ZOOM, at ?? null, SNAP_MS);
      p.snapLeft = SNAP_MS + 60;
    }
    play(look.sound);
    if (i === 0) play('ultImpact');
    const f = this.layer.querySelector('.ecFlash');
    if (f) {
      const g = f.cloneNode() as HTMLElement;
      // (EIDOLON-FX: the blow's flash is a hard white one; the aftershocks' the soft one of the element)
      g.classList.toggle('big', i === 0);
      // (each Eidolon's own flash: none at all for Gorm, Nivra and Vaelkhar, a gold or copper-blue one for the rest)
      const sg = STRIKE_FX[p.e.id]?.sig;
      if (sg && p.stage) {
        g.style.setProperty('--flashA', String(p.stage.look.flash ?? BLOW_FEEL.flash));
        if (p.stage.look.flashTint) g.style.setProperty('--flashC', p.stage.look.flashTint);
      }
      else if (sg) {
        if (sg.flash <= 0) g.style.display = 'none';
        g.style.setProperty('--flashA', String(sg.flash));
        if (sg.flashTint) g.style.setProperty('--flashC', sg.flashTint);
      }
      f.replaceWith(g);
    }
  }

  /** The strike lands: the runs end, the element rises over each foe struck (a wall of fire, spears of ice, a pillar of light...), and the
   *  ground is left scorched, frosted or broken, with embers, steam, sparks, dust or smoke drifting up off it. */
  private landed(p: Playing): void {
    const b = this.b;
    for (const r of p.runs) r.el?.classList.add('done');
    this.board.querySelector('.ecGate')?.classList.remove('on');
    for (const k of p.marks) {
      for (const x of k.els) x.classList.remove('on', 'lit');
      k.sp.set(false, false, this.pieceClock);
    }
    if (!b) return;
    const saver = saverOn();
    const ids = p.struck.length ? p.struck : b.units.filter((u) => u.side === 'foe').map((u) => u.id);
    const spots = ids.map((id) => b.units.find((u) => u.id === id)).flatMap((u) => (u ? [this.opts.tile(u.u, u.v)] : [])).filter((x): x is { x: number; y: number } => !!x).slice(0, maxRuns(saver));
    this.strikeFx(p, spots);
    spots.forEach((s, n) => {
      const scar = el('i', `ecAfter after-${p.src.after}`);
      scar.style.left = `${Math.round(s.x)}px`;
      scar.style.top = `${Math.round(s.y)}px`;
      this.board.prepend(scar);
      const drifts = saver ? 1 : 3;
      for (let k = 0; k < drifts; k++) {
        this.cc.add(this.board, driftPiece(SPRITES[p.src.drift], s.x + (k - 1) * 14, s.y - 6, 1.3, (k - 1) * 10, 300 + k * 260 + n * 40, 1500 + k * 200, this.pieceClock, this.env));
      }
    });
  }

  /** EIDOLON-FX: the blow, laid out at once and rolling on by the strips' own delays (`eidolonFx.ts`): the bloom, the shockwave ring and
   *  the huge burst on the foes' middle, the Eidolon's pillar over each foe a beat after the last (with a shaft out of the sky for the
   *  light and the bolt), debris flung out of each, the aftershocks' bursts across the foes' half, the board shaken as the freeze lets go,
   *  and what lingers on their ground from the aftermath on. */
  private strikeFx(p: Playing, spots: readonly { x: number; y: number }[]): void {
    const look: StrikeLook = STRIKE_FX[p.e.id] ?? STRIKE_FX.askel;
    const sig = look.sig;
    const saver = saverOn();
    const budget = fxBudget(saver, this.reduced);
    const W = innerWidth;
    const H = innerHeight;
    const mid = this.foeMid(p.struck.length ? p.struck : undefined);
    const mouth = p.mon?.fromSprite ? this.monMouth(p) : null;
    // (the short call's aftershocks and aftermath come sooner)
    const span = p.m.AFTER - p.m.STRIKE;
    const k = span / (STRIKE_FX_SPAN);
    const L = this.board;
    const put = <T extends HTMLElement>(d: T, x: number, y: number, w?: number, h?: number): T => {
      d.style.left = `${Math.round(x)}px`;
      d.style.top = `${Math.round(y)}px`;
      if (w) d.style.width = `${Math.round(w)}px`;
      if (h) d.style.height = `${Math.round(h)}px`;
      return d;
    };
    const timed = <T extends HTMLElement>(d: T, delay: number, ms?: number): T => {
      d.style.animationDelay = `${Math.round(delay * k)}ms`;
      if (ms) d.style.animationDuration = `${Math.round(ms)}ms`;
      return d;
    };
    const solid = sig.solid ? ' solid' : '';
    // (the bloom of the element's light: stronger or softer, or none at all, by Eidolon)
    if (sig.bloom > 0) {
      const bloom = put(el('i', 'ecBloom'), mid.x, mid.y);
      bloom.style.setProperty('--bloom', look.bloom);
      bloom.style.setProperty('--bloomA', String(sig.bloom));
      if (sig.bloomSoft) bloom.style.animationDuration = '1500ms';
      L.append(bloom);
    }
    // (the shockwave ring along the ground, as wide as the screen)
    if (sig.shock > 0) {
      const ringW = Math.round(W * 1.1);
      const ring = put(el('i', 'ecFx ecRingFx'), mid.x, mid.y, ringW, (ringW * RING.fh) / RING.fw);
      ring.style.setProperty('--ry', `${-((RING.mid / RING.fh) * 100).toFixed(1)}%`);
      ring.style.backgroundImage = `url(${FX_URL(RING.sheet)})`;
      ring.style.backgroundSize = `${RING.n * 100}% 100%`;
      ring.style.setProperty('--hold', `${(RING.hold / (RING.n - 1)) * 100}%`);
      ring.style.setProperty('--life', `${RING.ms + 300}ms`);
      ring.style.filter = look.ring;
      ring.style.opacity = String(sig.shock);
      ring.style.animation = `ecFxPlay ${RING.ms}ms steps(${RING.n}, jump-none) -60ms both, ecFxEnd 300ms ease-in ${RING.ms - 200}ms forwards`;
      L.append(ring);
    }
    // (EIDOLON-BLENDER: under a staged Eidolon's painted blow the ground is left scorched, and smoke climbs off it afterwards)
    if (p.stage) {
      this.stagedStrike(p.stage, k, mid);
      // (the wall of fire stands behind the painted walls, wider and taller than them, so their detail shows against it)
      this.stagedBlow(p.stage, mid);
    }
    // (the Eidolon's own extra layers: each is one-shot, and held still with reduced motion)
    // (EIDOLON-SMOOTH 2: what a signature lays last of all (Vaelkhar's embers) waits until the pillars are laid, to lie over them)
    const late: (() => void)[] = [];
    const dark = p.e.element === 'dark';
    this.signature(p, look, mid, mouth, spots, { W, H, k, put, timed, saver, late });
    // (the one huge burst on their middle: already blazing in the frozen frame, or late, where the blow is something else coming first)
    L.append(fxEl(look.burst, mid.x, mid.y - 18, { delay: sig.burstAt * k, cls: `ecBurst${solid}` }));
    // (the pillar over each foe, rolling across them in the Eidolon's own order and rhythm; a shaft out of the sky onto each for the light)
    const foes = spots.map((s) => ({ x: s.x, y: s.y }));
    const rank = pillarOrder(sig.order, foes, mid, mouth);
    rank.forEach((fi, n) => {
      const s = foes[fi];
      const delay = n * sig.stagger * Math.min(1, k + 0.3) - (sig.stagger < 100 && n === 0 ? 40 : 0);
      if (look.sky === 'beam') {
        const sh = el('i', 'ecShaft beam');
        put(sh, s.x, s.y + 4, undefined, s.y + 40);
        sh.style.animationDelay = `${Math.round(delay)}ms`;
        L.append(sh);
      }
      this.cc.add(L, fxPiece(look.pillar, s.x, s.y + 6, { delay, mul: 1 - Math.min(0.25, n * 0.02), glow: pillarGlow(this.glowHex, dark, sig.solid) }, this.pieceClock, this.env));
      // (debris: none with reduced motion)
      for (let c = 0; c < (this.reduced ? 0 : budget.debris); c++) {
        const side = c % 2 ? 1 : -1;
        this.cc.add(L, chipPiece(SPRITES[look.debris], CHIP_TINT[p.e.element], s.x, s.y - 20, 1.4 + (c % 3) * 0.3, side * (36 + ((c * 37 + n * 23) % 70)), -(70 + ((c * 53 + n * 19) % 80)), 10 + ((c * 29) % 24),
          Math.round(Math.max(0, delay) + 40 + c * 25), this.pieceClock));
      }
    });
    // (the aftershocks, by the Eidolon's own spread)
    const fault = p.e.id === 'gorm' ? faultLine(mid, W, (mouth?.x ?? 0) < W / 2 ? 'left' : 'right') : undefined;
    for (const e of spreadShocks(sig.spread, budget.extras + (sig.spread === 'wave' ? 2 : 0), mid, W, H, sig, mouth, fault)) {
      L.append(fxEl(look.extra, e.x, e.y, { delay: e.delay * k, cls: `ecExtra${solid}`, mul: e.mul }));
    }
    // (what lingers on their ground, from the aftermath on)
    spots.slice(0, budget.linger).forEach((s, n) => {
      this.cc.under(L, fxPiece(look.after, s.x, s.y + 6, { delay: -n * 90, carrier: { kind: 'linger', delay: Math.round(span * 0.75 + n * 40) } }, this.pieceClock, this.env));
    });
    for (const lay of late) lay();
    // (the board shaken as the freeze lets go: the cinematic's layer with the board's picture, which the fight's own shake moves; Gorm's
    // is deep and long, Nivra's light)
    // (EIDOLON-BLENDER: the staged blow shakes harder)
    this.shakeBoard(p.stage ? { ...sig, shake: { amp: BLOW_FEEL.shake, ms: BLOW_FEEL.shakeMs } } : sig);
  }

  /** The cinematic's board layer shaken with the board's picture. */
  private shakeBoard(sig: StrikeLook['sig']): void {
    const L = this.board;
    // (OWNER-LIST D: the game's one switch, `SCREEN_SHAKE`)
    if (!screenShakes(this.reduced || !settings().shake)) return;
    L.style.setProperty('--shk', String(sig.shake.amp));
    L.style.setProperty('--shkMs', `${sig.shake.ms}ms`);
    L.classList.remove('shake');
    void L.offsetWidth;
    L.classList.add('shake');
  }

  /* ------------------------------------------------------------------ EIDOLON-BLENDER: the staged ground show */

  /** A staged Eidolon's show for this call: where its sigil lies (the tile nearest where its painting comes on), the board's scale, and
   *  the sigil itself laid on the ground under the fighters (where the board has ground layers and the sheet has loaded). */
  private stageFor(e: Eidolon, m: MomentTimes, ground: number): StageRun | null {
    const look = STAGED[e.id];
    const b = this.b;
    if (!look || !b) return null;
    const tiles: StageTile[] = [];
    for (let v = 0; v < b.board.d; v++)
      for (let u = 0; u < b.board.w; u++) {
        const at = this.opts.tile(u, v);
        if (at) tiles.push({ u, v, ...at });
      }
    const spot = sigilSpot(tiles, innerWidth, innerHeight, ground, look.from);
    // (the board's scale: two tiles side by side are half a tile's width apart on the page)
    const a = this.opts.tile(0, 0);
    const c = this.opts.tile(1, 0);
    const k = a && c && a.x !== c.x ? Math.abs(c.x - a.x) / (TW / 2) : 1;
    const run: StageRun = { look, m, t: 0, spot, k, sigil: null, glow: null, pillar: false, scorch: [], plan: [], cracks: [], blowAt: null, mid: null, embers: false, shook: false };
    if (!spot) return run;
    const fx = this.opts.fx;
    const frames = groundFrames(look.sigil);
    const h0 = tileAt(b.board, spot.u, spot.v)?.h ?? 0;
    if (fx && frames && fx.groundAt(spot.u, spot.v)) {
      const under: GroundTile[] = [];
      for (let du = -3; du <= 3; du++)
        for (let dv = -3; dv <= 3; dv++) {
          const t = tileAt(b.board, spot.u + du, spot.v + dv);
          if (!t) continue;
          const [x, y] = tileTop(spot.u + du, spot.v + dv, t.h);
          under.push({ depth: tileDepth(spot.u + du, spot.v + dv), x, y, h: t.h });
        }
      const [x, y] = tileTop(spot.u, spot.v, h0);
      run.sigil = new GroundSheet(look.sigil, frames, under, x, y, h0, (d) => fx.groundRow(d));
      run.sigil.show(0, 0);
    }
    // (its light on the page: the sigil lies under the call's dim, so the glow is put back over it)
    const glow = el('i', 'ecSigil');
    glow.style.left = `${Math.round(spot.x)}px`;
    glow.style.top = `${Math.round(spot.y)}px`;
    glow.style.width = `${Math.round(look.sigil.fw * stageScale(k) * 1.25)}px`;
    this.board.append(glow);
    run.glow = glow;
    return run;
  }

  /** Move a staged show to its clock: the sigil's frame and light, the pillar going up, the scorched ground cooling; dropped when all of
   *  it has gone. */
  private stepStage(run: StageRun): void {
    const { look, m, t } = run;
    const f = sigilFrame(look, m, t, this.reduced);
    if (run.sigil) {
      if (f) run.sigil.show(f.frame, f.alpha);
      else run.sigil.destroy();
    }
    if (run.glow) {
      const s = look.sigil;
      const lit = !f ? 0 : f.frame < s.draw ? (f.frame + 1) / s.draw : f.frame < s.draw + s.glow ? 1 : 1 - (f.frame - s.draw - s.glow + 1) / s.cool;
      run.glow.style.opacity = (lit * (f?.alpha ?? 0)).toFixed(2);
    }
    // (the pillar: once, as the painting is about to show; a skip that lands after it leaves it out)
    const p = this.p;
    if (!run.pillar && run.spot && p && p.stage === run && t >= pillarAt(m)) {
      run.pillar = true;
      const ms = pillarMs(look, m);
      const late = t - pillarAt(m);
      if (late < ms * 0.6) {
        const sc = stageScale(run.k);
        this.cc.add(this.board, ...stagePieces(look.pillar, run.spot.x, run.spot.y + 6, sc, { ms, delay: -late }, this.glowHex, this.pieceClock, this.env));
        // (the ground bursts under it)
        this.layCracks(run, run.spot.u, run.spot.v);
        // (flames at its foot, in front of the painting, so the hound comes out of the fire and not from before it)
        if (!this.reduced) {
          for (const dx of [-0.9, 0, 0.9]) this.cc.add(this.front, ...stagePieces(look.fire, run.spot.x + dx * 30 * run.k, run.spot.y + 10 + Math.abs(dx) * 4, sc, { delay: 60 + Math.abs(dx) * 90 - late, mul: 0.7, flip: dx < 0 }, this.glowHex, this.pieceClock, this.env));
        }
        if (!this.reduced && settings().shake) this.opts.fx?.rumble(0.55);
      }
    }
    // (the broken ground: open in a rush, then cooling and dark)
    let live = false;
    for (const c of run.cracks) {
      if (c.sheet.destroyed) continue;
      const i = cracksFrame(look, t - c.at, this.reduced);
      if (i < 0) c.sheet.destroy();
      else {
        c.sheet.show(i);
        live = true;
      }
    }
    // (embers begin to fall as the wall of fire burns, and fall on into the fight)
    if (!run.embers && run.blowAt !== null && run.mid && p && p.stage === run && t >= run.blowAt + 420 && !this.reduced) {
      run.embers = true;
      const sc = stageScale(run.k);
      const n = saverOn() ? 1 : 3;
      for (let i = 0; i < n; i++) {
        const dx = n === 1 ? 0 : (i - 1) * 0.34;
        this.cc.add(this.board, ...stagePieces(look.embers, run.mid.x + dx * innerWidth, run.mid.y + 30, sc, { loop: true, delay: i * 130, ms: look.embers.ms + i * 170, mul: 1.15, flip: i === 1, kind: 'embers' }, this.glowHex, this.pieceClock, this.env));
      }
    }
    // (an aftershock as the aftermath begins: the ground heaves once more under the foes, from the far tiles back to the near)
    if (look.aftershock && !run.shook && run.blowAt !== null && p && p.stage === run && t >= m.AFTER && !this.reduced) {
      run.shook = true;
      const sc = stageScale(run.k);
      const order = [...run.plan].sort((a, c) => c.delay - a.delay);
      order.forEach((tl, i) => {
        this.cc.add(this.board, ...stagePieces(look.fire, tl.x, tl.y + 5, sc, { delay: i * 55, mul: tl.foe ? 1.05 : 0.8, flip: (tl.u + tl.v) % 2 === 0 }, this.glowHex, this.pieceClock, this.env));
      });
      const far = order[0];
      if (far) this.layCracks(run, far.u, far.v);
      if (settings().shake) this.opts.fx?.rumble(0.6);
    }
    for (const c of run.scorch) {
      if (c.sp.destroyed) continue;
      const i = scorchFrame(look, t - c.at, this.reduced);
      const waiting = t < c.at;
      if (i < 0 && !waiting) {
        c.sp.destroy();
        continue;
      }
      live = true;
      c.sp.visible = !waiting;
      const frames = groundFrames(look.scorch);
      if (!waiting && frames) c.sp.texture = frames[i];
    }
    if (!live && t >= sigilEnd(m) && this.stageRun === run && !this.p) this.dropStage();
  }

  /** Take a staged show's pieces off the board. */
  private dropStage(): void {
    const run = this.stageRun;
    this.stageRun = null;
    if (!run) return;
    run.sigil?.destroy();
    for (const c of run.cracks) c.sheet.destroy();
    run.cracks = [];
    for (const c of run.scorch) if (!c.sp.destroyed) c.sp.destroy();
    run.scorch = [];
    run.glow?.remove();
  }

  /** The staged lead-in, as the build-up begins: fire crosses the foes' ground tile by tile from the hound's jaws, thin licking flames on
   *  every foe's tile and a few round them, the last catching just before the blow, so the painted walls of fire rise out of ground
   *  already burning (they are laid after these, and so stand over them). */
  private stagedLead(p: Playing, run: StageRun, mouth: { x: number; y: number } | null, left: number): void {
    const b = this.b;
    if (!b) return;
    const { look } = run;
    const sc = stageScale(run.k);
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive).map((u) => ({ u: u.u, v: u.v }));
    run.plan = wavePlan(foes, (u, v) => this.opts.tile(u, v), mouth, stageBudget(saverOn(), !p.m.BARS));
    const span = Math.max(0, left - 170);
    // (the farther tiles first, so a nearer tile's fire stands in front of a farther one's)
    // (a longer call: the ground under the foes breaks once already, ahead of the blow)
    if (look.front && run.plan.length && !this.reduced) {
      const mid = this.foeMid();
      const near = run.plan.reduce((a, t) => (Math.hypot(t.x - mid.x, (t.y - mid.y) * 2) < Math.hypot(a.x - mid.x, (a.y - mid.y) * 2) ? t : a));
      this.layCracks(run, near.u, near.v);
      if (settings().shake) this.opts.fx?.rumble(0.35);
    }
    for (const t of [...run.plan].sort((a, c) => a.y - c.y)) {
      const delay = (t.delay / WAVE_MS) * span;
      const odd = (t.u * 7 + t.v * 13) % 2 === 1;
      // (each burns on through the blow and dies under the walls)
      this.cc.add(this.board, ...stagePieces(look.fire, t.x, t.y + 5, sc, { delay, ms: Math.max(look.fire.ms, left - delay + 520), mul: t.foe ? 0.95 : 0.7 + ((t.u * 5 + t.v * 3) % 3) * 0.08, flip: odd }, this.glowHex, this.pieceClock, this.env));
    }
  }

  /** Break the ground open round tile (u, v): the cracks' sheet laid on the tiles' ground there, under the fighters, by their heights. */
  private layCracks(run: StageRun, u: number, v: number): void {
    const b = this.b;
    const fx = this.opts.fx;
    const frames = groundFrames(run.look.cracks);
    const t0 = b ? tileAt(b.board, u, v) : null;
    if (!b || !fx || !frames || !t0 || !fx.groundAt(u, v)) return;
    const under: GroundTile[] = [];
    for (let du = -4; du <= 4; du++)
      for (let dv = -4; dv <= 4; dv++) {
        const t = tileAt(b.board, u + du, v + dv);
        if (!t) continue;
        const [x, y] = tileTop(u + du, v + dv, t.h);
        under.push({ depth: tileDepth(u + du, v + dv), x, y, h: t.h });
      }
    const [x, y] = tileTop(u, v, t0.h);
    const sheet = new GroundSheet(run.look.cracks, frames, under, x, y, t0.h, (d) => fx.groundRow(d));
    sheet.show(0);
    run.cracks.push({ sheet, at: run.t });
  }

  /** The staged blow's ground, laid before the painted strike: the ground the fire crossed is left scorched and the ground under the
   *  foes' middle breaks open and glows (both on the tiles' own ground, under the fighters), and heavy smoke rolls up along the wall as
   *  it burns down. `k` scales the times for a short call. */
  private stagedStrike(run: StageRun, k: number, mid: { x: number; y: number }): void {
    const b = this.b;
    if (!b) return;
    const { look } = run;
    const sc = stageScale(run.k);
    const fx = this.opts.fx;
    run.blowAt = run.t;
    run.mid = mid;
    const scorch = groundFrames(look.scorch);
    let near: WaveTile | null = null;
    for (const t of run.plan) {
      const odd = (t.u * 7 + t.v * 13) % 2 === 1;
      if (!near || Math.hypot(t.x - mid.x, (t.y - mid.y) * 2) < Math.hypot(near.x - mid.x, (near.y - mid.y) * 2)) near = t;
      const tile = tileAt(b.board, t.u, t.v);
      const layer = fx?.groundAt(t.u, t.v);
      if (scorch && tile && layer) {
        const [x, y] = tileTop(t.u, t.v, tile.h);
        const sp = groundDecal(look.scorch, scorch, layer, x, y, odd);
        sp.visible = false;
        run.scorch.push({ sp, at: run.t + t.delay * 0.4 * k });
      }
    }
    if (near) this.layCracks(run, near.u, near.v);
    if (this.reduced) return;
    const smokes = stageBudget(saverOn(), !run.m.BARS).smokes;
    SMOKE_SPOTS.slice(0, smokes).forEach((dx, i) => {
      this.cc.add(this.board, ...stagePieces(look.smoke, mid.x + dx * innerWidth, mid.y + 6 + (i % 2) * 8, sc, { delay: (STRIKE_FX_SPAN * 0.75 + i * 150) * k, mul: 1.35 - (i % 3) * 0.12, flip: i % 2 === 1, kind: 'smoke' }, this.glowHex, this.pieceClock, this.env));
    });
  }

  /** The staged blow itself, laid just under the painted strike: a white-hot core (already blown out in the frozen frame) that throws a wall
   *  of fire wider than the screen, with its glow under it. */
  private stagedBlow(run: StageRun, mid: { x: number; y: number }): void {
    this.cc.add(this.board, ...stagePieces(run.look.explosion, mid.x, mid.y + 16, stageScale(run.k), { delay: -BLOW.lead, mul: BLOW.mul }, this.glowHex, this.pieceClock, this.env));
  }

  /** A later beat's detonation: the same explosion, smaller, to one side of the first, with a thud. */
  private stagedDetonation(run: StageRun, i: number): void {
    const d = DETONATIONS[i - 1];
    if (!d || !run.mid) return;
    const x = Math.max(innerWidth * 0.12, Math.min(innerWidth * 0.88, run.mid.x + d.dx * innerWidth));
    this.cc.add(this.board, ...stagePieces(run.look.explosion, x, run.mid.y + 14 + d.dy * innerHeight, stageScale(run.k), { delay: -60, ms: run.look.explosion.ms * 0.85, mul: d.mul, flip: i % 2 === 1 }, this.glowHex, this.pieceClock, this.env));
    if (!this.reduced && settings().shake) this.opts.fx?.rumble(0.7);
  }

  /** EIDOLON-FX, each one's own layers (`docs/notes/eidolon-fx.md`, "each one's signature"): Askel's wave of fire along the rows and the
   *  firestorm column; Nivra's frost creeping tile by tile and the mist; Aurelan's dome and rays; Voltara's chain arc; Gorm's fault line,
   *  falling boulders and dust; Vaelkhar's dimmed screen and the maw that swallows the foes' half. */
  private signature(
    _p: Playing,
    look: StrikeLook,
    mid: { x: number; y: number },
    mouth: { x: number; y: number } | null,
    spots: readonly { x: number; y: number }[],
    c: { W: number; H: number; k: number; put: <T extends HTMLElement>(d: T, x: number, y: number, w?: number, h?: number) => T; timed: <T extends HTMLElement>(d: T, delay: number, ms?: number) => T; saver: boolean; late: (() => void)[] },
  ): void {
    const L = this.board;
    const { W, H, k, put, timed, saver, late } = c;
    const sig = look.sig;
    const dark = _p.e.element === 'dark';
    // (the painted pillar again at another size (the firestorm, the wave's flames, the fault's spikes), with the pillar's glow)
    const pillarOf = (st: FxStrip, x: number, y: number, o: { delay: number; mul?: number; base?: number }, solid: boolean) =>
      this.cc.add(L, fxPiece(st, x, y, { ...o, glow: pillarGlow(this.glowHex, dark, solid) }, this.pieceClock, this.env));
    switch (sig.special) {
      case 'wave': {
        // the firestorm column, rising on their middle after the wave has passed, then the smoulder (the aftermath)
        pillarOf({ ...look.pillar, scale: 3.6, ms: 1300 }, mid.x, mid.y + 24, { delay: 520 * k, base: 0.95 }, false);
        const fromRight = (mouth?.x ?? 0) >= W / 2;
        for (let i = 0; i < (saver ? 4 : 7); i++) {
          const t = i / (saver ? 3 : 6);
          const x = W * (fromRight ? 0.95 - 0.9 * t : 0.05 + 0.9 * t);
          pillarOf({ ...look.pillar, scale: 1.25, ms: 900 }, x, mid.y + 14 + (i % 2) * 12, { delay: (30 + i * 55) * k }, false);
        }
        break;
      }
      case 'frost': {
        // frost spreading over the ground tile by tile from the foes' middle outward, the mist rising off it
        const cells = saver ? 6 : 14;
        for (let i = 0; i < cells; i++) {
          const ring = 1 + Math.floor(i / 5);
          const a = i * 2.39996;
          this.cc.under(L, fxPiece({ ...look.after, ms: 620 }, mid.x + Math.cos(a) * W * 0.11 * ring, mid.y + 12 + Math.sin(a) * H * 0.045 * ring,
            { delay: -i * 70, carrier: { kind: 'hold', delay: Math.round((40 + i * 42) * k), ms: Math.round(1500 + (sig.burstAt - 40 - i * 42)) } }, this.pieceClock, this.env));
        }
        for (let i = 0; i < (saver ? 2 : 5); i++) {
          const mist = put(el('i', 'ecMist'), mid.x + (i - 2) * W * 0.2, mid.y + 20 - (i % 2) * H * 0.04, W * 0.55, W * 0.28);
          timed(mist, 500 + i * 160, 2600);
          L.append(mist);
        }
        break;
      }
      case 'dome': {
        // a single dome of radiant light swelling over their half, its rays turning, once the lances have fallen
        const rays = put(el('i', 'ecRays'), mid.x, mid.y, W * 1.6, W * 1.6);
        timed(rays, sig.burstAt - 60);
        L.append(rays);
        const dome = put(el('i', 'ecDome'), mid.x, mid.y + 10, W * 1.25, W * 0.7);
        timed(dome, sig.burstAt - 60);
        L.append(dome);
        break;
      }
      case 'arc': {
        // the chain arc leaping foe to foe from the sky, jagged, drawn in quick steps, each hop flickering once
        const foes = spots.map((s) => ({ x: s.x, y: s.y }));
        const rank = pillarOrder('chain', foes, mid, mouth);
        const path: { x: number; y: number }[] = [{ x: foes[rank[0]]?.x ?? mid.x, y: -10 }, ...rank.map((i) => foes[i])];
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'ecArc');
        svg.setAttribute('width', String(W));
        svg.setAttribute('height', String(H));
        for (let i = 1; i < path.length; i++) {
          const pts = jagged(path[i - 1], { x: path[i].x, y: path[i].y - 18 }, i === 1 ? 7 : 4, i === 1 ? 26 : 18, i);
          const d = pts.map((q, j) => `${j ? 'L' : 'M'}${Math.round(q.x)} ${Math.round(q.y)}`).join('');
          for (const [cls, w] of [['glow', 9], ['core', 3]] as const) {
            const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path');
            pa.setAttribute('d', d);
            pa.setAttribute('class', `arc-${cls}`);
            pa.setAttribute('stroke-width', String(w));
            pa.setAttribute('pathLength', '1');
            pa.style.animationDelay = `${Math.round((i - 1) * sig.stagger * 1.4 * k)}ms`;
            svg.append(pa);
          }
        }
        L.append(svg);
        break;
      }
      case 'fault': {
        // the crack racing across the ground from the hammer, spikes of rock along it, boulders dropping, the dust cloud swelling
        const from = (mouth?.x ?? 0) < W / 2 ? 'left' : 'right';
        const line = faultLine(mid, W, from);
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'ecCrack');
        svg.setAttribute('width', String(W));
        svg.setAttribute('height', String(H));
        const d = line.map((q, j) => `${j ? 'L' : 'M'}${Math.round(q.x)} ${Math.round(q.y)}`).join('');
        for (const [cls, w] of [['edge', 16], ['dark', 8]] as const) {
          const pa = document.createElementNS('http://www.w3.org/2000/svg', 'path');
          pa.setAttribute('d', d);
          pa.setAttribute('class', `crack-${cls}`);
          pa.setAttribute('stroke-width', String(w));
          pa.setAttribute('pathLength', '1');
          pa.style.animationDelay = `${Math.round(-30 * k)}ms`;
          svg.append(pa);
        }
        L.prepend(svg);
        const spikes = saver ? 4 : 8;
        for (let i = 0; i < spikes; i++) {
          const q = line[Math.min(line.length - 1, Math.round(((i + 0.5) / spikes) * (line.length - 1)))];
          const x = Math.max(W * 0.05, Math.min(W * 0.95, q.x));
          pillarOf({ ...look.pillar, scale: 1.3, ms: 1000 }, x, q.y + 12, { delay: (90 + i * 105) * k, mul: 0.8 + (i % 3) * 0.2 }, true);
        }
        // (boulders: none with reduced motion)
        const rocks = this.reduced ? 0 : saver ? 3 : 7;
        for (let i = 0; i < rocks; i++) {
          this.cc.add(L, boulderPiece(SPRITES.sand, W * (0.12 + 0.76 * ((i * 0.618) % 1)), mid.y + (((i * 41) % 7) - 3) * H * 0.03, 1.7 + (i % 3) * 0.4, Math.round(H * 0.45), Math.round((330 + i * 120) * k), this.pieceClock));
        }
        for (let i = 0; i < (saver ? 3 : 6); i++) {
          const dust = put(el('i', 'ecDust'), mid.x + (i - 2.5) * W * 0.17, mid.y + 22 - (i % 3) * H * 0.03, W * 0.5, W * 0.34);
          timed(dust, 380 + i * 110, 2200);
          L.append(dust);
        }
        break;
      }
      case 'void': {
        // the screen dims, violet-black fire pours in and a maw swallows the foes' half, imploding; embers of violet after
        const wash = el('i', 'ecVoidWash');
        wash.style.setProperty('--dimA', String(sig.dim));
        L.prepend(wash);
        const maw = put(el('i', 'ecMaw'), mid.x, mid.y, W * 1.5, W * 0.8);
        timed(maw, 0, 1300);
        L.append(maw);
        for (let i = 0; i < (saver ? 2 : 5); i++) {
          const a = i * 1.7 + 0.4;
          const stream = put(el('i', 'ecPour'), mid.x + Math.cos(a) * W * 0.5, mid.y + Math.sin(a) * H * 0.2, W * 0.5, W * 0.14);
          stream.style.setProperty('--tx', `${Math.round(-Math.cos(a) * W * 0.5)}px`);
          stream.style.setProperty('--ty', `${Math.round(-Math.sin(a) * H * 0.2)}px`);
          stream.style.rotate = `${Math.atan2(-Math.sin(a) * H * 0.2, -Math.cos(a) * W * 0.5)}rad`;
          timed(stream, 40 + i * 80, 760);
          L.append(stream);
        }
        // (embers: none with reduced motion; laid after the pillars, over them)
        late.push(() => {
          for (let i = 0; i < (this.reduced ? 0 : saver ? 3 : 8); i++) {
            this.cc.add(L, emberPiece(SPRITES.embers, mid.x + (((i * 61) % 9) - 4) * W * 0.09, mid.y + 10 + (i % 3) * 10, -Math.round(H * (0.1 + (i % 4) * 0.04)), Math.round((900 + i * 90) * k), 1800, this.pieceClock));
          }
        });
        break;
      }
    }
  }

  /** A tap skips to the strike: the pass is cut, the source flares a moment and the strike lands; once it has, the rest is cut. */
  /** EIDOLON-EPIC: a hit of the new call lands: the freeze (the call and its pieces stand still), the show's own weight (its shake, only
   *  on the big impacts), a soft flash of the element (none with reduced motion). */
  private epicBeat(p: Playing, i: number): void {
    p.epic?.hit(i);
    // (a later hit: the page lets one tick through for it, the show playing on; the hit's events hold the fight again)
    if (i > 0 && p.struckDone && this.b?.eidolon?.next?.length) p.releasing = true;
    if (i === 0) {
      this.opts.fx?.hitStop(p.m.HIT_STOP);
      if (!this.reduced && settings().shake) p.stopLeft = p.m.HIT_STOP;
    }
    const f = this.layer.querySelector('.ecFlash');
    if (f && !this.reduced && i === 0) {
      const g = f.cloneNode() as HTMLElement;
      g.style.setProperty('--flashA', '0.32');
      g.style.setProperty('--flashC', LOOKS[p.e.element].glow);
      f.replaceWith(g);
    }
  }

  /** EIDOLON-EPIC: the aim of the call blown last (`aimFor`). */
  private aim: EidolonAim | undefined;
  /** EIDOLON-EPIC: where a shaped strike is aimed from, from the screen: Askel stands on the side of the screen with more room beside
   *  the foes' middle, a fifth of the way in, on their row, and blasts across them; that point is turned back into the board's tiles (the
   *  ground there laid along the board's two axes), so the sim's cone is the one the player sees. None for the others. */
  private aimFor(e: Eidolon): EidolonAim | undefined {
    const b = this.b;
    if (!b) return undefined;
    const foes = b.units.filter((u) => u.side === 'foe' && u.alive);
    if (!foes.length) return undefined;
    // (Aurelan's column and Nivra's slap fall on the foe nearest the middle of the screen, so the camera can hold them whole)
    if (e.id === 'aurelan' || e.id === 'nivra') {
      const mid = { x: innerWidth / 2, y: innerHeight * 0.4 };
      let best: (typeof foes)[number] | null = null;
      let bd = Infinity;
      for (const f of [...foes].sort((x, y) => x.id - y.id)) {
        const p = this.pageOf(f.u, f.v);
        if (!p) continue;
        const d = Math.hypot(p.x - mid.x, (p.y - mid.y) * 0.6);
        if (d < bd - 1e-6) {
          bd = d;
          best = f;
        }
      }
      return best ? keptAim({ u: best.u, v: best.v, dir: 0 }) : undefined;
    }
    if (e.id !== 'askel') return undefined;
    const mid = foeMiddle(foes, b);
    const M = this.pageOf(mid.u, mid.v);
    const U = this.pageOf(mid.u + 1, mid.v);
    const V = this.pageOf(mid.u, mid.v + 1);
    if (!M || !U || !V) return undefined;
    const sx = M.x < innerWidth / 2 ? innerWidth * 0.8 : innerWidth * 0.2;
    const sy = M.y + innerHeight * 0.02;
    const a = { x: U.x - M.x, y: U.y - M.y };
    const c = { x: V.x - M.x, y: V.y - M.y };
    const det = a.x * c.y - a.y * c.x;
    if (Math.abs(det) < 1e-6) return undefined;
    const du = ((sx - M.x) * c.y - (sy - M.y) * c.x) / det;
    const dv = (a.x * (sy - M.y) - a.y * (sx - M.x)) / det;
    return keptAim({ u: mid.u + du, v: mid.v + dv, dir: Math.atan2(-dv, -du) });
  }

  /** EIDOLON-EPIC: the show playing, or its ground still cooling under the fight after its call. */
  private epicRun: EpicRun | null = null;
  private dropEpic(): void {
    this.epicRun?.drop();
    this.epicRun = null;
  }

  /** A point of the board's ground (tiles, fractional, may lie off the board) on the page as the picture stands unframed: laid along the
   *  board's own two axes from three tiles' places (the ground's heights are left out: the shows stand on the ground line). */
  private pageOf(u: number, v: number): { x: number; y: number } | null {
    const g = this.opts.ground?.(u, v);
    if (g) return this.unframed(g);
    const o = this.opts.tile(0, 0);
    const a = this.opts.tile(1, 0);
    const c = this.opts.tile(0, 1);
    if (!o || !a || !c) return null;
    const O = this.unframed(o);
    const A = this.unframed(a);
    const C = this.unframed(c);
    return { x: O.x + u * (A.x - O.x) + v * (C.x - O.x), y: O.y + u * (A.y - O.y) + v * (C.y - O.y) };
  }
  /** The board's scale on the page (screen px to one of its own): two tiles side by side are half a tile's width apart. */
  private boardK(): number {
    const a = this.opts.tile(0, 0);
    const c = this.opts.tile(1, 0);
    return a && c && a.x !== c.x ? Math.abs(c.x - a.x) / (TW / 2) : 1;
  }

  private skip(): void {
    const p = this.p;
    if (!p) return;
    if (!p.struckDone) {
      p.filmOff = true;
      // (a film's strike lands at once: there is nothing on the board to wait for but the dark)
      p.t = p.asFilm ? Math.max(p.t, p.m.STRIKE) : skipTarget(p.m, p.t);
      this.frame(0);
      return;
    }
    p.t = p.m.RESUME;
    this.frame(0);
    // (FIX-RUNS: the layer takes the finger's next taps, a moment more, as it fades: `TAP_ON_MS`)
    this.layer.classList.add('tapOn');
    setTimeout(() => this.layer.classList.remove('tapOn'), TAP_ON_MS);
  }

  /** The camera on the board's picture: a scale about a point (the board's middle when none), eased over `ms` (0: a cut). Held still with
   *  reduced motion. */
  private frameBoard(zoom: number, at: { x: number; y: number } | null, ms: number): void {
    this.applyFrame(zoomAboutPt(this.unframed(at ?? this.boardMid()), zoom), ms, true);
  }

  /** ULT-CAMERA: the board's picture's own place on the page before any frame (it fills the screen, so this is the page's corner unless a
   *  browser bar has moved it). */
  private stageAt0: { x: number; y: number } | null = null;

  /** A point on the page as the picture is framed now (what `anchor` and `tile` give while a frame is on, even part-way through an ease),
   *  back to where it lies on the unframed page: the frames are worked out there. */
  private unframed(p: { x: number; y: number }): { x: number; y: number } {
    const c = this.opts.stage?.();
    const o = this.stageAt0;
    if (!c || !o || !c.offsetWidth) return p;
    const r = c.getBoundingClientRect();
    const z = r.width / c.offsetWidth;
    return { x: (p.x - (r.left - o.x * z)) / z, y: (p.y - (r.top - o.y * z)) / z };
  }

  /** Put a frame on the board's picture and on the cinematic's own board layer (so the trail and the runs stay on their tiles), eased over
   *  `ms` (0: a cut); `snappy` for a zoom, gentle for a travel. Held still with reduced motion. */
  private applyFrame(f: { zoom: number; tx: number; ty: number }, ms: number, snappy = false): void {
    const c = this.opts.stage?.();
    if (!c) return;
    const d = this.board;
    this.stageAt0 ??= (() => {
      const r = c.getBoundingClientRect();
      return { x: r.left, y: r.top };
    })();
    const o = this.stageAt0;
    const none = this.reduced || (f.zoom === 1 && f.tx === 0 && f.ty === 0);
    const ease = this.reduced ? '' : !ms ? 'none' : none ? `transform ${ms}ms ease-out` : snappy ? `transform ${ms}ms cubic-bezier(.2,.8,.3,1)` : `transform ${ms}ms cubic-bezier(.45,0,.25,1)`;
    for (const x of [c, d]) {
      x.style.transformOrigin = '0 0';
      x.style.transition = ease;
    }
    // (the picture's own corner may not be the page's: the same frame about the page's top-left, in its own terms)
    c.style.transform = none ? '' : `translate(${(f.tx + o.x * (f.zoom - 1)).toFixed(1)}px, ${(f.ty + o.y * (f.zoom - 1)).toFixed(1)}px) scale(${f.zoom.toFixed(4)})`;
    d.style.transform = none ? '' : `translate(${f.tx.toFixed(1)}px, ${f.ty.toFixed(1)}px) scale(${f.zoom.toFixed(4)})`;
  }

  /** A frame a little closer (`k` times) about a point of the framed page, kept where it is. */
  private snapOnto(f: { zoom: number; tx: number; ty: number }, at: { x: number; y: number }, k: number): { zoom: number; tx: number; ty: number } {
    const p = this.unframed(at);
    const zoom = f.zoom * k;
    const here = { x: p.x * f.zoom + f.tx, y: p.y * f.zoom + f.ty };
    const clamp = (t: number, size: number) => Math.min(0, Math.max(size * (1 - zoom), t));
    return { zoom, tx: clamp(here.x - p.x * zoom, innerWidth), ty: clamp(here.y - p.y * zoom, innerHeight) };
  }

  /** ULT-CAMERA (`ultCameraRules.ts`): the frame for a shot of the call. In full: the summoning is seen as it was (the horn, the pass,
   *  the sprite coming on); then through the build-up the camera travels to the foes' side, timed to arrive just before the strike, frames
   *  the struck there (a strike wider than the screen about its middle) and holds through the aftermath. The short call keeps its
   *  plain shots. */
  private frameShot(p: Playing, shot: Shot, ms?: number): void {
    const full = p.m.BARS && !this.reduced;
    // (EIDOLON-EPIC: from the moment the painting has gone the camera frames the whole show, the creature's ground and the foes' together,
    // travelling there as it comes on and holding until the fight runs again)
    if (p.epic && shot !== 'horn' && shot !== 'pass' && shot !== 'resume') {
      if (this.reduced) return;
      // (EIDOLON-EPIC 3: as Vaelkhar's dark lifts, the camera eases back to the fight's own view, so the picture's edge never shows in the day)
      if (p.e.id === 'vaelkhar' && shot === 'after') return this.applyFrame({ zoom: 1, tx: 0, ty: 0 }, ms ?? 1300);
      const travel = !p.strikeFrame;
      if (travel) this.cc.cover((p.strikeFrame = this.epicFrame(p)));
      return this.applyFrame(p.strikeFrame!, ms ?? (travel ? 700 : 300), !travel);
    }
    // (ASKEL-SHADOW-CALL: under the film, and in the blow after it, whose camera is its own: `render/blowView.ts`)
    if (p.asFilm) return;
    if (full && (shot === 'build' || shot === 'strike' || shot === 'after')) {
      const travel = shot === 'build' && !p.strikeFrame;
      p.strikeFrame ??= this.strikeFrame(!!p.stage);
      return this.applyFrame(p.strikeFrame, ms ?? (travel ? Math.max(240, p.m.STRIKE - p.t - ULT_CAM.LEAD_MS) : 300), !travel);
    }
    this.frameBoard(BOARD_ZOOM[shot], null, ms ?? (shot === 'build' ? Math.max(200, p.m.STRIKE - p.m.BUILD) : 400));
  }

  /** EIDOLON-EPIC: the frame of a new call's show: the foes and the ground the creature comes on to (the side the strike's shape gives:
   *  Askel's apex), with room over them for the creature and the effects, in the middle of the room the player sees. */
  private epicFrame(p: Playing): { zoom: number; tx: number; ty: number } {
    const b = this.b;
    // (EIDOLON-EPIC 3: Vaelkhar pulls out over the whole battlefield, heroes and foes, its far edge brought down for his head behind it)
    if (p.e.id === 'vaelkhar' && b) return vaelkharFrame(b.units.filter((u) => u.alive).map((u) => this.pageOf(u.u, u.v)).filter((x): x is { x: number; y: number } => !!x), innerWidth, innerHeight);
    // (DUCHESS-EIDOLON: she runs from the heroes' side through the whole board: the fight's own view, which shows both)
    if (p.e.id === 'duchess') return { zoom: 1, tx: 0, ty: 0 };
    const pts = (b?.units.filter((u) => u.side === 'foe' && u.alive) ?? []).map((u) => this.pageOf(u.u, u.v)).filter((x): x is { x: number; y: number } => !!x);
    const shape = b ? strikeShape(b, p.e.id, this.aim) : null;
    const apex = shape?.apex && this.pageOf(shape.apex.u, shape.apex.v);
    if (apex) pts.push({ x: Math.max(innerWidth * 0.1, Math.min(innerWidth * 0.9, apex.x)), y: apex.y });
    // (and where the creature stands: Aurelan's take-off and landing, Nivra's coil; its head too, a figure's height up)
    const c = shape && (shape.centre ?? shape.mid);
    const at = c && this.pageOf(c.u, c.v);
    if (at) {
      const st = standPoints(p.e.id, at, innerWidth, innerHeight);
      for (const q of st.pts) pts.push(q, { x: q.x, y: q.y - st.size * 0.8 });
    }
    if (!pts.length) return this.strikeFrame(true);
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    // (a strike with a centre (Aurelan's column, Nivra's slap) is framed on it; the rest on the middle of all they cover)
    const mid = at && (p.e.id === 'aurelan' || p.e.id === 'nivra') ? { x: at.x, y: (Math.min(...ys) + Math.max(...ys)) / 2 } : { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 };
    const box = { w: Math.max(innerWidth * 0.95, Math.max(...xs) - Math.min(...xs) + innerWidth * 0.3), h: Math.max(...ys) - Math.min(...ys) + innerHeight * 0.22 };
    const safe = this.opts.safe?.() ?? { x0: 0, y0: innerHeight * 0.14, x1: innerWidth, y1: innerHeight * 0.66 };
    return pictureFrame({ x: mid.x, y: mid.y - innerHeight * 0.04 }, box, safe, innerWidth, innerHeight);
  }

  /** The strike's frame: the living foes' side of the board, brought to the middle of the room the player sees. An Eidolon's strike falls
   *  across the foes' whole side (its beats burst well beyond the foes themselves), so the frame is never tighter than most of the
   *  screen's width; a staged strike (`wide`: Askel's wall of fire) is wider than the screen, and is framed about its middle. */
  private strikeFrame(wide = false): { zoom: number; tx: number; ty: number } {
    const b = this.b;
    const pts = (b?.units.filter((u) => u.side === 'foe' && u.alive) ?? [])
      .map((u) => this.opts.tile(u.u, u.v))
      .filter((x): x is { x: number; y: number } => !!x)
      .map((x) => this.unframed(x));
    const mid = pts.length ? { x: pts.reduce((a, c) => a + c.x, 0) / pts.length, y: pts.reduce((a, c) => a + c.y, 0) / pts.length } : this.unframed(this.boardMid());
    const xs = pts.map((q) => q.x);
    const ys = pts.map((q) => q.y);
    // (room round them for the strike itself: its pillars and bursts stand well over the foes)
    const across = innerWidth * (wide ? 1.3 : 0.86);
    const box = pts.length ? { w: Math.max(across, Math.max(...xs) - Math.min(...xs) + 120), h: Math.max(...ys) - Math.min(...ys) + 190 } : { w: across, h: innerHeight * 0.4 };
    const safe = this.opts.safe?.() ?? { x0: 0, y0: innerHeight * 0.14, x1: innerWidth, y1: innerHeight * 0.66 };
    // (the strike stands over the foes: the frame is centred a little above their feet)
    return pictureFrame({ x: mid.x, y: mid.y - 30 }, box, safe, innerWidth, innerHeight);
  }

  private end(): void {
    const p = this.p;
    this.p = null;
    if (p) this.dropFilm(p);
    this.hud(false);
    // (FIX-RUNS: a call with no film never took the HUD away, so nothing had let go of what readied it to slide)
    document.body.classList.remove('eidSoon');
    duck(false, 'eidolon');
    const c = this.opts.stage?.();
    if (c) {
      for (const x of [c, this.board]) {
        x.style.transition = this.reduced ? '' : 'transform 600ms ease-out';
        x.style.transform = '';
      }
      setTimeout(() => {
        if (!this.p) c.style.transition = c.style.transformOrigin = '';
      }, 700);
    }
    // (the wash and the aftermath fade out over the board running again)
    this.layer.dataset.stage = 'out';
    this.outAt = this.pieceClock;
    const L = this.layer;
    setTimeout(() => {
      if (!this.p) {
        L.hidden = true;
        L.replaceChildren();
        this.cc.drop();
      }
    }, this.reduced ? 1100 : 1400);
    if (p && this.b) this.opts.cheer?.(this.b, reactionOf(p.e.element, p.calls));
  }

  /** A gain on the horn after a fight: the save's horn fills (HORN-QUIET: no horn shows it; the Pact Gallery tells how full it is). */
  gained(_amount: number): void {
    this.refresh(this.b);
  }

  /** For the screenshots: the cinematic's layer. */
  get root(): HTMLElement {
    return this.layer;
  }
  /** For the screenshots: the cinematic's clock. */
  get clock(): number {
    return this.p?.t ?? -1;
  }
}

export { eidolonFullName };
