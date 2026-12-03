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
import { HOWL_MOUTH, ASKEL_REAR, HOWL_TIP, ASKEL_BLAST, ASKEL_MOUTH, stripBox, stripPoint, MOTIONS, motionAt, motionUrl, type MotionStrip, ASKEL, EPIC_GROUND, askelGeo, AURELAN, chainAt, charge, eyesOpen, headGeo, headOut, nightOf, VAELKHAR, GORM, gormGeo, gormPose, staffHead, tossOf, VOLTARA, voltaraPose, aurelanGeo, aurelanPose, browOf, figureSize, askelJet, askelPose, askelTrail, conePoints, EPIC_SHEETS, epicGlowUrl, epicUrl, epicTimes, NIVRA, nivraGeo, nivraPose, whiteOut, type AskelGeo, type EpicSheet, type P, type Pose as CreaturePose } from './eidolonEpicRules';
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
  return scaledFigure(src, figureSize(innerWidth, innerHeight));
}

/** EIDOLON-EPIC 2: his torrent drawn this much thicker than its sheet (its length kept): black fire reads as a stick at the sheet's own
 *  girth, where the violet did not. */
const TORRENT_GIRTH = 1.9;
const look = (s: EpicSheet, w: number, glow = false): Look => ({ src: glow ? epicGlowUrl(s) : epicUrl(s), cols: s.n, w: Math.round(w), h: Math.round((w * s.fh) / s.fw), ox: s.ox, oy: s.oy, ...(glow ? { bright: true } : { crisp: true }) });
const frameOf = (s: EpicSheet, ms: number): number => (s.loop ? Math.floor((((ms % s.ms) + s.ms) % s.ms) / (s.ms / s.n)) : Math.min(s.n - 1, Math.max(0, Math.floor(ms / (s.ms / s.n)))));

/** One show playing. Its clock is the call's piece clock from the moment it began (so it freezes with the call on the blow), and it
 *  goes on after the call as the scorched ground cools under the fight. */
export class EpicRun {
  private base = 0;
  private scorch: { sp: GroundSprite; at: number }[] = [];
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

  /** Begin, at the call's clock `now` (the painting has just gone). */
  start(now: number): void {
    this.base = now;
    if (this.id === 'askel') this.askel(now);
    else if (this.id === 'aurelan') this.aurelan(now);
    else if (this.id === 'nivra') this.nivra(now);
    else if (this.id === 'voltara') this.voltara(now);
    else if (this.id === 'gorm') this.gorm(now);
    else if (this.id === 'vaelkhar') this.vaelkhar(now);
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
      for (const tl of this.toLay.splice(0, 3)) {
        const t0 = tileAt(this.e.b.board, tl.u, tl.v);
        const layer = this.e.fx?.groundAt(tl.u, tl.v);
        if (!t0 || !layer) continue;
        const [x, y] = tileTop(tl.u, tl.v, t0.h);
        const sp = groundDecal(look.scorch, frames, layer, x, y, (tl.u * 7 + tl.v * 13) % 2 === 1);
        sp.visible = false;
        this.scorch.push({ sp, at: tl.at });
      }
    }
    let live = this.toLay.length > 0;
    for (const c of this.scorch) {
      if (c.sp.destroyed) continue;
      // (the scorch smoulders through the show and well into the fight: its hot frames held longer than the staged blow's)
      const age = t - c.at;
      const i = age < 0 ? -2 : scorchFrame(look, age * this.cool, this.e.reduced);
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
    this.night(t);
    this.tosses(t);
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
      for (let i = 0; i < 4; i++) at(`pylon${i}`, VOLTARA.PYLON + i * VOLTARA.PYLON_GAP + 180, 'block');
      at('arcs', VOLTARA.ARCS, 'crackle');
      at('bolt', VOLTARA.BOLT, 'thunder');
      at('hit', VOLTARA.HIT, 'ultImpact');
      at('key', VOLTARA.KEY + 50, 'tap');
      at('walk', VOLTARA.WALK + 200, 'steps');
      return;
    }
    if (this.id === 'gorm') {
      at('rumble', GORM.MOUND, 'earthRumble');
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
      for (const [i, ms] of [600, 1500, 2400, 3300].entries()) at(`beat${i}`, ms, 'deathThud');
      for (let i = 0; i < Math.min(4, this.chained); i++) at(`chain${i}`, chainAt(i, this.chained) + 300, 'block');
      at('eyes', V.EYES, 'shadowHum');
      at('roar', V.ROAR, 'sceneBoss');
      at('breath', V.BREATH, 'windGust');
      at('torrent', V.TORRENT, 'fireWhoosh');
      at('hit', V.HIT, 'ultImpact');
      at('letgo', V.LETGO, 'deathBurn');
      if (t >= V.ROAR * k && !this.heard.has('roarShake')) {
        this.heard.add('roarShake');
        if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.7);
      }
      return;
    }
    if (this.id !== 'askel') return;
    at('dash', ASKEL.SPRINT, 'dash');
    at('rear', ASKEL.REAR + 200, 'crackle');
    at('blast', ASKEL.BLAST, 'fireWhoosh');
    at('roar', ASKEL.BLAST + ASKEL.REACH_MS, 'fireBoom');
    at('howl', ASKEL.HOWL + 120, 'wolfHowl');
    at('away', ASKEL.AWAY + 200, 'dash');
  }

  /** A hit of the strike has landed (the call's beat): the shake, on the big impacts only. */
  hit(i: number): void {
    if (!this.e.shake || this.e.reduced) return;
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
    this.nightEl?.remove();
    this.nightEl = null;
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
      return { x, y, alpha: max * fade * fadeOut * ra, col, flip: o.flip, ...(o.rot ? { rot: o.rot } : {}), ...(o.sy ? { scale: 1, sx: 1 / o.sy } : {}) };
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
          return { x: p.x, y: p.y + 2, alpha: p.alpha * Math.max(0, 1 - p.lift / (size * 0.9)), col: 0, sx: p.squash };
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
        return { x: p.x + p.shake, y: p.y - p.lift, alpha: p.alpha, col: 0, flip, rot: (p.face * p.rot * Math.PI) / 180, sx: p.squash };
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
          const alpha = m.seg.anchor ? Math.min(1, p.alpha + (m.seg.anchor === 'start' ? 1 : 0)) : p.alpha;
          // (a held stand-in pose is tipped as the code's pose leans: Askel's head thrown back to howl, about his feet)
          const rot = m.seg.mode === 'hold' ? (p.face * p.rot * Math.PI) / 180 : 0;
          return { x: at.x + p.shake, y: at.y - (m.seg.ground ? 0 : p.lift), alpha, col: e.reduced && m.seg.mode === 'loop' ? 0 : m.frame, flip, ...(rot ? { rot } : {}) };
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
    if (this.id !== 'voltara') return;
    const a = charge(t, this.e.pace) * (this.e.reduced ? 0.15 : 0.3);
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

  /** Vaelkhar's night: the field drops to deep violet, and comes back. */
  private nightEl: HTMLElement | null = null;
  private night(t: number): void {
    if (this.id !== 'vaelkhar') return;
    const a = nightOf(t, this.e.pace) * (this.e.reduced ? 0.45 : 0.78);
    if (!this.nightEl && a > 0) {
      const d = document.createElement('i');
      d.className = 'ecNight';
      this.e.layer.insertBefore(d, this.e.layer.firstChild?.nextSibling ?? null);
      this.nightEl = d;
    }
    if (this.nightEl) this.nightEl.style.opacity = a.toFixed(3);
  }

  /* ------------------------------------------------------------------ Vaelkhar */

  /** How many foes the chains pin (for the snaps' sounds). */
  private chained = 0;

  private vaelkhar(now: number): void {
    const { e, shape } = this;
    const W = innerWidth;
    const H = innerHeight;
    const k = e.pace;
    const V = VAELKHAR;
    void now;
    const mid = e.page(shape.mid.u, shape.mid.v);
    if (!mid) return;
    const sc = stageScale(e.k);
    const byId = new Map(e.b.units.map((u) => [u.id, u]));
    const foes = shape.order.map((id) => byId.get(id)).filter((f): f is NonNullable<typeof f> => !!f && f.alive).slice(0, e.saver ? 5 : 9);
    const spots = foes.map((f) => ({ f, p: e.page(f.u, f.v) })).filter((x): x is { f: (typeof foes)[number]; p: P } => !!x.p);
    this.chained = spots.length;
    // (each foe in its own cold spotlight as the night falls, flickering at the roar)
    const spot = EPIC_SHEETS.spot;
    spots.forEach(({ p }, i) => {
      const pose = (n: number) => {
        const t = this.t(n);
        const a = nightOf(t, k);
        if (t > V.DAY * k) return null;
        const flick = t > V.ROAR * k && t < (V.ROAR + 300) * k && !e.reduced ? 0.5 + 0.5 * Math.abs(Math.sin(t * 0.06)) : 1;
        return { x: p.x, y: p.y + 2, alpha: a * flick * 0.5, col: e.reduced ? 0 : Math.floor((t + i * 113) / (spot.ms / spot.n)) % spot.n };
      };
      e.cc.add(e.host, { look: look(spot, spot.fw * sc * 0.6), pose });
    });
    // (the chains: each foe's shadow smokes, a chain coils up out of it and pins it with a snap and a puff of black mist; taut and
    // glowing as he breathes; crumbling to ash as the dark lets go)
    const ch = EPIC_SHEETS.chain;
    spots.forEach(({ p }, i) => {
      const at = chainAt(i, spots.length) * k;
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.smoulder, p.x, p.y + 4, EPIC_SHEETS.smoulder.fw * sc, at - 200 * k, { until: at + 400 * k, alpha: 0.9 });
      const pose = (n: number) => {
        const t = this.t(n);
        if (t < at) return { x: p.x, y: p.y, alpha: 0, col: 0 };
        if (t > (V.LETGO + 500) * k) return null;
        const tt = t - at;
        const fd = (ch.ms * k) / ch.n;
        const taut = t >= V.BREATH * k;
        const col = e.reduced ? 9 : !taut ? Math.min(7, Math.floor(tt / fd)) : 8 + (Math.floor(tt / fd) % 4);
        const fade = 1 - Math.max(0, (t - V.LETGO * k) / (500 * k));
        return { x: p.x, y: p.y + 2, alpha: fade, col };
      };
      e.cc.add(e.host, { look: look(ch, ch.fw * sc * 1.05), pose });
      if (!e.reduced) {
        this.sheetAt(EPIC_SHEETS.darkpuff, p.x, p.y, EPIC_SHEETS.darkpuff.fw * sc * 0.8, at + 300 * k);
        this.sheetAt(EPIC_SHEETS.ash, p.x, p.y, EPIC_SHEETS.ash.fw * sc * 0.9, V.LETGO * k, { until: (V.LETGO + 1400) * k, alpha: 0.9 });
      }
    });
    // (the king behind the dark: his eyes open high behind the foes; his head slides forward out of the black)
    const hg = headGeo(mid, W, H);
    const headSrc = headFigure(e.figure, hg.w);
    const hh = Math.round(hg.w * HEAD_CROP);
    e.cc.add(e.host, {
      look: { src: headSrc, cols: 1, w: hg.w, h: hh, ox: 0.5, oy: 0.5 },
      pose: (n) => {
        const t = this.t(n);
        if (t > (V.SINK + 1000) * k) return null;
        const o = headOut(t, k);
        const jolt = t > V.ROAR * k && t < (V.ROAR + 250) * k && !e.reduced ? 3 * Math.sin(t * 0.4) : 0;
        if (paintedNow(n)) return { x: hg.at.x, y: hg.at.y, alpha: 0, col: 0 };
        return { x: hg.at.x + jolt, y: hg.at.y - (1 - o) * hg.w * 0.08, alpha: o, col: 0, scale: e.reduced ? 1 : 0.86 + 0.14 * o };
      },
    });
    // (his painted strips, once decoded: the eyes in the dark, the head coming out, the roar, the breath, the sinking back; the posed
    // painting and the rendered eyes stand in until then)
    const strips = MOTIONS.vaelkhar;
    const paintedNow = (n: number) => {
      const m = motionAt('vaelkhar', this.t(n), k);
      if (!m) return null;
      const im = holdImage(motionUrl(m.seg.strip));
      return im.complete && im.naturalWidth > 0 ? m : null;
    };
    for (const sp of new Map(strips.map((g) => [g.strip.name, g.strip])).values()) {
      const w = Math.round(hg.w * 1.05);
      e.cc.add(e.host, {
        look: { src: motionUrl(sp), cols: sp.n, w, h: w, ox: 0.5, oy: 0.5 },
        pose: (n) => {
          const t = this.t(n);
          if (t > (V.SINK + 1400) * k) return null;
          const m = paintedNow(n);
          if (!m || m.seg.strip !== sp) return { x: hg.at.x, y: hg.at.y, alpha: 0, col: 0 };
          const jolt = t > V.ROAR * k && t < (V.ROAR + 250) * k && !e.reduced ? 3 * Math.sin(t * 0.4) : 0;
          // (the last of his sinking fades with the night, so no dark shape is left over the day)
          const fade = 1 - Math.max(0, Math.min(1, (t - (V.SINK + 900) * k) / (400 * k)));
          return { x: hg.at.x + jolt, y: hg.at.y - hg.w * 0.06, alpha: fade, col: m.frame };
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
      // (in the dark before his head shows, and as it sinks away: while his head is out, his own painted eyes are seen)
      const lit = paintedNow(n) ? 0 : Math.min(1, o * 1.6) * (1 - headOut(t, k));
      return { x: eyesAt.x, y: eyesAt.y, alpha: lit, col: Math.min(ey.n - 1, Math.round(o * 8)) + (o > 0.99 && !e.reduced ? Math.floor(t / 120) % 3 : 0) };
    };
    e.cc.add(e.host, { look: look(ey, hg.w * 0.34, true), pose: eyePose }, { look: look(ey, hg.w * 0.34), pose: eyePose });
    // (the roar's ring of dust and black mist blowing out over the foes' ground)
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.mistring, mid.x, mid.y, EPIC_SHEETS.mistring.fw * sc * 1.1, V.ROAR * k);
    // (he draws breath: violet light gathering in his throat; then one torrent of black fire down onto the chained foes)
    const mouth = { x: hg.at.x, y: hg.at.y + hh * 0.18 };
    const vg = EPIC_SHEETS.voidglow;
    this.sheetAt(vg, mouth.x, mouth.y, vg.fw * sc * 1.1, V.BREATH * k, { until: (V.TORRENT + 300) * k, loopFrom: 8, hold: 10 });
    const bf = EPIC_SHEETS.blackfire;
    const ang = Math.atan2(mid.y - mouth.y, mid.x - mouth.x);
    const reach = Math.hypot(mid.x - mouth.x, mid.y - mouth.y) * 1.25;
    const left = Math.cos(ang) < 0;
    e.cc.add(e.host, {
      look: look(bf, reach),
      pose: (n) => {
        const t = this.t(n);
        if (t < V.TORRENT * k) return { x: mouth.x, y: mouth.y, alpha: 0, col: 0 };
        if (t > (V.LETGO + 200) * k) return null;
        const r = e.reduced ? 1 : Math.min(1, (t - V.TORRENT * k) / (160 * k));
        const a = 1 - Math.max(0, (t - (V.LETGO - 200) * k) / (400 * k));
        return { x: mouth.x, y: mouth.y, alpha: a, col: e.reduced ? 4 : Math.floor(t / ((bf.ms * k) / bf.n)) % bf.n, rot: left ? ang - Math.PI : ang, flip: left, scale: TORRENT_GIRTH, sx: Math.max(0.04, r) / TORRENT_GIRTH };
      },
    });
    // (each foe bursts in black flame where it stands, nearest him first, so the blow is seen travelling out; a black ring burnt under
    // each; violet embers rising after)
    const bb = EPIC_SHEETS.blackburst;
    const ring: { u: number; v: number; at: number }[] = [];
    spots.forEach(({ f, p }, i) => {
      const at = (V.HIT - 50 + i * V.BURST_GAP) * k;
      this.sheetAt(bb, p.x, p.y, bb.fw * sc * 0.75, at, { hold: 4 });
      ring.push({ u: f.u, v: f.v, at });
    });
    this.layGround(ring);
    if (!e.reduced) e.cc.add(e.host, ...stagePieces(STAGED.vaelkhar.embers, mid.x, mid.y + 30, sc, { loop: true, delay: V.LETGO * k, mul: 1.1, kind: 'embers' }, e.glow, now, e.env));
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
    // (the four pylons, one at each corner of the cage, hammered in one after another, nearest her first; then humming)
    const corners = [e.page(cage.u0, cage.v0), e.page(cage.u1, cage.v0), e.page(cage.u1, cage.v1), e.page(cage.u0, cage.v1)].filter((p): p is P => !!p);
    if (corners.length !== 4) return;
    const order = corners.map((p, i) => ({ p, i })).sort((a, c) => Math.hypot(a.p.x - g.stand.x, a.p.y - g.stand.y) - Math.hypot(c.p.x - g.stand.x, c.p.y - g.stand.y));
    const py = EPIC_SHEETS.pylon;
    const fall = new Map<number, number>();
    order.forEach(({ p, i }, n) => {
      const at = (V.PYLON + n * V.PYLON_GAP) * k;
      fall.set(i, at);
      this.sheetAt(py, p.x, p.y, py.fw * sc * 1.05, at, { loopFrom: 6, until: (V.GONE - 300) * k, hold: 7 });
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.dust, p.x, p.y, EPIC_SHEETS.dust.fw * sc * 0.55, at + 180 * k);
      // (after the discharge the pylons smoke)
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.smoulder, p.x, p.y - py.fh * sc * 0.55, EPIC_SHEETS.smoulder.fw * sc, (V.HIT + 100) * k, { until: (V.GONE - 300) * k, alpha: 0.8, flip: n % 2 === 1 });
    });
    // (the arcs: pylon to pylon round the cage, each leaping across as its turn comes, all crackling until the discharge)
    const arc = EPIC_SHEETS.arc;
    for (let j = 0; j < 4; j++) {
      const a = corners[j];
      const c = corners[(j + 1) % 4];
      const top = py.fh * sc * 0.72;
      const x0 = a.x, y0 = a.y - top, x1 = c.x, y1 = c.y - top;
      const len = Math.hypot(x1 - x0, y1 - y0);
      const ang = Math.atan2(y1 - y0, x1 - x0);
      const from = (V.ARCS + j * V.ARC_GAP) * k;
      const to = (V.HIT + 120) * k;
      const pose = (n: number) => {
        const t = this.t(n);
        if (t < from) return { x: x0, y: y0, alpha: 0, col: 0 };
        if (t > to) return null;
        const reach = e.reduced ? 1 : Math.min(1, (t - from) / (90 * k));
        // (it brightens as the charge builds, and blazes as the bolt falls)
        const al = t >= V.BOLT * k ? 1 : 0.65 + 0.35 * charge(t, k);
        return { x: x0, y: y0, alpha: al, col: e.reduced ? 2 : Math.floor(t / ((arc.ms * k) / arc.n)) % arc.n, rot: ang, sx: reach * (len / Math.max(1, arc.fw * sc)), scale: 1 };
      };
      e.cc.add(e.host, { look: look(arc, arc.fw * sc, true), pose }, { look: look(arc, arc.fw * sc), pose });
    }
    // (static motes rising in the cage as it charges)
    if (!e.reduced) this.sheetAt(EPIC_SHEETS.motes, centre.x, centre.y + 10, EPIC_SHEETS.motes.fw * sc * 1.4, V.ARCS * k, { until: (V.HIT + 300) * k, alpha: 0.9 });
    // (the bolt out of the sky into her staff, and the discharge at the cage's middle and at every pylon)
    const bolt = EPIC_SHEETS.bolt;
    const head = staffHead(g, { x: g.stand.x, y: g.stand.y, face: centre.x >= g.stand.x ? 1 : -1, squash: 1, rot: 0, lift: g.size * 0.05, alpha: 1, heat: 0, shake: 0 });
    this.sheetAt(bolt, head.x, head.y, bolt.fw * sc * 1.2, V.BOLT * k, { hold: 4 });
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
    const g = gormGeo(from, ahead, W, H);
    const face: 1 | -1 = ahead.x >= g.stand.x ? 1 : -1;
    const sc = stageScale(e.k);
    // (the mound heaving up where he will rise, dust pouring off)
    const mound = EPIC_SHEETS.mound;
    this.sheetAt(mound, g.mound.x, g.mound.y, mound.fw * sc * 1.1, G.MOUND * k, { until: (G.BUILT + 300) * k, hold: 10 });
    const poseOf = (t: number) => {
      const p = gormPose(g, face, t, k);
      if (p && e.reduced) return { ...p, x: g.stand.x, y: g.stand.y, lift: 0, rot: 0, squash: 1, shake: 0, alpha: Math.max(0, Math.min(1, (t - G.RISE * k) / 300, ((G.CRUMBLE + 700) * k - t) / 300)) };
      return p;
    };
    this.creature(g.size, poseOf, false, true, (G.RISE + 20) * k, face === 1);
    if (!e.reduced) {
      this.sheetAt(EPIC_SHEETS.dust, g.mound.x, g.mound.y, EPIC_SHEETS.dust.fw * sc * 1.2, (G.RISE + 300) * k);
      this.sheetAt(EPIC_SHEETS.dust, g.step1.x, g.step1.y, EPIC_SHEETS.dust.fw * sc, G.STEP1 * k);
      this.sheetAt(EPIC_SHEETS.dust, g.stand.x, g.stand.y, EPIC_SHEETS.dust.fw * sc, G.STEP2 * k);
      this.sheetAt(EPIC_SHEETS.dust, g.stand.x + face * g.size * 0.35, g.stand.y, EPIC_SHEETS.dust.fw * sc * 1.2, G.SLAM * k);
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
      if (!e.reduced) this.sheetAt(EPIC_SHEETS.gravel, p.x, p.y, EPIC_SHEETS.gravel.fw * sc, at(x.d));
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
    // (the sun on his brow: kindling at his head as he lifts it, blazing through the rear and the slam)
    const em = EPIC_SHEETS.emblem;
    const browPose = (n: number) => {
      const t = this.t(n);
      if (t < A.EMBLEM * k) return { x: 0, y: 0, alpha: 0, col: 0 };
      if (t > A.FULL * k) return null;
      const p = aurelanPose(g, t, k);
      if (!p) return null;
      const b = e.reduced ? browOf(g, { ...p, x: g.land.x, y: g.land.y, lift: 0 }) : browOf(g, p);
      const tt = t - A.EMBLEM * k;
      const fd = (em.ms * k) / em.n;
      const col = e.reduced ? em.n - 1 : tt < em.ms * k ? Math.floor(tt / fd) : 7 + (Math.floor(tt / fd) % 5);
      return { x: b.x, y: b.y, alpha: p.alpha, col: Math.min(em.n - 1, col) };
    };
    e.cc.add(e.host, { look: look(em, em.fw * sc * 0.9, true), pose: browPose }, { look: look(em, em.fw * sc * 0.9), pose: browPose });
    // (the column: a thread of light falls on the foes' middle, swells, and burns on into the white-out)
    const col = EPIC_SHEETS.column;
    this.sheetAt(col, centre.x, centre.y + 4, col.fw * sc * 0.85, A.COLUMN * k, { loopFrom: 8, until: A.BACK * k, hold: 10 });
    // (its wave racing out over the ground: the foes it reaches take the hit, the nearer the harder)
    const wv = EPIC_SHEETS.lightwave;
    this.sheetAt(wv, centre.x, centre.y, wv.fw * sc * 0.72, A.WAVE * k, { hold: 6 });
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
      if (!e.reduced && i % 3 === 0) this.sheetAt(EPIC_SHEETS.steam, wl.p.x, wl.p.y - 6, EPIC_SHEETS.steam.fw * sc, rise + 300 * k, { until: brk, alpha: 0.8 });
    });
    // (the dive's eruption at the middle: the shatter)
    const burst = EPIC_SHEETS.iceburst;
    this.sheetAt(burst, centre.x, centre.y + 6, burst.fw * sc * 1.15, (N.HIT2 - 30) * k, { hold: 5 });
    // (the ground inside the ring frosted over under the foes, steam curling off it afterwards)
    const foes = e.b.units.filter((x) => x.side === 'foe' && x.alive);
    const tiles: { u: number; v: number; at: number }[] = [];
    for (let v = 0; v < e.b.board.d; v++)
      for (let u = 0; u < e.b.board.w; u++) {
        if (!tileAt(e.b.board, u, v) || Math.max(Math.abs(u - cu), Math.abs(v - cvv)) > R) continue;
        if (!foes.some((f) => Math.max(Math.abs(f.u - u), Math.abs(f.v - v)) <= 1)) continue;
        tiles.push({ u, v, at: (N.SLAP + Math.max(Math.abs(u - cu), Math.abs(v - cvv)) * 60) * k });
      }
    this.layGround(tiles);
    if (!e.reduced) {
      tiles.filter((_, i) => i % 3 === 1).slice(0, e.saver ? 3 : 7).forEach((tl, i) => {
        const p = e.page(tl.u, tl.v);
        if (p) this.sheetAt(EPIC_SHEETS.steam, p.x, p.y + 4, EPIC_SHEETS.steam.fw * sc * 1.1, (N.HIT2 + 250 + i * 90) * k, { until: (N.END + 1500) * k, flip: i % 2 === 1, alpha: 0.85 });
      });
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
    // (EIDOLON-EPIC 3: the howl: embers and little flames rising from his throat as his head goes back)
    if (!e.reduced) {
      const pl = EPIC_SHEETS.plume;
      // (his jaws as his head is tipped back, about his feet: `HOWL_TIP`)
      const tip = (-face * HOWL_TIP * Math.PI) / 180;
      const jaws = stripPoint('askel', ASKEL_REAR, g.size, HOWL_MOUTH, g.stand, foesRight);
      const dx = jaws.x - g.stand.x;
      const dy = jaws.y - g.stand.y;
      const throat = { x: g.stand.x + dx * Math.cos(tip) - dy * Math.sin(tip), y: g.stand.y + dx * Math.sin(tip) + dy * Math.cos(tip) };
      this.sheetAt(pl, throat.x, throat.y + g.size * 0.04, pl.fw * sc * 1.3, (ASKEL.HOWL + 150) * k, { until: (ASKEL.HOWL_END - 150) * k });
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
