// EIDOLON-EPIC (docs/notes/eidolon-epic.md): an Eidolon's new call on the page, once its painting has crossed the screen: the creature
// comes on and performs its attack, its Blender effects laid where the sim's shape of the strike falls (`sim/eidolonShapes.ts`). The
// rules and times are `eidolonEpicRules.ts`; this draws them as pieces on the call's canvases (`callCanvas.ts`, EIDOLON-SMOOTH 2: no
// element a strip, nothing laid out a frame) and the ground's scorch on the board's own ground (`render/groundSheet.ts`, under every
// fighter). It never changes the battle: the call lets the strike's ticks through (`eidolonCall.ts`).
//
// Until the painted motion strips land, the creature is its painting, moved and posed by code (`askelPose`).

import type { Battle } from './sim/battle';
import type { StrikeShape } from './sim/eidolonShapes';
import { SHAPE } from './sim/eidolonShapes';
import { coneGround } from './sim/eidolonShapes';
import { tileAt } from './sim/board';
import { holdImage, type CallCanvas, type Look } from './callCanvas';
import { stagePieces, stageScale, type CallEnv } from './callPieces';
import { scorchFrame, STAGED, type StagedLook } from './eidolonStage';
import { LEAVE_AFTER_MS, LEAVE_FADE_MS, CHAIN_SNAP, ICEFLOOR, iceFrame, aurelanEyes, eyeBurn, vaelkharFrame, chainReach, dragOf, hookChains, tearFrame, TEAR, CRUMBLE_MS, gormSpot, crackle, foeArcs, pylonPairs, PYLON_DROP, ringTiles, HOWL_FALL, HOWL_RISE, INHALE_HOLD, INHALE_TOP, swellOf, HOWL_MOUTH, ASKEL_HOWL, ASKEL_INHALE, INHALE_MOUTH, INHALE_THROAT, ASKEL_BLAST, ASKEL_MOUTH, stripBox, stripPoint, MOTIONS, motionAt, motionUrl, type MotionStrip, ASKEL, EPIC_GROUND, askelGeo, AURELAN, chainAt, charge, eyesOpen, headGeo, headOut, nightOf, VAELKHAR, GORM, gormGeo, gormPose, staffHead, tossOf, VOLTARA, voltaraPose, aurelanGeo, aurelanPose, figureSize, askelJet, askelPose, askelTrail, conePoints, EPIC_SHEETS, epicGlowUrl, epicUrl, epicTimes, NIVRA, nivraGeo, nivraPose, whiteOut, type AskelGeo, type EpicSheet, type P, type Pose as CreaturePose } from './eidolonEpicRules';
import { DUCHESS, DUCHESS_GOAT, duchessGeo, duchessHush, duchessPasses, duchessPose, motionsOf, type DuchessGeo } from './eidolonEpicRules';
import { groundDecal, groundFrames } from './render/groundSheet';
import { at as tileTop } from './render/iso';
import type { Fx } from './render/fx';
import type { Sprite as GroundSprite } from 'pixi.js';
import { play } from './render/sound';

/** What the call gives a show: its canvases and their clock, the board, where a tile's ground is on the page (unframed px, fractional
 *  tiles allowed), and how it is to play. */
export interface EpicEnv {
  cc: CallCanvas;
  host: HTMLElement;
  /** The call's own layer, over the whole screen and not framed (the white-out). */
  layer: HTMLElement;
  env: CallEnv;
  glow: string;
  b: Battle;
  fx?: Fx;
  /** A point of the board's ground (tiles, may be off the board) on the page, as the picture stands unframed. */
  page: (u: number, v: number) => P | null;
  /** The board's scale on the page (screen px to one of its own). */
  k: number;
  figure: string;
  reduced: boolean;
  saver: boolean;
  shake: boolean;
  /** The call's pace: 1 in full, `EPIC_SHORT` in the short one. */
  pace: number;
  /** A fighter thrown up by the blow (px over its ground), looks only. */
  toss?: (id: number, px: number) => void;
  /** EIDOLON-EPIC 3: the camera pushed in `k` times on a point of the show (page px, unframed) over `ms`; `k` 1 eases it back. */
  push?: (at: P, k: number, ms: number) => void;
}

/** A soft shadow under a creature (an ellipse, made once). */
let SHADOW: string | null = null;
function shadowUrl(): string {
  if (SHADOW) return SHADOW;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 40;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 20, 2, 64, 20, 62);
  r.addColorStop(0, 'rgba(0,0,0,0.55)');
  r.addColorStop(0.6, 'rgba(0,0,0,0.3)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.setTransform(1, 0, 0, 0.32, 0, 13.6);
  g.fillStyle = r;
  g.beginPath();
  g.arc(64, 20, 62, 0, Math.PI * 2);
  g.fill();
  SHADOW = c.toDataURL();
  return SHADOW;
}

/** A painting brought down once to the size it is drawn at (twice over, for a sharp screen), so no frame scales the whole of it down;
 *  the painting itself until it can be read. */
const SCALED = new Map<string, string>();
function scaledFigure(src: string, size: number): string {
  const key = `${src}|${size}`;
  const had = SCALED.get(key);
  if (had) return had;
  const img = holdImage(src);
  if (!img.complete || !img.naturalWidth) return src;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(size * 2);
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, c.width, c.height);
    const url = c.toDataURL('image/webp', 0.92);
    holdImage(url);
    SCALED.set(key, url);
    return url;
  } catch {
    return src;
  }
}

/** The share of the painting Vaelkhar's head and neck take, from its top (the rest is his body and wings, never shown). */
const HEAD_CROP = 0.62;
/** The Dragon King's head and neck alone: the top of his painting, fading into the dark below and at its sides, made once at its size. */
const HEADS = new Map<string, string>();
function headFigure(src: string, w: number): string {
  const key = `${src}|${w}`;
  const had = HEADS.get(key);
  if (had) return had;
  const img = holdImage(src);
  if (!img.complete || !img.naturalWidth) return src;
  try {
    const c = document.createElement('canvas');
    c.width = Math.round(w * 2);
    c.height = Math.round(w * 2 * HEAD_CROP);
    const g = c.getContext('2d')!;
    g.imageSmoothingQuality = 'high';
    g.drawImage(img, 0, 0, img.naturalWidth, img.naturalHeight * HEAD_CROP, 0, 0, c.width, c.height);
    g.globalCompositeOperation = 'destination-in';
    const down = g.createLinearGradient(0, 0, 0, c.height);
    down.addColorStop(0, 'rgba(0,0,0,1)');
    down.addColorStop(0.55, 'rgba(0,0,0,1)');
    down.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = down;
    g.fillRect(0, 0, c.width, c.height);
    const across = g.createLinearGradient(0, 0, c.width, 0);
    across.addColorStop(0, 'rgba(0,0,0,0)');
    across.addColorStop(0.2, 'rgba(0,0,0,1)');
    across.addColorStop(0.8, 'rgba(0,0,0,1)');
    across.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = across;
    g.fillRect(0, 0, c.width, c.height);
    const url = c.toDataURL('image/webp', 0.9);
    holdImage(url);
    HEADS.set(key, url);
    return url;
  } catch {
    return src;
  }
}

/** Bring a creature's painting down to the size the show will draw it at on this screen, ahead (as the Eidolon is warmed). */
export function warmFigure(src: string): string {
  // (the Dragon King shows only his head, at its own size)
  if (src.includes('vaelkhar')) headFigure(src, headGeo({ x: innerWidth / 2, y: innerHeight / 2 }, innerWidth, innerHeight).w);
  // (Duchess is drawn at the great beast's size)
  const size = src.includes('duchess') ? duchessGeo({ x: 0, y: 0 }, { x: 1, y: 0 }, innerWidth, innerHeight).great : figureSize(innerWidth, innerHeight);
  return scaledFigure(src, size);
}

/** EIDOLON-EPIC 2: his torrent drawn this much thicker than its sheet (its length kept): black fire reads as a stick at the sheet's own
 *  girth, where the violet did not. */
const TORRENT_GIRTH = 1.9;
const look = (s: EpicSheet, w: number, glow = false): Look => ({ src: glow ? epicGlowUrl(s) : epicUrl(s), cols: s.n, w: Math.round(w), h: Math.round((w * s.fh) / s.fw), ox: s.ox, oy: s.oy, ...(glow ? { bright: true } : { crisp: true }) });
const frameOf = (s: EpicSheet, ms: number): number => (s.loop ? Math.floor((((ms % s.ms) + s.ms) % s.ms) / (s.ms / s.n)) : Math.min(s.n - 1, Math.max(0, Math.floor(ms / (s.ms / s.n)))));

const easeInCubic = (x: number) => x * x * x;

/** EIDOLON-EPIC 3: Vaelkhar's dark, on a canvas of its own over the whole screen (not framed with the board, which pulls out and would
 *  leave the screen's edges bare): black, with a soft hole round each of his targets where the board's frame now puts it (`m`: its scale
 *  and shift), at a quarter of the screen's pixels. */
function paintDark(c: HTMLCanvasElement, holes: readonly P[], r: number, m: { z: number; x: number; y: number }): void {
  const q = 4;
  const w = Math.max(1, Math.round(innerWidth / q));
  const h = Math.max(1, Math.round(innerHeight / q));
  if (c.width !== w || c.height !== h) {
    c.width = w;
    c.height = h;
  }
  const g = c.getContext('2d')!;
  g.globalCompositeOperation = 'source-over';
  g.fillStyle = '#000';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'destination-out';
  for (const p of holes) {
    const x = (p.x * m.z + m.x) / q;
    const y = (p.y * m.z + m.y) / q;
    const rr = (r * m.z) / q;
    const gr = g.createRadialGradient(x, y, rr * 0.7, x, y, rr);
    gr.addColorStop(0, 'rgba(0,0,0,1)');
    gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr;
    g.beginPath();
    g.ellipse(x, y, rr, rr * 1.2, 0, 0, Math.PI * 2);
    g.fill();
  }
}

/** EIDOLON-EPIC 4: a chain's bite: a small violet-white flash (made once). */
let BITE: string | null = null;
function biteSheet(): string {
  if (BITE) return BITE;
  const c = document.createElement('canvas');
  c.width = c.height = 48;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(24, 24, 0.5, 24, 24, 24);
  gr.addColorStop(0, 'rgba(255,245,255,1)');
  gr.addColorStop(0.3, 'rgba(210,150,255,0.85)');
  gr.addColorStop(1, 'rgba(140,60,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 48, 48);
  g.strokeStyle = 'rgba(255,240,255,0.9)';
  g.lineWidth = 1.5;
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    g.beginPath();
    g.moveTo(24 + Math.cos(a) * 5, 24 + Math.sin(a) * 5);
    g.lineTo(24 + Math.cos(a) * 18, 24 + Math.sin(a) * 18);
    g.stroke();
  }
  BITE = c.toDataURL('image/png');
  holdImage(BITE);
  return BITE;
}

/** EIDOLON-EPIC 4: a streak of light left behind a body shooting up: bright at its top, fading down (made once). */
let STREAK: string | null = null;
function streakSheet(): string {
  if (STREAK) return STREAK;
  const c = document.createElement('canvas');
  c.width = 8;
  c.height = 128;
  const g = c.getContext('2d')!;
  const gr = g.createLinearGradient(0, 0, 0, 128);
  gr.addColorStop(0, 'rgba(230,250,255,0.95)');
  gr.addColorStop(0.4, 'rgba(160,215,255,0.5)');
  gr.addColorStop(1, 'rgba(120,190,255,0)');
  g.fillStyle = gr;
  g.fillRect(2, 0, 4, 128);
  g.fillStyle = 'rgba(200,235,255,0.25)';
  g.fillRect(0, 0, 8, 90);
  STREAK = c.toDataURL('image/png');
  holdImage(STREAK);
  return STREAK;
}

/** EIDOLON-EPIC 4: a burning eye's flare: a hot white point in a gold halo, with a thin cross of light (made once). */
let FLARE: string | null = null;
function flareSheet(): string {
  if (FLARE) return FLARE;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 0.5, 32, 32, 20);
  gr.addColorStop(0, 'rgba(255,255,245,1)');
  gr.addColorStop(0.2, 'rgba(255,240,170,0.95)');
  gr.addColorStop(0.55, 'rgba(255,190,60,0.4)');
  gr.addColorStop(1, 'rgba(255,170,40,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  for (const [w, h] of [[30, 1.6], [1.6, 18]] as const) {
    const ln = g.createRadialGradient(32, 32, 0, 32, 32, Math.max(w, h));
    ln.addColorStop(0, 'rgba(255,250,220,0.95)');
    ln.addColorStop(1, 'rgba(255,220,120,0)');
    g.fillStyle = ln;
    g.fillRect(32 - w, 32 - h, w * 2, h * 2);
  }
  FLARE = c.toDataURL('image/png');
  holdImage(FLARE);
  return FLARE;
}

/** EIDOLON-EPIC 3: Askel's throat glow as he draws breath: a hot core in an orange halo (made once). */
let GLOW: string | null = null;
function glowSheet(): string {
  if (GLOW) return GLOW;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 1, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,245,200,1)');
  gr.addColorStop(0.25, 'rgba(255,170,60,0.85)');
  gr.addColorStop(0.6, 'rgba(255,90,10,0.3)');
  gr.addColorStop(1, 'rgba(255,60,0,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  GLOW = c.toDataURL('image/png');
  holdImage(GLOW);
  return GLOW;
}

/** EIDOLON-EPIC 3: a ring of sound rolling off his muzzle as he howls: a bright thin ring, soft at its edges (made once). */
let RING: string | null = null;
function ringSheet(): string {
  if (RING) return RING;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 64;
  const g = c.getContext('2d')!;
  for (const [w, a] of [[9, 0.18], [5, 0.4], [2.2, 0.95]] as const) {
    g.strokeStyle = `rgba(255,210,150,${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.ellipse(64, 32, 58, 26, 0, 0, Math.PI * 2);
    g.stroke();
  }
  RING = c.toDataURL('image/png');
  holdImage(RING);
  return RING;
}

/** Duchess (DUCHESS-EIDOLON): a burden as light, a small pale silver-green point in a soft halo; the white mist she grows in; and the ring of her
 *  bleat (each made once). */
let MOTE: string | null = null;
function moteSheet(): string {
  return (MOTE ??= radial(64, 64, [[0, 'rgba(255,255,250,1)'], [0.18, 'rgba(225,255,238,0.95)'], [0.5, 'rgba(170,225,195,0.35)'], [1, 'rgba(140,210,175,0)']]));
}
let MIST: string | null = null;
function mistSheet(): string {
  return (MIST ??= radial(128, 64, [[0, 'rgba(226,238,231,0.8)'], [0.5, 'rgba(206,222,213,0.4)'], [1, 'rgba(196,214,204,0)']]));
}
function radial(w: number, h: number, stops: readonly (readonly [number, string])[]): string {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.scale(1, h / w);
  const gr = g.createRadialGradient(w / 2, w / 2, 0.5, w / 2, w / 2, w / 2);
  for (const [at, col] of stops) gr.addColorStop(at, col);
  g.fillStyle = gr;
  g.fillRect(0, 0, w, w);
  const url = c.toDataURL('image/png');
  holdImage(url);
  return url;
}
let CARRY_RING: string | null = null;
function carryRing(): string {
  if (CARRY_RING) return CARRY_RING;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d')!;
  for (const [w, a] of [[8, 0.12], [4, 0.3], [1.5, 0.8]] as const) {
    g.strokeStyle = `rgba(215,240,226,${a})`;
    g.lineWidth = w;
    g.beginPath();
    g.ellipse(128, 64, 120, 56, 0, 0, Math.PI * 2);
    g.stroke();
  }
  CARRY_RING = c.toDataURL('image/png');
  holdImage(CARRY_RING);
  return CARRY_RING;
}

/** A soft light laid over each of his targets so they stand out of the dark brightened (made once). */
let LIT: string | null = null;
function litSheet(): string {
  if (LIT) return LIT;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 32);
  gr.addColorStop(0, 'rgba(235,225,255,0.9)');
  gr.addColorStop(0.55, 'rgba(190,160,255,0.35)');
  gr.addColorStop(1, 'rgba(160,120,255,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  LIT = c.toDataURL('image/png');
  holdImage(LIT);
  return LIT;
}

/** One show playing. Its clock is the call's piece clock from the moment it began (so it freezes with the call on the blow), and it
 *  goes on after the call as the scorched ground cools under the fight. */
export class EpicRun {
  private base = 0;
  private scorch: { sp: GroundSprite; at: number; phase?: number }[] = [];
  /** Scorch still to lay (a few a frame from the rear on, so no one frame makes them all). */
  private toLay: { u: number; v: number; at: number }[] = [];
  private geo: AskelGeo | null = null;
  private mouthAt: P | null = null;
  private dusted = new Set<string>();
  done = false;

  constructor(private id: string, private shape: StrikeShape, private e: EpicEnv) {}

  /** The show's time (ms) at the call's clock. */
  private t(now: number): number {
    return now - this.base;
  }

  /** EIDOLON-RESTAGE: the strike ended the fight: the creature is let be seen through its blow a moment, then fades, gone before the call
   *  is over (`CALL_OVER_MS`) and the result shown. The first asking counts. */
  private leftAt: number | null = null;
  leave(now: number): void {
    this.leftAt ??= now;
  }
  private staying(now: number): number {
    return this.leftAt === null ? 1 : Math.max(0, Math.min(1, 1 - (now - this.leftAt - LEAVE_AFTER_MS) / LEAVE_FADE_MS));
  }

  /** Begin, at the call's clock `now` (the painting has just gone). */
  start(now: number): void {
    this.base = now;
    if (this.id === 'askel') this.askel(now);
    else if (this.id === 'aurelan') this.aurelan(now);
    else if (this.id === 'nivra') this.nivra(now);
    else if (this.id === 'voltara') this.voltara(now);
    else if (this.id === 'gorm') this.gorm(now);
    else if (this.id === 'vaelkhar') this.vaelkhar(now);
    else if (this.id === 'duchess') this.duchess();
  }

  /** The ground's own look (the scorch, the holy burn, the sheets of ice), and how slowly it cools (its frames held this much longer). */
  private get ground(): StagedLook {
    // (`scorchFrame` reads only a look's scorch)
    return { scorch: EPIC_GROUND[this.id] ?? STAGED.askel.scorch } as StagedLook;
  }
  private get cool(): number {
    return this.id === 'askel' ? 0.55 : this.id === 'nivra' ? 0.5 : 0.6;
  }

  /** Each frame, with the call's clock (after the call too, while the ground cools): the ground's scorch and its own sounds. */
  step(now: number): void {
    const t = this.t(now);
    const look = this.ground;
    const frames = groundFrames(look.scorch);
    // (the scorch is laid three tiles a frame from the time he rears, unseen until the torrent reaches it)
    if (this.toLay.length && frames && t >= (epicTimes(this.id)?.build ?? 0) * this.e.pace) {
      // (Nivra's whole ring freezes: more a frame, so the outer tiles are ready as the wave reaches them)
      for (const tl of this.toLay.splice(0, this.id === 'nivra' ? 6 : 3)) {
        const t0 = tileAt(this.e.b.board, tl.u, tl.v);
        const layer = this.e.fx?.groundAt(tl.u, tl.v);
        if (!t0 || !layer) continue;
        const [x, y] = tileTop(tl.u, tl.v, t0.h);
        const sp = groundDecal(look.scorch, frames, layer, x, y, (tl.u * 7 + tl.v * 13) % 2 === 1);
        sp.visible = false;
        this.scorch.push({ sp, at: tl.at, phase: (tl.u + tl.v) * 90 });
      }
    }
    let live = this.toLay.length > 0;
    for (const c of this.scorch) {
      if (c.sp.destroyed) continue;
      // (the scorch smoulders through the show and well into the fight: its hot frames held longer than the staged blow's)
      const age = t - c.at;
      // (EIDOLON-EPIC 4: Nivra's glassy ice has its own frames: a glint travelling over the field, melting well after the call)
      const i = this.id === 'nivra' ? (age < 0 ? -2 : this.e.reduced ? (t < (NIVRA.END + 1500) * this.e.pace ? ICEFLOOR.hold : -1) : iceFrame(t, c.at, (NIVRA.END + 1500) * this.e.pace + (c.phase ?? 0), c.phase ?? 0, this.e.pace)) : age < 0 ? -2 : scorchFrame(look, age * this.cool, this.e.reduced);
      if (i === -1) {
        c.sp.destroy();
        continue;
      }
      live = true;
      c.sp.visible = i >= 0;
      if (i >= 0 && frames) c.sp.texture = frames[i];
    }
    this.sounds(t);
    this.white(t);
    this.shade(t);
    this.tosses(t);
    this.dark(t);
    this.drags(t);
    if (this.stepTears(t)) live = true;
    if (!live && t > (epicTimes(this.id)?.ms ?? ASKEL.END) * this.e.pace + 500) this.done = true;
  }

  /** The beats' sounds (each once). */
  private heard = new Set<string>();
  private sounds(t: number): void {
    const k = this.e.pace;
    const at = (name: string, ms: number, cue: Parameters<typeof play>[0]) => {
      if (t >= ms * k && !this.heard.has(name)) {
        this.heard.add(name);
        play(cue);
      }
    };
    if (this.id === 'aurelan') {
      at('leap', AURELAN.LIFT, 'windGust');
      at('land', AURELAN.LAND, 'deathThud');
      at('emblem', AURELAN.EMBLEM + 100, 'holyChime');
      at('slam', AURELAN.SLAM, 'earthRumble');
      at('column', AURELAN.COLUMN, 'ultSlash');
      at('hit', AURELAN.HIT, 'ultImpact');
      return;
    }
    if (this.id === 'nivra') {
      at('slither', NIVRA.SLITHER + 200, 'windGust');
      at('slap', NIVRA.SLAP, 'frostCrack');
      at('walls', NIVRA.WALLS, 'frostCrack');
      at('leap', NIVRA.LEAP + 100, 'windGust');
      at('dive', NIVRA.DIVE, 'ultSlash');
      at('shatter', NIVRA.HIT2, 'frostShatter');
      return;
    }
    const thud = (name: string, ms: number, amp: number) => {
      if (t >= ms * k && !this.heard.has(name)) {
        this.heard.add(name);
        play('deathThud');
        if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(amp);
      }
    };
    if (this.id === 'voltara') {
      at('stride', VOLTARA.STRIDE + 100, 'steps');
      at('plant', VOLTARA.PLANTED, 'block');
      for (let i = 0; i < 4; i++) at(`pylon${i}`, VOLTARA.PYLON + i * VOLTARA.PYLON_GAP + PYLON_DROP, 'block');
      at('arcs2', VOLTARA.ARCS + 900, 'crackle');
      at('arcs3', VOLTARA.LIFT + 300, 'crackle');
      at('arcs', VOLTARA.ARCS, 'crackle');
      at('bolt', VOLTARA.BOLT, 'thunder');
      at('hit', VOLTARA.HIT, 'ultImpact');
      at('key', VOLTARA.KEY + 50, 'tap');
      at('walk', VOLTARA.WALK + 200, 'steps');
      return;
    }
    if (this.id === 'gorm') {
      at('rumble', GORM.MOUND, 'earthRumble');
      at('rocks', GORM.ROCKS + 120, 'deathStone');
      at('gather', GORM.ROCKS + 900, 'windGust');
      if (t >= GORM.MOUND * k && !this.heard.has('tremble')) {
        this.heard.add('tremble');
        if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.25);
      }
      at('built', GORM.BUILT - 100, 'deathStone');
      thud('step1', GORM.STEP1, 0.35);
      thud('step2', GORM.STEP2, 0.4);
      at('raise', GORM.RAISE + 100, 'swingHeavy');
      at('slam', GORM.SLAM, 'ultImpact');
      at('quake', GORM.SLAM + 60, 'earthRumble');
      at('crumble', GORM.CRUMBLE + 100, 'deathStone');
      return;
    }
    if (this.id === 'vaelkhar') {
      const V = VAELKHAR;
      at('hum', V.DARK, 'shadowHum');
      // (a slow heartbeat under the dark)
      for (const [i, ms] of [600, 1500, 2400, 3300, 4200].entries()) at(`beat${i}`, ms, 'deathThud');
      for (let i = 0; i < 3; i++) at(`chains${i}`, V.CHAINS + i * V.CHAIN_BATCH + V.CHAIN_SHOT, 'block');
      at('eyes', V.EYES, 'shadowHum');
      at('roar', V.ROAR, 'sceneBoss');
      at('breath', V.BREATH, 'windGust');
      at('torrent', V.TORRENT, 'fireWhoosh');
      at('explode', V.EXPLODE, 'ultImpact');
      at('drag', V.HIT + 100, 'deathBurn');
      at('spit', V.SPIT, 'windGust');
      at('crash', V.HIT2, 'deathThud');
      if (t >= V.ROAR * k && !this.heard.has('roarShake')) {
        this.heard.add('roarShake');
        if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.7);
      }
      return;
    }
    if (this.id === 'duchess') {
      const D = DUCHESS;
      at('hush', D.HUSH, 'shadowHum');
      at('steps', D.WALK + 200, 'steps');
      at('carry', D.CARRY, 'holyChime');
      at('grow', D.CARRY + D.LIGHT_MS, 'riseSummon');
      // (a great low horn until she has a voice of her own recorded)
      at('bleat', D.BLEAT, 'greatHorn');
      if (t >= D.BLEAT * k && !this.heard.has('glass')) {
        this.heard.add('glass');
        if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.3);
      }
      at('run', D.RUN, 'earthRumble');
      at('hit', D.HIT, 'ultImpact');
      at('back', D.BACK, 'windGust');
      return;
    }
    if (this.id !== 'askel') return;
    at('dash', ASKEL.SPRINT, 'dash');
    at('rear', ASKEL.REAR + 200, 'crackle');
    at('blast', ASKEL.BLAST, 'fireWhoosh');
    at('roar', ASKEL.BLAST + ASKEL.REACH_MS, 'fireBoom');
    at('inhale', ASKEL.REAR + 60, 'windGust');
    at('howl', ASKEL.HOWL + HOWL_RISE - 150, 'wolfHowl');
    if (t >= (ASKEL.HOWL + HOWL_RISE) * k && !this.heard.has('pushIn')) {
      this.heard.add('pushIn');
      const g = this.geo;
      if (g) this.e.push?.({ x: g.stand.x, y: g.stand.y - g.size * 0.6 }, 1.1, 450);
      if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.35);
    }
    if (t >= (ASKEL.AWAY - HOWL_FALL) * k && !this.heard.has('pushOut')) {
      this.heard.add('pushOut');
      if (this.geo) this.e.push?.(this.geo.stand, 1, 500);
    }
    at('away', ASKEL.AWAY + 200, 'dash');
  }

  /** A hit of the strike has landed (the call's beat): the shake, on the big impacts only. */
  hit(i: number): void {
    // (Duchess's first is no blow: the heroes' burdens leave them)
    if (!this.e.shake || this.e.reduced || (this.id === 'duchess' && i === 0)) return;
    const amp = this.id === 'nivra' ? (i === 0 ? 0.65 : 0.85) : this.id === 'aurelan' ? 0.7 : this.id === 'gorm' ? 0.95 : 0.6;
    this.e.fx?.rumble(amp);
  }

  /** The white-out (Aurelan's): a sheet of white over the whole screen, up, held and back. */
  private whiteEl: HTMLElement | null = null;
  private white(t: number): void {
    if (this.id !== 'aurelan') return;
    const a = whiteOut(t, this.e.pace, this.e.reduced);
    if (!this.whiteEl && a > 0) {
      const w = document.createElement('i');
      w.className = 'ecWhite';
      this.e.layer.append(w);
      this.whiteEl = w;
    }
    if (this.whiteEl) this.whiteEl.style.opacity = a.toFixed(3);
  }

  /** Take everything off the board. */
  drop(): void {
    this.whiteEl?.remove();
    this.whiteEl = null;
    this.darkEl?.remove();
    this.darkEl = null;
    for (const c of this.tears) if (!c.sp.destroyed) c.sp.destroy();
    this.tears = [];
    for (const d of this.dragged) this.e.toss?.(d.id, 0);
    this.dragged = [];
    this.shadeEl?.remove();
    this.shadeEl = null;
    for (const f of this.thrown) this.e.toss?.(f.id, 0);
    this.thrown = [];
    for (const c of this.scorch) if (!c.sp.destroyed) c.sp.destroy();
    this.scorch = [];
    this.done = true;
  }

  /** Play an effect sheet at a point from `at` ms into the show (already paced): once, or on from `loopFrom` (its frames from there on
   *  looping) until `until`, fading over 300 ms; with its glow under it (a lit sheet). Reduced motion: it holds one frame, fading in
   *  and out. A piece waits unseen until its time (one that answered null would be taken away). */
  private sheetAt(s: EpicSheet, x: number, y: number, w: number, at: number, o: { until?: number; loopFrom?: number; ms?: number; flip?: boolean; alpha?: number; hold?: number; rot?: number; sy?: number } = {}): void {
    const ms = (o.ms ?? s.ms) * this.e.pace;
    const fd = ms / s.n;
    const max = o.alpha ?? 1;
    const pose = (n: number) => {
      const t = this.t(n) - at;
      if (t < 0) return { x, y, alpha: 0, col: 0 };
      const end = o.until !== undefined ? o.until - at : ms;
      if (t >= end + (o.until !== undefined ? 300 : 0)) return null;
      const out = this.e.env.out();
      const fadeOut = out === null ? 1 : Math.max(0, 1 - (n - out) / 500);
      if (fadeOut <= 0) return null;
      const fade = o.until !== undefined && t > end ? 1 - (t - end) / 300 : 1;
      let col: number;
      if (this.e.reduced) col = o.hold ?? Math.floor(s.n / 2);
      else if (o.loopFrom !== undefined && t >= o.loopFrom * fd) col = o.loopFrom + (Math.floor((t - o.loopFrom * fd) / fd) % (s.n - o.loopFrom));
      else if (s.loop && o.until !== undefined) col = Math.floor(t / fd) % s.n;
      else col = Math.min(s.n - 1, Math.floor(t / fd));
      const ra = this.e.reduced ? Math.min(1, t / 250) : 1;
      // (and gone with its creature when the strike has ended the fight, a moment after it)
      return { x, y, alpha: max * fade * fadeOut * ra * this.staying(n - 100), col, flip: o.flip, ...(o.rot ? { rot: o.rot } : {}), ...(o.sy ? { scale: 1, sx: 1 / o.sy } : {}) };
    };
    const pieces = [{ look: look(s, w), pose }];
    if (s.lit) pieces.unshift({ look: look(s, w, true), pose });
    this.e.cc.add(this.e.host, ...pieces);
  }

  /** A creature (its painting, brought down to size) and its shadow, posed by `poseOf`; its painting faces right unless `facesLeft`. */
  private creature(size: number, poseOf: (t: number) => CreaturePose | null, facesLeft: boolean, shadowed = true, from = 0, foesRight?: boolean): void {
    const e = this.e;
    // (the owner's painted motion strips, once decoded: the creature performs from them, its painting standing in until then)
    const strips = MOTIONS[this.id];
    const painted = (s: MotionStrip) => {
      const im = holdImage(motionUrl(s));
      return im.complete && im.naturalWidth > 0;
    };
    const poseAt = (n: number) => poseOf(this.t(n));
    // (before it first shows it waits, unseen: a piece that answered null would be taken away for good)
    const waiting = (n: number) => this.t(n) < from;
    if (shadowed)
      e.cc.add(e.host, {
        look: { src: shadowUrl(), cols: 1, w: Math.round(size * 0.9), h: Math.round(size * 0.28), ox: 0.5, oy: 0.5 },
        pose: (n) => {
          const p = poseAt(n);
          if (!p) return waiting(n) ? { x: 0, y: 0, alpha: 0, col: 0 } : null;
          return { x: p.x, y: p.y + 2, alpha: this.staying(n) * p.alpha * Math.max(0, 1 - p.lift / (size * 0.9)), col: 0, sx: p.squash };
        },
      });
    const stripNow = (n: number) => (strips ? motionAt(this.id, this.t(n), e.pace) : null);
    e.cc.add(e.host, {
      look: { src: scaledFigure(e.figure, size), cols: 1, w: size, h: size, ox: 0.5, oy: 0.95 },
      pose: (n) => {
        const p = poseAt(n);
        if (!p) return waiting(n) ? { x: 0, y: 0, alpha: 0, col: 0 } : null;
        const m = stripNow(n);
        if (m && painted(m.seg.strip)) return { x: p.x, y: p.y, alpha: 0, col: 0 };
        const flip = facesLeft ? p.face === 1 : p.face === -1;
        return { x: p.x + p.shake, y: p.y - p.lift, alpha: p.alpha * this.staying(n), col: 0, flip, rot: (p.face * p.rot * Math.PI) / 180, sx: p.squash };
      },
    });
    // (one piece for each strip, drawn while its segment plays: the strip's frame, mirrored by where the creature goes or the foes stand)
    for (const s of new Map((strips ?? []).map((g) => [g.strip.name, g.strip])).values()) {
      const { w, h, ox, oy } = stripBox(this.id, s, size);
      e.cc.add(e.host, {
        look: { src: motionUrl(s), cols: s.n, w, h, ox, oy },
        pose: (n) => {
          const p = poseAt(n);
          if (!p) return waiting(n) ? { x: 0, y: 0, alpha: 0, col: 0 } : null;
          const m = stripNow(n);
          if (!m || m.seg.strip !== s || !painted(s)) return { x: p.x, y: p.y, alpha: 0, col: 0 };
          const right = foesRight ?? p.face === 1;
          const flip = m.seg.face === 'travel' ? p.face === -1 : m.seg.face === 'foes' ? right : false;
          // (a strip that travels in its own frame is drawn still, where the pose stands as it begins or ends)
          const at = m.seg.anchor ? poseOf((m.seg.anchor === 'start' ? m.seg.from : m.seg.to - 1) * e.pace) ?? p : p;
          const alpha = m.seg.anchor ? Math.min(1, p.alpha + (m.seg.anchor === 'start' ? 1 : 0)) * this.staying(n) : p.alpha * this.staying(n);
          // (a held stand-in pose is tipped as the code's pose leans: Askel's head thrown back to howl, about his feet)
          const rot = m.seg.mode === 'hold' ? (p.face * p.rot * Math.PI) / 180 : 0;
          const sy = (p.stretch?.[1] ?? 1) * (1 + (p.swell ?? 0));
          const swell = sy !== 1 || p.stretch ? { scale: sy, sx: (p.stretch?.[0] ?? 1) * (1 + (p.swell ?? 0)) / sy } : {};
          return { x: at.x + p.shake, y: at.y - (m.seg.ground ? 0 : p.lift), alpha, col: e.reduced && m.seg.mode === 'loop' ? 0 : m.frame, flip, ...(rot ? { rot } : {}), ...swell };
        },
      });
    }
  }

  /** Lay the ground's own decal (scorch, holy burn, ice) on these tiles, each from its time (already paced), a few a frame. */
  private layGround(tiles: { u: number; v: number; at: number }[]): void {
    if (groundFrames(this.ground.scorch)) this.toLay.push(...tiles);
  }

  /** Voltara's charge: the field darkened a shade as the cage builds, let go as it discharges. */
  private shadeEl: HTMLElement | null = null;
  private shade(t: number): void {
    if (this.id !== 'voltara' && this.id !== 'duchess') return;
    const a = this.id === 'duchess' ? duchessHush(t, this.e.pace) * 0.5 : charge(t, this.e.pace) * (this.e.reduced ? 0.15 : 0.3);
    if (!this.shadeEl && a > 0) {
      const d = document.createElement('i');
      d.className = 'ecShade';
      this.e.layer.insertBefore(d, this.e.layer.firstChild?.nextSibling ?? null);
      this.shadeEl = d;
    }
    if (this.shadeEl) this.shadeEl.style.opacity = a.toFixed(3);
  }

  /** Gorm's pillars throw the foes on them up into the air and drop them with a thud (looks only: the sim holds them). */
  private thrown: { id: number; at: number }[] = [];
  private tosses(t: number): void {
    if (!this.thrown.length || !this.e.toss) return;
    for (const f of this.thrown) {
      const h = this.e.reduced ? 0 : tossOf(t - f.at);
      this.e.toss(f.id, Math.round(h * 46));
    }
  }

  /** EIDOLON-EPIC 3: Vaelkhar's dark over the screen, its holes kept on his targets as the camera pulls out and back (the board's frame
   *  read as it now stands, mid-glide; repainted only when it moves). */
  private holes: P[] = [];
  private holeR = 0;
  private darkEl: HTMLCanvasElement | null = null;
  private darkAt = '';
  private dark(t: number): void {
    if (this.id !== 'vaelkhar') return;
    const a = nightOf(t, this.e.pace) * (this.e.reduced ? 0.6 : 1);
    if (!this.darkEl && a > 0) {
      const c = document.createElement('canvas');
      c.className = 'ecDark';
      const before = this.e.host.parentElement === this.e.layer ? this.e.host : null;
      this.e.layer.insertBefore(c, before);
      this.darkEl = c;
    }
    const c = this.darkEl;
    if (!c) return;
    c.style.opacity = a.toFixed(3);
    if (a <= 0) return;
    const tf = getComputedStyle(this.e.host).transform;
    if (tf === this.darkAt) return;
    this.darkAt = tf;
    const mm = /matrix\(([^)]+)\)/.exec(tf)?.[1].split(',').map(Number);
    paintDark(c, this.holes, this.holeR, mm ? { z: mm[0], x: mm[4], y: mm[5] } : { z: 1, x: 0, y: 0 });
  }

  /** EIDOLON-EPIC 3: Vaelkhar's foes, dragged down into their tears and (those left standing) spat back out: looks only, the sim holds
   *  them. `spat`: those that lived through the drag, so came back out. */
  private dragged: { id: number; h: number }[] = [];
  private spat = new Set<number>();
  private jolts: { id: number; at: number }[] = [];
  private drags(t: number): void {
    if (!this.dragged.length || !this.e.toss) return;
    const V = VAELKHAR;
    const k = this.e.pace;
    for (const d of this.dragged) {
      const alive = !!this.e.b.units.find((x) => x.id === d.id && x.alive);
      if (alive && t >= (V.HIT + 100) * k && t < V.HIT2 * k) this.spat.add(d.id);
      let px = this.e.reduced || t > (V.HIT2 + 100) * k ? 0 : dragOf(t, k, d.h, this.spat.has(d.id));
      // (EIDOLON-EPIC 4: jolted as each of its chains snaps taut)
      if (!this.e.reduced) for (const j of this.jolts) if (j.id === d.id && t >= j.at && t < j.at + 140 * k) px -= 4 * Math.sin(((t - j.at) / (140 * k)) * Math.PI);
      this.e.toss(d.id, Math.round(px));
    }
  }

  /** EIDOLON-EPIC 3: the starlit tears under Vaelkhar's foes, on the board's own ground under every fighter: open at the drag, sealing over
   *  the fallen, and over those spat back out once they are. */
  private tearsAt: { u: number; v: number; id: number }[] = [];
  private tears: { sp: GroundSprite; id: number }[] = [];
  private stepTears(t: number): boolean {
    if (!this.tearsAt.length && !this.tears.length) return false;
    const V = VAELKHAR;
    const k = this.e.pace;
    const frames = groundFrames(TEAR);
    if (!frames) return this.tearsAt.length > 0;
    if (this.tearsAt.length && t >= (V.HIT - 300) * k) {
      for (const tl of this.tearsAt.splice(0, 4)) {
        const t0 = tileAt(this.e.b.board, tl.u, tl.v);
        const layer = this.e.fx?.groundAt(tl.u, tl.v);
        if (!t0 || !layer) continue;
        const [x, y] = tileTop(tl.u, tl.v, t0.h);
        const sp = groundDecal(TEAR, frames, layer, x, y, (tl.u + tl.v) % 2 === 1);
        sp.visible = false;
        this.tears.push({ sp, id: tl.id });
      }
    }
    let live = this.tearsAt.length > 0;
    for (const c of this.tears) {
      if (c.sp.destroyed) continue;
      const seal = (this.spat.has(c.id) ? V.HIT2 + 150 : V.SEAL) * k;
      const i = this.e.reduced ? (t >= V.HIT * k && t < seal ? TEAR.hold : -1) : tearFrame(t, V.HIT * k, seal, k);
      if (i === -1 && t > seal) {
        c.sp.destroy();
        continue;
      }
      live = true;
      c.sp.visible = i >= 0;
      if (i >= 0) c.sp.texture = frames[i];
    }
    return live;
  }

  /* ------------------------------------------------------------------ Duchess */

  /** The Long Carry (DUCHESS-EIDOLON): she walks on small, what the heroes have lost drifts to her as light, she grows to the great beast,
   *  bleats once, lowers her head and runs her lane; then she is standing where she stood. */
  private duchess(): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const D = DUCHESS;
    const u = shape.lane?.u ?? Math.round(shape.mid.u);
    const near = e.page(u, e.b.board.d - 2);
    const far = e.page(u, 0);
    if (!near || !far) return;
    const caught = e.b.units.filter((x) => x.side === 'foe' && x.alive && Math.abs(x.u - u) <= SHAPE.LANE_HALF);
    const mid = caught.length ? e.page(caught.reduce((a, f) => a + f.u, 0) / caught.length, caught.reduce((a, f) => a + f.v, 0) / caught.length) : null;
    const g: DuchessGeo = duchessGeo(near, far, W, H, mid ?? undefined);
    const sc = stageScale(e.k);
    // (a light from each hero, the hurt and the fallen first: each that reaches her makes her greater)
    const heroes = e.b.units.filter((x) => x.side === 'hero' && x.owner === undefined && x.def !== 'decoy').sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp || a.id - b.id).slice(0, 5);
    const n = Math.max(1, heroes.length);
    const poseOf = (t: number) => {
      const p = duchessPose(g, n, t, k);
      if (!p || !e.reduced) return p;
      // (reduced motion: the goat, then the beast, each held still where she stands, fading one into the other; no run)
      const beast = Math.max(0, Math.min(1, (t - D.GROWN * k) / 400, (D.OFF * k - t) / 400));
      return { ...p, ...g.stand, size: beast > 0 ? g.great : g.small, beast, goat: beast > 0 ? 0 : 1, walking: false, rot: 0 };
    };
    const gone = { x: 0, y: 0, alpha: 0, col: 0 };
    const flip = g.dir < 0;
    e.cc.add(e.host, {
      look: { src: shadowUrl(), cols: 1, w: 100, h: 30, ox: 0.5, oy: 0.5 },
      pose: (now) => {
        const p = poseOf(this.t(now));
        return p && { x: p.x, y: p.y + 2, alpha: Math.max(p.goat, p.beast) * 0.9, col: 0, scale: (p.size * 0.95) / 100 };
      },
    });
    // (the mist she grows in, round her feet, and what she leaves along the lane)
    const mist = mistSheet();
    for (let i = 0; i < (e.saver ? 2 : 4); i++) {
      const side = (i % 2 ? 1 : -1) * (0.12 + i * 0.1);
      e.cc.add(e.host, {
        look: { src: mist, cols: 1, w: 128, h: 64, ox: 0.5, oy: 0.6 },
        pose: (now) => {
          const t = this.t(now);
          const p = poseOf(t);
          if (!p) return null;
          if (t < D.CARRY * k) return gone;
          const drift = e.reduced ? 0 : Math.sin(t / 700 + i * 1.7) * 0.06;
          return { x: p.x + (side + drift) * p.size, y: p.y + (i % 3) * 3, alpha: p.beast * 0.45, col: 0, scale: (p.size * (0.55 + (i % 3) * 0.12)) / 128 };
        },
      });
    }
    // (the goat: as she is once the six are bound, small)
    e.cc.add(e.host, {
      look: { src: motionUrl(DUCHESS_GOAT), cols: DUCHESS_GOAT.n, w: DUCHESS_GOAT.fw, h: DUCHESS_GOAT.fh, ox: 0.5, oy: 1 },
      pose: (now) => {
        const t = this.t(now);
        const p = poseOf(t);
        if (!p) return null;
        // (six frames of her stride, by the ground she covers; the seventh stands. She faces right, and stands about four fifths of her frame)
        const box = p.size * 1.25;
        const step = p.walking && !e.reduced ? Math.floor((Math.abs(p.x - g.from.x) / (box * 0.42)) * 6) % 6 : 6;
        return { x: p.x, y: p.y, alpha: p.goat, col: step, flip, scale: box / DUCHESS_GOAT.fw };
      },
    });
    // (the great beast: her strips, her painting where one has not loaded; both face right)
    const strips = motionsOf('duchess');
    const painted = (s: MotionStrip) => holdImage(motionUrl(s)).naturalWidth > 0;
    e.cc.add(e.host, {
      look: { src: scaledFigure(e.figure, g.great), cols: 1, w: g.great, h: g.great, ox: 0.5, oy: 0.95 },
      pose: (now) => {
        const t = this.t(now);
        const p = poseOf(t);
        if (!p) return null;
        const m = strips && motionAt('duchess', t, k);
        if (m && painted(m.seg.strip)) return gone;
        return { x: p.x, y: p.y, alpha: p.beast, col: 0, flip, rot: (g.dir * p.rot * Math.PI) / 180, scale: p.size / g.great };
      },
    });
    for (const s of new Map((strips ?? []).map((x) => [x.strip.name, x.strip])).values()) {
      const b = stripBox('duchess', s, g.great);
      e.cc.add(e.host, {
        look: { src: motionUrl(s), cols: s.n, ...b },
        pose: (now) => {
          const t = this.t(now);
          const p = poseOf(t);
          if (!p) return null;
          const m = motionAt('duchess', t, k);
          if (!m || m.seg.strip !== s || !painted(s)) return gone;
          return { x: p.x, y: p.y, alpha: p.beast, col: e.reduced ? 0 : m.frame, flip, scale: p.size / g.great };
        },
      });
    }
    // (the lights: from each hero to her horns, on a slow rising arc)
    const mote = moteSheet();
    heroes.forEach((h, i) => {
      const at = e.page(h.u, h.v);
      if (!at) return;
      for (let j = 0; j < (e.saver ? 1 : 3); j++) {
        const t0 = (D.CARRY + i * D.LIGHT_GAP + j * 90) * k;
        const ms = D.LIGHT_MS * k;
        e.cc.add(e.host, {
          look: { src: mote, cols: 1, w: 26, h: 26, ox: 0.5, oy: 0.5 },
          pose: (now) => {
            const t = this.t(now) - t0;
            if (t < 0) return gone;
            if (t >= ms) return null;
            const p = poseOf(this.t(now));
            if (!p) return null;
            const f = t / ms;
            const s = f * f * (3 - 2 * f);
            const to = { x: p.x + g.dir * p.size * 0.2, y: p.y - p.size * 0.8 };
            const y0 = at.y - 24;
            return { x: at.x + (to.x - at.x) * s + (j - 1) * 9 * (1 - s), y: y0 + (to.y - y0) * s - Math.sin(f * Math.PI) * 34, alpha: Math.min(1, f * 5, (1 - f) * 5), col: 0, scale: 1 + (j === 1 ? 0.4 : 0) };
          },
        });
      }
    });
    // (the bleat: two rings of it going out from her mouth)
    if (!e.reduced) {
      const ring = carryRing();
      for (const [i, late] of [0, 260].entries())
        e.cc.add(e.host, {
          look: { src: ring, cols: 1, w: 128, h: 64, ox: 0.5, oy: 0.5 },
          pose: (now) => {
            const t = this.t(now) - (D.BLEAT + late) * k;
            if (t < 0) return gone;
            const f = t / (800 * k);
            if (f >= 1) return null;
            return { x: g.stand.x + g.dir * g.great * 0.25, y: g.stand.y - g.great * 0.55, alpha: (1 - f) * (i ? 0.5 : 0.8), col: 0, scale: 0.4 + f * (W / 64) };
          },
        });
      // (dust under her as she runs, and the foes in her way thrown aside)
      const run = { x: g.off.x - g.stand.x, y: g.off.y - g.stand.y };
      const len2 = run.x * run.x + run.y * run.y;
      for (let i = 0; i < (e.saver ? 3 : 6); i++) {
        const f = (i + 0.4) / 8;
        this.sheetAt(EPIC_SHEETS.dust, g.stand.x + run.x * f, g.stand.y + run.y * f, EPIC_SHEETS.dust.fw * sc * 0.7, duchessPasses(f, k), { flip: i % 2 === 1, alpha: 0.6 });
      }
      for (const f of caught) {
        const p = e.page(f.u, f.v);
        if (p) this.thrown.push({ id: f.id, at: duchessPasses(((p.x - g.stand.x) * run.x + (p.y - g.stand.y) * run.y) / len2, k) });
      }
      this.sheetAt(EPIC_SHEETS.steam, g.stand.x, g.stand.y, EPIC_SHEETS.steam.fw * sc * 1.4, (D.BACK - 300) * k, { until: (D.END - 500) * k, alpha: 0.7 });
    }
  }

  /* ------------------------------------------------------------------ Vaelkhar */


  private vaelkhar(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const V = VAELKHAR;
    const mid = e.page(shape.mid.u, shape.mid.v);
    if (!mid) return;
    const sc = stageScale(e.k);
    const byId = new Map(e.b.units.map((u) => [u.id, u]));
    const foes = shape.order.map((id) => byId.get(id)).filter((f): f is NonNullable<typeof f> => !!f && f.alive).slice(0, e.saver ? 5 : 9);
    const spots = foes.map((f) => ({ f, p: e.page(f.u, f.v) })).filter((x): x is { f: (typeof foes)[number]; p: P } => !!x.p);
    // (a fighter's height on the page: a tile's diagonal and a half)
    const step = spots.length ? (() => { const a = e.page(spots[0].f.u, spots[0].f.v)!, b = e.page(spots[0].f.u + 1, spots[0].f.v + 1)!; return Math.hypot(b.x - a.x, b.y - a.y); })() : 40;
    const fh = Math.max(28, step * 1.5);
    // (EIDOLON-EPIC 3: the screen goes black but for his targets, lit and brightened: one sheet of dark with a soft hole round each)
    // (one standing past the edge of the board's picture has no ground to light there: a hole on it showed a bare brown disc)
    this.holes = spots.filter(({ p }) => p.x > 0 && p.x < W && p.y > 0 && p.y < H).map(({ p }) => ({ x: p.x, y: p.y - fh * 0.45 }));
    // (EIDOLON-EPIC 4, the owner's notes: tight, about a tile across, soft at the edge; black everywhere else)
    this.holeR = step * 0.78;
    const lit = litSheet();
    spots.forEach(({ p }) =>
      e.cc.add(e.host, {
        look: { src: lit, cols: 1, w: fh * 1.1, h: fh * 1.1, ox: 0.5, oy: 0.5 },
        pose: (n) => {
          const t = this.t(n);
          if (t > V.DAY * k + 50) return null;
          return { x: p.x, y: p.y - fh * 0.45, alpha: nightOf(t, k) * 0.32, col: 0 };
        },
      }),
    );
    // (the king behind the field: his eyes open in the shadow beyond its far edge, above every target; his head rises out of it)
    const top = Math.min(...spots.map(({ p }) => p.y - fh * 1.05), mid.y - fh);
    // (the frame the call holds him in: `vaelkharFrame`, as `eidolonCall.ts` frames it)
    const view = vaelkharFrame(e.b.units.filter((u) => u.alive).map((u) => e.page(u.u, u.v)).filter((x): x is P => !!x), W, H);
    const hg = headGeo(mid, W, H, top, view);
    const headSrc = headFigure(e.figure, hg.w);
    const hh = Math.round(hg.w * HEAD_CROP);
    const strips = MOTIONS.vaelkhar;
    const paintedNow = (n: number) => {
      const m = motionAt('vaelkhar', this.t(n), k);
      if (!m) return null;
      const im = holdImage(motionUrl(m.seg.strip));
      return im.complete && im.naturalWidth > 0 ? m : null;
    };
    // (rising: out of the dark below him, coming up into his place)
    const rise = (t: number) => (1 - headOut(t, k)) * hh * 0.35;
    const jolt = (t: number) => (t > V.ROAR * k && t < (V.ROAR + 250) * k && !e.reduced ? 3 * Math.sin(t * 0.4) : 0);
    // (he fades as the day comes back)
    const fade = (t: number) => this.staying(t + this.base) * (1 - Math.max(0, Math.min(1, (t - V.SINK * k) / (1100 * k))));
    e.cc.add(e.host, {
      look: { src: headSrc, cols: 1, w: hg.w, h: hh, ox: 0.5, oy: 0.5 },
      pose: (n) => {
        const t = this.t(n);
        if (t > (V.SINK + 1300) * k) return null;
        if (paintedNow(n)) return { x: hg.at.x, y: hg.at.y, alpha: 0, col: 0 };
        const o = headOut(t, k);
        return { x: hg.at.x + jolt(t), y: hg.at.y + rise(t), alpha: o * fade(t), col: 0 };
      },
    });
    for (const sp of new Map(strips.map((g) => [g.strip.name, g.strip])).values()) {
      const w = Math.round(hg.w * 1.05);
      e.cc.add(e.host, {
        look: { src: motionUrl(sp), cols: sp.n, w, h: w, ox: 0.5, oy: 0.5 },
        pose: (n) => {
          const t = this.t(n);
          if (t > (V.SINK + 1400) * k) return null;
          const m = paintedNow(n);
          if (!m || m.seg.strip !== sp) return { x: hg.at.x, y: hg.at.y, alpha: 0, col: 0 };
          return { x: hg.at.x + jolt(t), y: hg.at.y - hg.w * 0.06 + (t < V.ROAR * k ? rise(t) : 0), alpha: fade(t), col: m.frame };
        },
      });
    }
    const ey = EPIC_SHEETS.eyes;
    const eyesAt = { x: hg.at.x, y: hg.at.y - hh * 0.1 };
    const eyePose = (n: number) => {
      const t = this.t(n);
      if (t < V.EYES * k) return { x: eyesAt.x, y: eyesAt.y, alpha: 0, col: 0 };
      if (t > (V.CLOSE + 600) * k) return null;
      const o = eyesOpen(t, k);
      const lit2 = paintedNow(n) ? 0 : Math.min(1, o * 1.6) * (1 - headOut(t, k));
      return { x: eyesAt.x, y: eyesAt.y + rise(t), alpha: lit2, col: Math.min(ey.n - 1, Math.round(o * 8)) + (o > 0.99 && !e.reduced ? Math.floor(t / 120) % 3 : 0) };
    };
    e.cc.add(e.host, { look: look(ey, hg.w * 0.34, true), pose: eyePose }, { look: look(ey, hg.w * 0.34), pose: eyePose });
    // (the roar's ring of dust and black mist blowing out over the foes' ground)
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.mistring, mid.x, mid.y, EPIC_SHEETS.mistring.fw * sc * 1.1, V.ROAR * k);
    // (EIDOLON-EPIC 3: the hooked chains, about three a foe, shot out of the dark in three batches; each latches on to an arm, the body or
    //  the legs and goes taut; they glow as he draws breath, erupt in black flame as he breathes, and drag the foes down into the dark)
    const hc = EPIC_SHEETS.hookchain;
    const bf = EPIC_SHEETS.blackfire;
    const reachPx = Math.max(fh * 1.2, step * 1.8);
    const alive = (id: number) => !!e.b.units.find((x) => x.id === id && x.alive);
    spots.forEach(({ f, p }, i) => {
      const batch = chainAt(i, spots.length);
      const drag = (t: number) => (e.reduced ? 0 : dragOf(t, k, fh, alive(f.id)));
      this.jolts.push({ id: f.id, at: (batch + CHAIN_SNAP) * k });
      hookChains(p, fh, reachPx, batch, e.saver ? 2 : 3).forEach((c, j) => {
        const at = c.at * k;
        const len0 = Math.hypot(c.to.x - c.from.x, c.to.y - c.from.y);
        const ends = (t: number) => {
          // (a foe dragged down takes its chains' ends with it)
          return { x: c.to.x, y: c.to.y - Math.min(0, drag(t)) };
        };
        e.cc.add(e.host, {
          look: { ...look(hc, len0), h: Math.round(len0 * (hc.fh / hc.fw) * 1.4) },
          pose: (n) => {
            const t = this.t(n);
            if (t < at) return { x: c.from.x, y: c.from.y, alpha: 0, col: 0 };
            if (t > (V.HIT + V.DRAG_MS + 200) * k) return null;
            const r = e.reduced ? { reach: 1, taut: 1, slack: 0, whip: 0, bite: 0, snap: 0 } : chainReach(t - at, k);
            const to = ends(t);
            const len = Math.hypot(to.x - c.from.x, to.y - c.from.y);
            const glow = t >= V.BREATH * k;
            const col = e.reduced ? (glow ? 5 : 0) : glow ? 4 + (Math.floor(t / ((hc.ms * k) / 4)) % 4) : r.taut < 1 ? Math.floor((t - at) / 80) % 4 : 0;
            const a = 1 - Math.max(0, (t - (V.HIT + V.DRAG_MS - 100) * k) / (300 * k));
            // (slack, it sags a little below its line and runs long; taut, straight; the whip as it flies)
            const sag = 0.09 * r.slack * (c.to.x >= c.from.x ? 1 : -1);
            return { x: c.from.x, y: c.from.y, alpha: a, col, rot: Math.atan2(to.y - c.from.y, to.x - c.from.x) + r.whip + sag, sx: Math.max(0.02, r.reach) * (len / len0) * (1 + 0.04 * r.slack) };
          },
        });
        // (its hook bites: a small violet flash where it latches on, and again as it snaps taut)
        if (!e.reduced)
          e.cc.add(e.host, {
            look: { src: biteSheet(), cols: 1, w: fh * 0.5, h: fh * 0.5, ox: 0.5, oy: 0.5 },
            pose: (n) => {
              const t = this.t(n) - at;
              if (t < 0) return { x: c.to.x, y: c.to.y, alpha: 0, col: 0 };
              if (t > (CHAIN_SNAP + 200) * k) return null;
              const r = chainReach(t, k);
              const f = Math.max(r.bite, r.snap * 0.7);
              return { x: c.to.x, y: c.to.y, alpha: f, col: 0, scale: 0.6 + 0.6 * f };
            },
          });
        // (the middle chain of each foe erupts in black flame as the torrent reaches the foe)
        if (j === 1 && !e.reduced) {
          const burnAt = (V.TORRENT + 80 + i * V.BURST_GAP) * k;
          e.cc.add(e.host, {
            look: look(bf, len0),
            pose: (n) => {
              const t = this.t(n);
              if (t < burnAt) return { x: c.from.x, y: c.from.y, alpha: 0, col: 0 };
              if (t > (V.HIT + 300) * k) return null;
              const to = ends(t);
              const len = Math.hypot(to.x - c.from.x, to.y - c.from.y);
              const a = Math.min(1, (t - burnAt) / (150 * k)) * (1 - Math.max(0, (t - V.HIT * k) / (300 * k)));
              return { x: c.from.x, y: c.from.y, alpha: a, col: Math.floor(t / ((bf.ms * k) / bf.n)) % bf.n, rot: Math.atan2(to.y - c.from.y, to.x - c.from.x), scale: 0.55, sx: len / len0 / 0.55 };
            },
          });
        }
      });
      // (a puff of black mist as the first of its chains bites)
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.darkpuff, p.x, p.y - fh * 0.3, EPIC_SHEETS.darkpuff.fw * sc * 0.6, (batch + V.CHAIN_SHOT) * k);
      this.dragged.push({ id: f.id, h: fh });
    });
    // (he draws breath: violet light gathering in his throat; then one torrent of black fire down onto the chained foes)
    const mouth = { x: hg.at.x, y: hg.at.y + hh * 0.18 };
    const vg = EPIC_SHEETS.voidglow;
    this.sheetAt(vg, mouth.x, mouth.y, vg.fw * sc * 1.1, V.BREATH * k, { until: (V.TORRENT + 300) * k, loopFrom: 8, hold: 10 });
    const ang = Math.atan2(mid.y - mouth.y, mid.x - mouth.x);
    const reach = Math.hypot(mid.x - mouth.x, mid.y - mouth.y) * 1.25;
    const left = Math.cos(ang) < 0;
    e.cc.add(e.host, {
      look: look(bf, reach),
      pose: (n) => {
        const t = this.t(n);
        if (t < V.TORRENT * k) return { x: mouth.x, y: mouth.y, alpha: 0, col: 0 };
        if (t > (V.EXPLODE + 200) * k) return null;
        const r = e.reduced ? 1 : Math.min(1, (t - V.TORRENT * k) / (160 * k));
        const a = 1 - Math.max(0, (t - (V.EXPLODE - 200) * k) / (400 * k));
        return { x: mouth.x, y: mouth.y, alpha: a, col: e.reduced ? 4 : Math.floor(t / ((bf.ms * k) / bf.n)) % bf.n, rot: left ? ang - Math.PI : ang, flip: left, scale: TORRENT_GIRTH, sx: Math.max(0.04, r) / TORRENT_GIRTH };
      },
    });
    // (each foe bursts in black flame where it stands, nearest him first; then fire and darkness explode, and a starlit tear opens under
    //  each foe as the chains drag it down)
    const bb = EPIC_SHEETS.blackburst;
    spots.forEach(({ f, p }, i) => {
      this.sheetAt(bb, p.x, p.y, bb.fw * sc * 0.7, (V.TORRENT + 80 + i * V.BURST_GAP) * k, { hold: 4 });
      this.sheetAt(bb, p.x, p.y, bb.fw * sc * 1.15, (V.EXPLODE + i * 25) * k, { hold: 5 });
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.darkpuff, p.x, p.y, EPIC_SHEETS.darkpuff.fw * sc * 1.1, (V.EXPLODE + 60 + i * 25) * k);
      this.tearsAt.push({ u: f.u, v: f.v, id: f.id });
      // (spat back out: dust and black mist where it crashes down)
      if (!e.reduced) e.cc.add(e.host, {
        look: look(EPIC_SHEETS.dust, EPIC_SHEETS.dust.fw * sc * 0.8),
        pose: (n) => {
          const t = this.t(n) - V.HIT2 * k;
          if (t < 0) return { x: p.x, y: p.y, alpha: 0, col: 0 };
          if (t >= EPIC_SHEETS.dust.ms) return null;
          // (only where one came back out)
          return { x: p.x, y: p.y + 2, alpha: this.spat.has(f.id) ? 1 : 0, col: frameOf(EPIC_SHEETS.dust, t) };
        },
      });
    });
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.mistring, mid.x, mid.y, EPIC_SHEETS.mistring.fw * sc * 1.3, V.EXPLODE * k);
    if (!e.reduced) e.cc.add(e.host, ...stagePieces(STAGED.vaelkhar.embers, mid.x, mid.y + 30, sc, { loop: true, delay: V.SUN * k, mul: 1.1, kind: 'embers' }, e.glow, now, e.env));
  }

  /* ------------------------------------------------------------------ Voltara */

  private voltara(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const V = VOLTARA;
    void now;
    const centre = e.page(shape.mid.u, shape.mid.v);
    const cage = shape.cage;
    if (!centre || !cage) return;
    const g = nivraGeo(centre, W, H);
    const sc = stageScale(e.k);
    const poseOf = (t: number) => {
      const p = voltaraPose(g, t, k);
      if (p && e.reduced) return { ...p, x: g.stand.x, y: g.stand.y, lift: 0, rot: 0, squash: 1, shake: 0, alpha: Math.max(0, Math.min(1, t / 300, (V.GONE * k - t) / 300)) };
      return p;
    };
    this.creature(g.size, poseOf, false, true, 0, centre.x >= g.stand.x);
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.dust, g.stand.x + (centre.x > g.stand.x ? 1 : -1) * g.size * 0.2, g.stand.y, EPIC_SHEETS.dust.fw * sc * 0.6, V.PLANTED * k);
    // (the four pylons, one at each corner of the cage, nearest her first: EIDOLON-EPIC 3, each falls out of the sky into its tile and
    //  hammers in, a ring of dust and a burst of sparks where it strikes; then humming)
    const corners = [e.page(cage.u0, cage.v0), e.page(cage.u1, cage.v0), e.page(cage.u1, cage.v1), e.page(cage.u0, cage.v1)].filter((p): p is P => !!p);
    if (corners.length !== 4) return;
    const order = corners.map((p, i) => ({ p, i })).sort((a, c) => Math.hypot(a.p.x - g.stand.x, a.p.y - g.stand.y) - Math.hypot(c.p.x - g.stand.x, c.p.y - g.stand.y));
    const py = EPIC_SHEETS.pylon;
    const landed: number[] = [0, 0, 0, 0];
    const pfd = (py.ms * k) / py.n;
    order.forEach(({ p, i }, n) => {
      const at = (V.PYLON + n * V.PYLON_GAP) * k;
      const hit = at + PYLON_DROP * k;
      landed[i] = hit;
      const fallH = p.y + py.fh * sc;
      e.cc.add(e.host, {
        look: look(py, py.fw * sc * 1.05),
        pose: (m: number) => {
          const t = this.t(m);
          if (t < at) return { x: p.x, y: p.y, alpha: 0, col: 0 };
          const end = (V.GONE - 300) * k;
          if (t > end + 300) return null;
          const out = e.env.out();
          const fadeOut = out === null ? 1 : Math.max(0, 1 - (m - out) / 500);
          if (fadeOut <= 0) return null;
          const fade = t > end ? 1 - (t - end) / 300 : 1;
          if (e.reduced) return { x: p.x, y: p.y, alpha: Math.min(1, (t - at) / 250) * fade * fadeOut, col: 7 };
          // (falling: its first whole frame, dropping faster and faster from above the screen's top)
          if (t < hit) return { x: p.x, y: p.y - (1 - easeInCubic((t - at) / (hit - at))) * fallH, alpha: fadeOut, col: 2 };
          // (struck in: its own frames from the hammering on, then the humming loop)
          const tt = t - hit;
          const f = 3 + Math.floor(tt / pfd);
          return { x: p.x, y: p.y, alpha: fade * fadeOut, col: f < py.n ? f : 6 + ((f - 6) % (py.n - 6)) };
        },
      });
      if (!e.reduced) {
        this.sheetAt(EPIC_SHEETS.dust, p.x, p.y, EPIC_SHEETS.dust.fw * sc * 0.95, hit - 20 * k);
        this.sheetAt(EPIC_SHEETS.discharge, p.x, p.y - py.fh * sc * 0.25, EPIC_SHEETS.discharge.fw * sc * 0.42, hit - 10 * k, { hold: 2 });
        // (after the discharge the pylons smoke)
        this.sheetAt(EPIC_SHEETS.smoulder, p.x, p.y - py.fh * sc * 0.55, EPIC_SHEETS.smoulder.fw * sc, (V.HIT + 100) * k, { until: (V.GONE - 300) * k, alpha: 0.8, flip: n % 2 === 1 });
      }
    });
    // (a crackling arc between two points from `from` to `to`, `thin` for the small ones; flickering unless `steady`)
    const arc = EPIC_SHEETS.arc;
    const arcAt = (a: () => P, c: () => P, from: number, to: number, seed: number, o: { thin?: number; steady?: boolean; max?: number } = {}) => {
      const th = o.thin ?? 1;
      const pose = (m: number) => {
        const t = this.t(m);
        if (t < from) return { x: 0, y: 0, alpha: 0, col: 0 };
        if (t > to) return null;
        const p0 = a();
        const p1 = c();
        const len = Math.hypot(p1.x - p0.x, p1.y - p0.y);
        const reach = e.reduced ? 1 : Math.min(1, (t - from) / (90 * k));
        // (it brightens as the charge builds and blazes as the bolt falls; the small ones crackle, out a beat every few)
        const al = (t >= V.BOLT * k ? 1 : 0.65 + 0.35 * charge(t, k)) * (o.steady || e.reduced ? 1 : crackle(t / k, seed)) * (o.max ?? 1);
        return { x: p0.x, y: p0.y, alpha: al, col: e.reduced ? 2 : (Math.floor(t / ((arc.ms * k) / arc.n)) + seed) % arc.n, rot: Math.atan2(p1.y - p0.y, p1.x - p0.x), sx: (reach * len) / Math.max(1, arc.fw * sc * th), scale: th, flip: seed % 2 === 1 };
      };
      // (EIDOLON-EPIC 4: the thin arcs, many of them, without their soft glow: their cores read well enough, and it halves their drawing)
      if (th < 0.8) e.cc.add(e.host, { look: look(arc, arc.fw * sc), pose });
      else e.cc.add(e.host, { look: look(arc, arc.fw * sc, true), pose }, { look: look(arc, arc.fw * sc), pose });
    };
    // (EIDOLON-EPIC 4, the owner's notes: a real cage of lightning. Each side, pylon to pylon, crackles at three heights (low, middle and
    //  top), so the sides read as walls of bars; the two diagonals cross over the top; forked arcs skitter over the ground inside it,
    //  between the pylons' feet and out to the foes. Each arc flickers and re-forms out of step with the others)
    const tops = corners.map((p) => ({ x: p.x, y: p.y - py.fh * sc * 0.72 }));
    const H3 = e.saver ? [0.72, 0.38] : [0.72, 0.45, 0.18];
    const at = (p: P, h: number) => ({ x: p.x, y: p.y - py.fh * sc * h });
    let seed = 1;
    pylonPairs(landed.map((ms) => ms / k)).forEach((pr, j) => {
      const side = (pr.b - pr.a) % 2 === 1 || (pr.a === 0 && pr.b === 3);
      const from = Math.max(pr.from * k, side ? 0 : (V.ARCS + j * V.ARC_GAP) * k);
      if (side) {
        H3.forEach((h, n) => arcAt(() => at(corners[pr.a], h), () => at(corners[pr.b], h), from + n * 90 * k, (V.HIT + 120) * k, seed++, { steady: n === 0, thin: n === 0 ? 1 : 0.75, max: n === 0 ? 1 : 0.85 }));
      } else {
        // (the crossing over the top: a little higher than the pylons' tops, as an arch would be)
        arcAt(() => at(corners[pr.a], 0.78), () => at(corners[pr.b], 0.78), from, (V.HIT + 120) * k, seed++, { max: 0.9 });
      }
    });
    if (!e.reduced) {
      const feet = corners.map((p) => ({ x: p.x, y: p.y - 2 }));
      const caged0 = e.b.units.filter((x) => x.side === 'foe' && x.alive && x.u >= cage.u0 && x.u <= cage.u1 && x.v >= cage.v0 && x.v <= cage.v1);
      const footOf = caged0.map((f) => e.page(f.u, f.v)).filter((x): x is P => !!x);
      // (along the ground from each pylon's foot to the next, and from each to the nearest foe's feet)
      feet.forEach((f0, n) => {
        const f1 = feet[(n + 1) % 4];
        arcAt(() => f0, () => f1, (V.ARCS + 200 + n * 120) * k, (V.HIT + 200) * k, 40 + n, { thin: 0.4, max: 0.8 });
        const near = footOf.slice().sort((a, b) => Math.hypot(a.x - f0.x, a.y - f0.y) - Math.hypot(b.x - f0.x, b.y - f0.y))[0];
        if (near && !e.saver) arcAt(() => f0, () => near, (V.ARCS + 350 + n * 150) * k, (V.HIT + 200) * k, 50 + n, { thin: 0.4, max: 0.85 });
      });
    }
    // (static motes rising in the cage as it charges)
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.motes, centre.x, centre.y + 10, EPIC_SHEETS.motes.fw * sc * 1.4, V.ARCS * k, { until: (V.HIT + 300) * k, alpha: 0.9 });
    // (EIDOLON-EPIC 3: small arcs jumping foe to foe and down to the ground in the cage, sparks on every foe, from the cage's closing)
    const caged = e.b.units.filter((x) => x.side === 'foe' && x.alive && x.u >= cage.u0 && x.u <= cage.u1 && x.v >= cage.v0 && x.v <= cage.v1);
    const bodies = caged.map((f) => e.page(f.u, f.v)).filter((p): p is P => !!p).map((p) => ({ x: p.x, y: p.y - g.size * 0.22 }));
    if (!e.reduced) {
      const thin = 0.5;
      foeArcs(bodies, e.saver ? 3 : 6).forEach(([a, c], j) => arcAt(() => bodies[a], () => bodies[c], (V.ARCS + 300 + j * 110) * k, (V.HIT + 250) * k, 11 + j, { thin, max: 0.9 }));
      bodies.slice(0, e.saver ? 2 : 4).forEach((b, j) => {
        const gx = b.x + (j % 2 ? 1 : -1) * g.size * 0.28;
        arcAt(() => b, () => ({ x: gx, y: b.y + g.size * 0.26 }), (V.ARCS + 500 + j * 140) * k, (V.HIT + 250) * k, 21 + j, { thin: 0.35, max: 0.85 });
      });
      const sp = EPIC_SHEETS.sparks;
      bodies.slice(0, e.saver ? 3 : 6).forEach((b, j) => this.sheetAt(sp, b.x, b.y + g.size * 0.22, sp.fw * sc * 0.8, (V.ARCS + 200 + j * 90) * k, { until: (V.HIT + 1600 + j * 120) * k, flip: j % 2 === 1 }));
    }
    // (the bolt out of the sky into her staff, branching: two forks strike the farthest pylons; the discharge at the cage's middle and at
    //  every pylon)
    const bolt = EPIC_SHEETS.bolt;
    const head = staffHead(g, { x: g.stand.x, y: g.stand.y, face: centre.x >= g.stand.x ? 1 : -1, squash: 1, rot: 0, lift: g.size * 0.05, alpha: 1, heat: 0, shake: 0 });
    this.sheetAt(bolt, head.x, head.y, bolt.fw * sc * 1.2, V.BOLT * k, { hold: 4 });
    if (!e.reduced) {
      const far = tops.map((p, i) => ({ p, i, d: Math.hypot(p.x - head.x, p.y - head.y) })).sort((a, c) => c.d - a.d).slice(0, 2);
      far.forEach(({ p }, j) => this.sheetAt(bolt, p.x, p.y, bolt.fw * sc * 0.75, (V.BOLT + 60 + j * 50) * k, { hold: 4, rot: (p.x < head.x ? -1 : 1) * 0.16 }));
    }
    const dis = EPIC_SHEETS.discharge;
    this.sheetAt(dis, centre.x, centre.y, dis.fw * sc * 1.5, (V.HIT - 30) * k, { hold: 3 });
    if (!e.reduced) for (const p of corners) this.sheetAt(dis, p.x, p.y - py.fh * sc * 0.5, dis.fw * sc * 0.6, (V.HIT - 10) * k, { hold: 3 });
    // (the fern burns left on the ground under the foes in the cage, and sparks crawling and dying along it)
    const foes = e.b.units.filter((x) => x.side === 'foe' && x.alive);
    const tiles: { u: number; v: number; at: number }[] = [];
    for (const f of foes) {
      if (f.u < cage.u0 || f.u > cage.u1 || f.v < cage.v0 || f.v > cage.v1) continue;
      if (!tiles.some((t) => t.u === f.u && t.v === f.v)) tiles.push({ u: f.u, v: f.v, at: V.HIT * k });
    }
    this.layGround(tiles);
    if (!e.reduced) {
      tiles.slice(0, e.saver ? 2 : 5).forEach((tl, i) => {
        const p = e.page(tl.u, tl.v);
        if (p) this.sheetAt(EPIC_SHEETS.sparks, p.x, p.y, EPIC_SHEETS.sparks.fw * sc, (V.HIT + 150 + i * 120) * k, { until: (V.HIT + 1500 + i * 150) * k, flip: i % 2 === 1 });
      });
    }
  }

  /* ------------------------------------------------------------------ Gorm */

  private gorm(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const G = GORM;
    void now;
    if (!shape.from || !shape.step) return;
    const from = e.page(shape.from.u, shape.from.v);
    const ahead = e.page(shape.from.u + shape.step.u * 3, shape.from.v + shape.step.v * 3);
    if (!from || !ahead) return;
    // (EIDOLON-EPIC 3: he forms on a patch of tiles with no hero or foe under him, nearest the foes: `gormSpot`)
    const spot = gormSpot(e.b.board, e.b.units, shape.from);
    const g = gormGeo(from, ahead, W, H, spot && e.page(spot.u, spot.v));
    const face: 1 | -1 = ahead.x >= g.stand.x ? 1 : -1;
    const sc = stageScale(e.k);
    // (a ring of stones bursts up out of the ground with dust, hangs, and flies together into the heap he builds himself from)
    const ringS = EPIC_SHEETS.rockring;
    this.sheetAt(ringS, g.mound.x, g.mound.y, ringS.fw * sc * 1.15, G.ROCKS * k, { until: (G.RISE + 220) * k, hold: 4 });
    const poseOf = (t: number) => {
      const p = gormPose(g, face, t, k);
      if (p && e.reduced) return { ...p, x: g.stand.x, y: g.stand.y, lift: 0, rot: 0, squash: 1, shake: 0, alpha: Math.max(0, Math.min(1, (t - G.RISE * k) / 300, ((G.CRUMBLE + CRUMBLE_MS) * k - t) / 300)) };
      return p;
    };
    this.creature(g.size, poseOf, false, true, (G.RISE + 20) * k, face === 1);
    if (!e.reduced) {
      this.sheetAt(EPIC_SHEETS.dust, g.mound.x, g.mound.y, EPIC_SHEETS.dust.fw * sc * 1.2, (G.RISE + 300) * k);
      this.sheetAt(EPIC_SHEETS.dust, g.step1.x, g.step1.y, EPIC_SHEETS.dust.fw * sc, G.STEP1 * k);
      this.sheetAt(EPIC_SHEETS.dust, g.stand.x, g.stand.y, EPIC_SHEETS.dust.fw * sc, G.STEP2 * k);
      this.sheetAt(EPIC_SHEETS.dust, g.stand.x + face * g.size * 0.35, g.stand.y, EPIC_SHEETS.dust.fw * sc * 1.2, G.SLAM * k);
      // (EIDOLON-EPIC 3: the slam throws far more up: a ring of dust round the blow, gravel and grit flung off it)
      const blow = { x: g.stand.x + face * g.size * 0.45, y: g.stand.y };
      [-1, 1].forEach((sgn, j) => this.sheetAt(EPIC_SHEETS.dust, blow.x + sgn * g.size * 0.4, blow.y + 6, EPIC_SHEETS.dust.fw * sc * 1.0, (G.SLAM + 60 + j * 40) * k, { flip: sgn < 0 }));
      this.sheetAt(EPIC_SHEETS.gravel, blow.x, blow.y, EPIC_SHEETS.gravel.fw * sc * 1.5, (G.SLAM + 10) * k);
      this.sheetAt(EPIC_SHEETS.grit, blow.x, blow.y, EPIC_SHEETS.grit.fw * sc * 1.2, (G.SLAM + 150) * k, { until: (G.SLAM + 2400) * k, alpha: 0.9 });
    }
    // (the fault: the ground breaking open tile by tile along the line from his blow; a pillar bursting up on every foe on it and every
    // other tile between, racing away from him; the foes on them thrown up and dropped)
    const line: { u: number; v: number; d: number }[] = [];
    for (let d = 1; d <= 12; d++) {
      const u = Math.round(shape.from.u + shape.step.u * d);
      const v = Math.round(shape.from.v + shape.step.v * d);
      if (!tileAt(e.b.board, u, v)) {
        if (u < -1 || v < -1 || u > e.b.board.w || v > e.b.board.d) break;
        continue;
      }
      if (!line.some((x) => x.u === u && x.v === v)) line.push({ u, v, d });
    }
    const at = (d: number) => (G.SLAM + 40 + d * G.PILLAR_GAP) * k;
    this.layGround(line.map((x) => ({ u: x.u, v: x.v, at: at(x.d) - 60 * k })));
    const onLine = new Set(shape.line ?? []);
    const foes = e.b.units.filter((x) => onLine.has(x.id) && x.alive);
    const pillar = EPIC_SHEETS.gpillar;
    // (a pillar under every foe on the line, and every third tile between, so they read as a row bursting one after another, not a wall)
    const spots = line.filter((x, i) => i % 3 === 0 || foes.some((f) => f.u === x.u && f.v === x.v)).slice(0, e.saver ? 4 : 6);
    for (const x of [...spots].sort((a, c) => (e.page(a.u, a.v)?.y ?? 0) - (e.page(c.u, c.v)?.y ?? 0))) {
      const p = e.page(x.u, x.v);
      if (!p) continue;
      this.sheetAt(pillar, p.x, p.y, pillar.fw * sc * 0.85, at(x.d), { hold: 6, ms: 1700 + (G.CRUMBLE - G.SLAM) * 0.4 });
      if (!e.reduced) {
        // (EIDOLON-EPIC 3: every pillar bursts up through a cloud of dust, throwing gravel high and grit after)
        this.sheetAt(EPIC_SHEETS.gravel, p.x, p.y, EPIC_SHEETS.gravel.fw * sc * 1.3, at(x.d));
        this.sheetAt(EPIC_SHEETS.dust, p.x, p.y + 4, EPIC_SHEETS.dust.fw * sc * 0.9, at(x.d) + 40 * k, { flip: x.d % 2 === 1 });
        this.sheetAt(EPIC_SHEETS.grit, p.x, p.y, EPIC_SHEETS.grit.fw * sc * 0.8, at(x.d) + 200 * k, { until: at(x.d) + 1800 * k, alpha: 0.75 });
      }
    }
    // (each foe on the line thrown from its pillar; dust where it lands)
    for (const f of foes) {
      const x = line.find((l) => l.u === f.u && l.v === f.v);
      const t0 = x ? at(x.d) : at(1);
      this.thrown.push({ id: f.id, at: t0 });
      const p = e.page(f.u, f.v);
      if (p && !e.reduced) this.sheetAt(EPIC_SHEETS.dust, p.x, p.y, EPIC_SHEETS.dust.fw * sc * 0.7, t0 + 680 * k);
    }
    // (he crumbles into rubble that settles; grit falls through the dust after)
    this.sheetAt(EPIC_SHEETS.crumble, g.stand.x, g.stand.y, EPIC_SHEETS.crumble.fw * sc * 1.05, (G.CRUMBLE + 150) * k, { until: (G.END + 1200) * k, hold: 14 });
    if (!e.reduced) {
      const mid = e.page(shape.mid.u, shape.mid.v);
      if (mid) this.sheetAt(EPIC_SHEETS.grit, mid.x, mid.y, EPIC_SHEETS.grit.fw * sc * 1.4, (G.SLAM + 500) * k, { until: (G.END + 800) * k, alpha: 0.85 });
    }
  }

  /* ------------------------------------------------------------------ Aurelan */

  private aurelan(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const A = AURELAN;
    const c = shape.centre ?? shape.mid;
    const centre = e.page(c.u, c.v);
    if (!centre) return;
    const g = aurelanGeo(centre, W, H);
    const sc = stageScale(e.k);
    const poseOf = (t: number) => {
      const p = aurelanPose(g, t, k);
      if (p && e.reduced) return { ...p, x: g.land.x, y: g.land.y, lift: 0, rot: 0, squash: 1, shake: 0, alpha: Math.max(0, Math.min(1, t / 300, (A.FULL * k - t) / 300)) };
      return p;
    };
    this.creature(g.size, poseOf, false, true, 0, centre.x >= g.land.x);
    void now;
    // (dust as he lands, and as his forefeet strike)
    if (!e.reduced) {
      this.sheetAt(EPIC_SHEETS.dust, g.land.x, g.land.y, EPIC_SHEETS.dust.fw * sc * 1.1, A.LAND * k);
      this.sheetAt(EPIC_SHEETS.dust, g.land.x + (centre.x > g.land.x ? 1 : -1) * g.size * 0.25, g.land.y, EPIC_SHEETS.dust.fw * sc * 0.9, A.SLAM * k);
    }
    // (EIDOLON-EPIC 4, the owner's notes: no light over his face. The charge is his eyes burning: two bright points with a gold-white
    //  flare, short flames streaming back from each, building through the charge and blazing at the slam; on his eyes frame by frame,
    //  mirrored with him)
    const foesRight = centre.x >= g.land.x;
    const eyesAt = (n: number): P[] | null => {
      const t = this.t(n);
      const p = poseOf(t);
      const m = motionAt('aurelan', t, k);
      if (!p || !m) return null;
      const im = holdImage(motionUrl(m.seg.strip));
      if (!im.complete || !im.naturalWidth) return null;
      const ey = aurelanEyes(m.seg.strip.name, m.frame);
      if (!ey) return null;
      return ey.map((pt) => stripPoint('aurelan', m.seg.strip, g.size, pt, { x: p.x + p.shake, y: p.y }, foesRight));
    };
    const flare = flareSheet();
    const wisp = EPIC_SHEETS.flamejet;
    for (const j of [0, 1]) {
      // (a short tongue of flame streaming back from the eye, away from his face; a gold-white flare on it)
      const wl = (n: number) => {
        const t = this.t(n);
        if (t < A.EMBLEM * k) return { x: 0, y: 0, alpha: 0, col: 0 };
        if (t > A.FULL * k) return null;
        const at = eyesAt(n);
        const b = eyeBurn(t, k);
        if (!at || e.reduced) return { x: 0, y: 0, alpha: 0, col: 0 };
        // (back and a little up, the way his mane streams; longer as it blazes)
        return { x: at[j].x, y: at[j].y, alpha: Math.min(1, b), col: frameOf(wisp, t + j * 200), rot: foesRight ? Math.PI + 0.35 : -0.35, sx: 0.5 + 0.5 * Math.min(1.5, b) };
      };
      e.cc.add(e.host, { look: look(wisp, g.size * 0.42, true), pose: wl }, { look: look(wisp, g.size * 0.42), pose: wl });
      e.cc.add(e.host, {
        look: { src: flare, cols: 1, w: g.size * 0.5, h: g.size * 0.5, ox: 0.5, oy: 0.5 },
        pose: (n) => {
          const t = this.t(n);
          if (t < A.EMBLEM * k) return { x: 0, y: 0, alpha: 0, col: 0 };
          if (t > A.FULL * k) return null;
          const at = eyesAt(n);
          const b = eyeBurn(t, k);
          if (!at) return { x: 0, y: 0, alpha: 0, col: 0 };
          const flick = e.reduced ? 1 : 0.9 + 0.1 * Math.sin(t / 37 + j * 2);
          return { x: at[j].x, y: at[j].y, alpha: Math.min(1, b * 1.2), col: 0, scale: (0.35 + 0.65 * b) * flick };
        },
      });
    }
    // (the column: a thread of light falls on the foes' middle, swells, and burns on into the white-out)
    const col = EPIC_SHEETS.column;
    // (EIDOLON-EPIC 3: it comes down and spreads at half the old pace, and burns on longer before the white)
    this.sheetAt(col, centre.x, centre.y + 4, col.fw * sc * 0.85, A.COLUMN * k, { loopFrom: 8, until: A.BACK * k, hold: 10, ms: col.ms * 2 });
    // (its wave racing out over the ground: the foes it reaches take the hit, the nearer the harder)
    const wv = EPIC_SHEETS.lightwave;
    this.sheetAt(wv, centre.x, centre.y, wv.fw * sc * 0.72, (A.WAVE - 150) * k, { hold: 6, ms: wv.ms * 1.7 });
    // (the ground round the column's foot left smouldering: the holy burn on the tiles within two of it, and smoke curling off a few)
    const tiles: { u: number; v: number; at: number }[] = [];
    for (let dv = -2; dv <= 2; dv++)
      for (let du = -2; du <= 2; du++) {
        const u = Math.round(c.u) + du;
        const v = Math.round(c.v) + dv;
        if (Math.hypot(du, dv) > 1.5 || !tileAt(e.b.board, u, v)) continue;
        tiles.push({ u, v, at: (A.WAVE + Math.hypot(du, dv) * 90) * k });
      }
    this.layGround(tiles);
    if (!e.reduced) {
      const sm = EPIC_SHEETS.smoulder;
      tiles.filter((_, i) => i % 3 === 0).slice(0, e.saver ? 3 : 6).forEach((tl, i) => {
        const p = e.page(tl.u, tl.v);
        if (p) this.sheetAt(sm, p.x, p.y + 4, sm.fw * sc * 1.1, (A.BACK + i * 80) * k, { until: (A.END + 1500) * k, flip: i % 2 === 1, alpha: 0.85 });
      });
    }
  }

  /* ------------------------------------------------------------------ Nivra */

  private nivra(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const N = NIVRA;
    void now;
    const c = shape.centre ?? shape.mid;
    const centre = e.page(c.u, c.v);
    if (!centre) return;
    const g = nivraGeo(centre, W, H);
    const sc = stageScale(e.k);
    const poseOf = (t: number) => {
      const p = nivraPose(g, t, k);
      if (p && e.reduced) {
        const end = N.LEAP * k;
        return t >= end ? null : { ...p, x: g.stand.x, y: g.stand.y, lift: 0, rot: 0, squash: 1, shake: 0, alpha: Math.max(0, Math.min(1, t / 300, (end - t) / 300)) };
      }
      return p;
    };
    this.creature(g.size, poseOf, false, true, 0, centre.x >= g.stand.x);
    // (the slap: a splash of dust and frost where the tail strikes; the ice wave racing out to the ring)
    const wv = EPIC_SHEETS.icewave;
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.dust, centre.x, centre.y, EPIC_SHEETS.dust.fw * sc, N.SLAP * k);
    this.sheetAt(wv, centre.x, centre.y, wv.fw * sc * ((shape.ring ?? SHAPE.RING) / 5.6), N.SLAP * k, { hold: 10 });
    // (the ring's jagged walls: rising round it behind the wave, standing, then shattering as she dives through; cold steam off them)
    const R = shape.ring ?? SHAPE.RING;
    const cu = Math.round(c.u), cvv = Math.round(c.v);
    const ring: { p: P; a: number }[] = [];
    for (let dv = -R; dv <= R; dv++)
      for (let du = -R; du <= R; du++) {
        if (Math.max(Math.abs(du), Math.abs(dv)) !== R) continue;
        const p = e.page(cu + du, cvv + dv);
        if (!p || p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) continue;
        ring.push({ p, a: Math.atan2(p.y - centre.y, p.x - centre.x) });
      }
    ring.sort((x, y) => x.a - y.a);
    const budget = e.saver ? 6 : 10;
    const walls = ring.filter((_, i) => i % Math.max(1, Math.ceil(ring.length / budget)) === 0).sort((x, y) => x.p.y - y.p.y);
    const wall = EPIC_SHEETS.icewall;
    const shatter = EPIC_SHEETS.iceshatter;
    walls.forEach((wl, i) => {
      const d = Math.hypot(wl.p.x - centre.x, wl.p.y - centre.y) / Math.max(W, 1);
      const rise = (N.WALLS + d * 220) * k;
      const brk = (N.HIT2 + d * 160) * k;
      this.sheetAt(wall, wl.p.x, wl.p.y, wall.fw * sc * (0.62 + (i % 3) * 0.08), rise, { until: brk, loopFrom: 6, flip: i % 2 === 1, hold: 7 });
      if (!e.reduced) this.sheetAt(shatter, wl.p.x, wl.p.y, shatter.fw * sc * 0.65, brk, { flip: i % 2 === 0 });
      // (EIDOLON-EPIC 4: steam off every wall the whole time, and a thick burst of it as they shatter)
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.steam, wl.p.x, wl.p.y - 6, EPIC_SHEETS.steam.fw * sc * 1.15, rise + 200 * k, { until: brk, alpha: 0.85, flip: i % 2 === 1 });
      if (!e.reduced && i % 2 === 0) this.sheetAt(EPIC_SHEETS.steam, wl.p.x, wl.p.y - 4, EPIC_SHEETS.steam.fw * sc * 1.7, brk, { until: brk + 1800 * k, alpha: 0.95 });
    });
    // (the dive's eruption at the middle: the shatter)
    const burst = EPIC_SHEETS.iceburst;
    this.sheetAt(burst, centre.x, centre.y + 6, burst.fw * sc * 1.15, (N.HIT2 - 30) * k, { hold: 5 });
    // (EIDOLON-EPIC 3: a bigger splash round it: a crown of spray and shards, frost mist rolling out wide)
    const splash = EPIC_SHEETS.icesplash;
    if (!e.reduced) this.sheetAt(splash, centre.x, centre.y + 4, splash.fw * sc * 1.25, (N.HIT2 - 20) * k);
    // (EIDOLON-EPIC 3: every tile inside the ring freezes over as the wave runs out across it, and melts away well after (looks only:
    //  the board's own ice is not laid); steam curling off it afterwards)
    const tiles = ringTiles(e.b.board, cu, cvv, R).map((tl) => ({ ...tl, at: (N.SLAP + tl.d * 70) * k }));
    this.layGround(tiles);
    if (!e.reduced) {
      // (EIDOLON-EPIC 4: steam rising off the iced ground the whole time, from the freezing on; thicker at the shatter)
      tiles.filter((_, i) => i % 4 === 2).slice(0, e.saver ? 4 : 9).forEach((tl, i) => {
        const p = e.page(tl.u, tl.v);
        if (p) this.sheetAt(EPIC_SHEETS.steam, p.x, p.y + 4, EPIC_SHEETS.steam.fw * sc * 1.1, (N.WALLS + 200 + i * 130) * k, { until: (N.END + 1500) * k, flip: i % 2 === 1, alpha: 0.75 });
      });
      tiles.filter((_, i) => i % 3 === 1).slice(0, e.saver ? 2 : 5).forEach((tl, i) => {
        const p = e.page(tl.u, tl.v);
        if (p) this.sheetAt(EPIC_SHEETS.steam, p.x, p.y + 4, EPIC_SHEETS.steam.fw * sc * 1.5, (N.HIT2 + 100 + i * 70) * k, { until: (N.HIT2 + 2200) * k, alpha: 0.9 });
      });
      // (her launch: a burst of ice spray and frost where she leaves the ground, and streaks of light under her as she shoots up)
      const spray = EPIC_SHEETS.icesplash;
      this.sheetAt(spray, g.stand.x, g.stand.y, spray.fw * sc * 0.6, (N.SPRING - 30) * k);
      // (frost, not dust: the ground she springs from is ice)
      this.sheetAt(EPIC_SHEETS.steam, g.stand.x, g.stand.y + 4, EPIC_SHEETS.steam.fw * sc * 1.3, (N.SPRING - 20) * k, { until: (N.SPRING + 900) * k, alpha: 0.9 });
      const streak = streakSheet();
      for (const [dx, delay] of [[-0.18, 0], [0, 30], [0.16, 15]] as const) {
        e.cc.add(e.host, {
          look: { src: streak, cols: 1, w: g.size * 0.12, h: g.size * 1.6, ox: 0.5, oy: 0 },
          pose: (n) => {
            const t = this.t(n) - (N.SPRING + delay) * k;
            if (t < 0) return { x: g.stand.x, y: g.stand.y, alpha: 0, col: 0 };
            const u = t / (420 * k);
            if (u >= 1) return null;
            const p = nivraPose(g, this.t(n), k);
            const top = p ? g.stand.y - p.lift : -g.size;
            return { x: g.stand.x + dx * g.size, y: top, alpha: (1 - u) * 0.85, col: 0, scale: 1, sx: 1 };
          },
        });
      }
    }
  }

  /* ------------------------------------------------------------------ Askel */

  private askel(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const apex = shape.apex && e.page(shape.apex.u, shape.apex.v);
    const aim = e.page(shape.mid.u, shape.mid.v);
    if (!apex || !aim) return;
    const g = askelGeo(apex, aim, W, H);
    this.geo = g;
    const born = now;
    const sc = stageScale(e.k);
    const fire = STAGED.askel.fire;
    // (the trail of fire behind his run: each tongue catching as he passes, burning on through his blast and dying as he runs off)
    if (!e.reduced) {
      const trail = askelTrail(g, W, k);
      const budget = e.saver ? 4 : 8;
      const every = Math.max(1, Math.ceil(trail.length / budget));
      // (low flames, each burning a second and a half and dying down: a trail, not a wall)
      trail.filter((_, i) => i % every === 0).forEach((p, i) => {
        e.cc.add(e.host, ...stagePieces(fire, p.x, p.y + 4, sc, { delay: p.at, ms: 1500 * k, mul: 0.42 + (i % 3) * 0.05, flip: i % 2 === 0 }, e.glow, born, e.env));
      });
    }
    // (his shadow, then him: his painted strips, or his painting posed by code until they are decoded; his painting faces left)
    const poseAt = (t: number) => {
      const p = askelPose(g, t, k);
      if (!p) return null;
      if (e.reduced) return { ...p, x: g.stand.x, squash: 1, rot: 0, lift: 0, shake: 0, alpha: Math.max(0, Math.min(1, t / 300, (ASKEL.GONE * k - t) / 300)) };
      return p;
    };
    this.creature(g.size, poseAt, true, true, 0, aim.x >= g.stand.x);
    // (where the torrent leaves him: his jaws in the blast strip's first frame as he stands (EIDOLON-EPIC 3); while it plays, his jaws in
    //  each frame, mirrored with him: `mouthNow`)
    const face = aim.x >= g.stand.x ? 1 : -1;
    const foesRight = aim.x >= g.stand.x;
    const mouth = stripPoint('askel', ASKEL_BLAST, g.size, ASKEL_MOUTH[0], g.stand, foesRight);
    this.mouthAt = mouth;
    const blastDrawn = () => {
      const im = holdImage(motionUrl(ASKEL_BLAST));
      return im.complete && im.naturalWidth > 0;
    };
    const mouthNow = (t: number): P => {
      const p = poseAt(t);
      if (!p || e.reduced || !blastDrawn()) return mouth;
      const m = motionAt('askel', t, k);
      const frame = m && m.seg.strip === ASKEL_BLAST ? m.frame : 0;
      return stripPoint('askel', ASKEL_BLAST, g.size, ASKEL_MOUTH[frame % ASKEL_MOUTH.length], { x: p.x + p.shake, y: p.y - p.lift }, foesRight);
    };
    // (the fire gathering in his throat as he rears: the tile fire, small, at his jaws)
    if (!e.reduced) e.cc.add(e.host, ...stagePieces(fire, mouth.x - face * g.size * 0.05, mouth.y + 18, sc, { delay: (ASKEL.REAR + 250) * k, ms: (ASKEL.BLAST - ASKEL.REAR - 250) * k, mul: 0.55 }, e.glow, born, e.env));
    // (the dust he throws up: skidding to a stop, dropping onto his forepaws, wheeling away)
    const dust = (x: number, y: number, at: number, mul: number, flip = false) => this.dustAt(x, y, at * k, mul, born, flip);
    if (!e.reduced) {
      dust(g.stand.x + (g.stand.x >= g.from.x ? 1 : -1) * g.size * 0.2, g.stand.y, ASKEL.SKID, 0.8, g.stand.x < g.from.x);
      dust(g.stand.x + face * g.size * 0.2, g.stand.y, ASKEL.BLAST - 60, 0.95);
      dust(g.stand.x, g.stand.y, ASKEL.AWAY + 160, 0.75, face > 0);
    }
    // (EIDOLON-EPIC 3, the owner's notes: the in-breath: embers and wisps of fire drawn spiralling into his mouth as he rears up and back,
    //  a glow building in his throat and jaws, heat shimmer round his head; still at the top; then he snaps forward as the torrent fires)
    const muzzle = stripPoint('askel', ASKEL_HOWL, g.size, HOWL_MOUTH, g.stand, foesRight);
    const mouthIn = stripPoint('askel', ASKEL_INHALE, g.size, INHALE_MOUTH, g.stand, foesRight);
    const throat = stripPoint('askel', ASKEL_INHALE, g.size, INHALE_THROAT, g.stand, foesRight);
    const R0 = ASKEL.REAR * k;
    const top = (ASKEL.REAR + INHALE_TOP + INHALE_HOLD) * k;
    if (!e.reduced) {
      const ind = EPIC_SHEETS.indraw;
      this.sheetAt(ind, mouthIn.x, mouthIn.y, ind.fw * sc * 1.5, R0 + 80 * k, { until: top - 60 * k });
      this.sheetAt(EPIC_SHEETS.shimmer, mouthIn.x, mouthIn.y + g.size * 0.15, EPIC_SHEETS.shimmer.fw * sc * 1.3, R0 + 200 * k, { until: ASKEL.BLAST * k, alpha: 0.9 });
    }
    const glow = glowSheet();
    e.cc.add(e.host, {
      look: { src: glow, cols: 1, w: g.size * 0.5, h: g.size * 0.5, ox: 0.5, oy: 0.5 },
      pose: (n) => {
        const t = this.t(n);
        if (t < R0) return { x: throat.x, y: throat.y, alpha: 0, col: 0 };
        if (t > ASKEL.BLAST * k + 200) return null;
        const b = Math.min(1, swellOf(t, k) / 0.07);
        const pulse = t > top - INHALE_HOLD * k && !e.reduced ? 0.9 + 0.1 * Math.sin(t / 40) : 1;
        return { x: throat.x, y: throat.y, alpha: b * pulse * 0.9, col: 0, scale: 0.4 + 0.6 * b };
      },
    });
    // (EIDOLON-EPIC 3: the howl: he rises up tall, his muzzle to the sky, holds it with his chest working, and comes down. Rings of sound
    //  roll off his muzzle; embers and flame jet up out of his jaws like a geyser; a faint orange shockwave runs out over the ground; the
    //  camera pushes in a little)
    const H0 = (ASKEL.HOWL + HOWL_RISE) * k;
    const H1 = (ASKEL.AWAY - HOWL_FALL) * k;
    if (!e.reduced) {
      const pl = EPIC_SHEETS.plume;
      this.sheetAt(pl, muzzle.x, muzzle.y + g.size * 0.05, pl.fw * sc * 1.6, H0 - 100 * k, { until: H1 });
      const jet = EPIC_SHEETS.flamejet;
      const gey = { look: look(jet, g.size * 1.25, true) };
      const geyPose = (n: number) => {
        const t = this.t(n);
        if (t < H0 - 100 * k) return { x: muzzle.x, y: muzzle.y, alpha: 0, col: 0 };
        if (t > H1 + 250 * k) return null;
        const a = Math.min(1, (t - H0 + 100 * k) / (160 * k)) * (1 - Math.max(0, (t - H1) / (250 * k)));
        // (straight up out of his jaws, wavering, its reach breathing with his howl)
        return { x: muzzle.x, y: muzzle.y, alpha: a * 0.95, col: frameOf(jet, t), rot: -Math.PI / 2 + 0.08 * Math.sin(t / 90), sx: 0.75 + 0.25 * Math.sin(t / 130), scale: 0.8 };
      };
      e.cc.add(e.host, { ...gey, pose: geyPose }, { look: look(jet, g.size * 1.25), pose: geyPose });
      const ring = ringSheet();
      for (let at = H0; at < H1 - 200 * k; at += 260 * k) {
        const from = at;
        e.cc.add(e.host, {
          look: { src: ring, cols: 1, w: g.size * 0.9, h: g.size * 0.45, ox: 0.5, oy: 0.5 },
          pose: (n) => {
            const t = this.t(n) - from;
            if (t < 0) return { x: muzzle.x, y: muzzle.y, alpha: 0, col: 0 };
            const u = t / (650 * k);
            if (u >= 1) return null;
            return { x: muzzle.x, y: muzzle.y - u * g.size * 0.6, alpha: (1 - u) * 0.85, col: 0, scale: 0.35 + 1.3 * u };
          },
        });
      }
      const wv = EPIC_SHEETS.lightwave;
      this.sheetAt(wv, g.stand.x, g.stand.y, wv.fw * sc * 0.55, H0, { alpha: 0.5, hold: 6 });
    }
    // (the torrent: one solid stream from his jaws across the foes, past them, turned to aim; its glow under it)
    const ang = Math.atan2(aim.y - mouth.y, aim.x - mouth.x);
    const reach = Math.min(W * 1.2, Math.max(W * 0.85, Math.hypot(aim.x - mouth.x, aim.y - mouth.y) * 1.8));
    const jet = EPIC_SHEETS.flamejet;
    const left = Math.cos(ang) < 0;
    const jetPose = (n: number) => {
      const t = this.t(n);
      const j = askelJet(t, k);
      // (a piece that answers null is taken away for good: before the blast it waits, unseen)
      if (!j) return t < ASKEL.BLAST * k ? { x: mouth.x, y: mouth.y, alpha: 0, col: 0 } : null;
      if (e.reduced) return { x: mouth.x, y: mouth.y, alpha: j.alpha, col: 3, rot: left ? ang - Math.PI : ang, flip: left, sx: 1 };
      // (from his jaws as they are this frame, still turned on the foes' middle)
      const m0 = mouthNow(t);
      const a0 = Math.atan2(aim.y - m0.y, aim.x - m0.x);
      return { x: m0.x, y: m0.y, alpha: j.alpha, col: frameOf(jet, t), rot: left ? a0 - Math.PI : a0, flip: left, sx: Math.max(0.04, j.reach) };
    };
    e.cc.add(e.host, { look: look(jet, reach, true), pose: jetPose }, { look: look(jet, reach), pose: jetPose });
    // (the cone's ground: every tile in the sim's cone scorched as the torrent reaches it, flames licking up on it, then smouldering)
    const cone = this.coneTiles();
    const frames = groundFrames(STAGED.askel.scorch);
    const tiles: { u: number; v: number; p: P; d: number }[] = [];
    for (const c of cone) {
      const p = e.page(c.u, c.v);
      if (p) tiles.push({ ...c, p, d: Math.hypot(p.x - mouth.x, p.y - mouth.y) / reach });
    }
    tiles.sort((a, c) => a.d - c.d);
    const reachAt = (d: number) => (ASKEL.BLAST - 40 + ASKEL.REACH_MS * Math.min(1, d) * 0.9) * k;
    if (frames) this.toLay = tiles.map((tl) => ({ u: tl.u, v: tl.v, at: reachAt(tl.d) }));
    // (heat shimmer above the flames, and the smoke curling off the scorched cone once the torrent stops)
    const pts = conePoints(mouth, aim, shape.half ?? 30, reach * 0.85, e.saver ? 3 : 6);
    if (!e.reduced) {
      const haze = EPIC_SHEETS.shimmer;
      pts.forEach((p, i) => {
        const from = reachAt(p.d) + 120;
        const to = ASKEL.END * k + 600;
        e.cc.add(e.host, {
          look: look(haze, haze.fw * sc * (1.1 + (i % 2) * 0.3)),
          pose: (n) => {
            const t = this.t(n);
            if (t < from) return { x: p.x, y: p.y, alpha: 0, col: 0 };
            if (t > to || e.env.out() !== null) return null;
            const a = Math.min(1, (t - from) / 300, (to - t) / 400);
            return { x: p.x, y: p.y - 6, alpha: a * 0.9, col: frameOf(haze, t + i * 170), flip: i % 2 === 1 };
          },
        });
      });
      const sm = EPIC_SHEETS.smoulder;
      // (EIDOLON-EPIC 3: none right at his feet, and thinner, so the smoke does not bury him as he howls)
      const smokes = tiles.filter((tl, i) => i % 3 === 1 && tl.d > 0.3).slice(0, e.saver ? 3 : 8);
      smokes.forEach((tl, i) => {
        const from = ASKEL.STOP * k + i * 90;
        e.cc.add(e.host, {
          look: look(sm, sm.fw * sc * 1.2),
          pose: (n) => {
            const t = this.t(n);
            if (t < from) return { x: tl.p.x, y: tl.p.y, alpha: 0, col: 0 };
            const out = e.env.out();
            const fade = out === null ? 1 : Math.max(0, 1 - (n - out) / 900);
            if (fade <= 0) return null;
            return { x: tl.p.x, y: tl.p.y + 4, alpha: Math.min(1, (t - from) / 500) * fade * 0.6, col: frameOf(sm, t + i * 130), flip: i % 2 === 1 };
          },
        });
      });
      // (embers drifting down over the burnt ground)
      e.cc.add(e.host, ...stagePieces(STAGED.askel.embers, aim.x, aim.y + 30, sc, { loop: true, delay: (ASKEL.BLAST + 400) * k, mul: 1.1, kind: 'embers' }, e.glow, born, e.env));
    }
  }

  /** A puff of dust at a point, from `at` ms into the show. */
  private dustAt(x: number, y: number, at: number, mul: number, born: number, flip = false): void {
    const s = EPIC_SHEETS.dust;
    const key = `${Math.round(x)},${Math.round(y)},${at}`;
    if (this.dusted.has(key)) return;
    this.dusted.add(key);
    const sc = stageScale(this.e.k);
    this.e.cc.add(this.e.host, {
      look: look(s, s.fw * sc * mul),
      pose: (n) => {
        const t = n - born - at;
        if (t < 0) return { x, y, alpha: 0, col: 0 };
        if (t >= s.ms) return null;
        return { x, y: y + 2, alpha: 1, col: frameOf(s, t), flip };
      },
    });
  }

  /** The ground the torrent scorches: the sim's own (`coneGround`), where his burn is laid. */
  private coneTiles(): { u: number; v: number }[] {
    const { shape, e } = this;
    if (!shape.apex || shape.dir === undefined) return [];
    return coneGround(e.b, shape.apex, shape.dir, shape.half ?? 30, e.b.units.filter((x) => x.side === 'foe' && x.alive));
  }

  /** Where the creature stands, for the camera (page px, unframed). */
  standAt(): P | null {
    return this.geo?.stand ?? null;
  }
  mouth(): P | null {
    return this.mouthAt;
  }
}
