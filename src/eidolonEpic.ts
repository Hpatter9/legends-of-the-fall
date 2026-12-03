// EIDOLON-EPIC (docs/notes/eidolon-epic.md): an Eidolon's new call on the page, once its painting has crossed the screen: the creature
// comes on and performs its attack, its Blender effects laid where the sim's shape of the strike falls (`sim/eidolonShapes.ts`). The
// rules and times are `eidolonEpicRules.ts`; this draws them as pieces on the call's canvases (`callCanvas.ts`, EIDOLON-SMOOTH 2: no
// element a strip, nothing laid out a frame) and the ground's scorch on the board's own ground (`render/groundSheet.ts`, under every
// fighter). It never changes the battle: the call lets the strike's ticks through (`eidolonCall.ts`).
//
// Until the painted motion strips land, the creature is its painting, moved and posed by code (`askelPose`).

import type { Battle } from './sim/battle';
import type { StrikeShape } from './sim/eidolonShapes';
import { inCone } from './sim/eidolonShapes';
import { tileAt } from './sim/board';
import { holdImage, type CallCanvas, type Look } from './callCanvas';
import { stagePieces, stageScale, type CallEnv } from './callPieces';
import { scorchFrame, STAGED } from './eidolonStage';
import { ASKEL, askelGeo, figureSize, askelJet, askelPose, askelTrail, conePoints, EPIC_SHEETS, epicGlowUrl, epicUrl, type AskelGeo, type EpicSheet, type P } from './eidolonEpicRules';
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

/** Bring a creature's painting down to the size the show will draw it at on this screen, ahead (as the Eidolon is warmed). */
export const warmFigure = (src: string): string => scaledFigure(src, figureSize(innerWidth, innerHeight));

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
  }

  /** Each frame, with the call's clock (after the call too, while the ground cools): the ground's scorch and its own sounds. */
  step(now: number): void {
    const t = this.t(now);
    const look = STAGED.askel;
    const frames = groundFrames(look.scorch);
    // (the scorch is laid three tiles a frame from the time he rears, unseen until the torrent reaches it)
    if (this.toLay.length && frames && t >= ASKEL.REAR * this.e.pace) {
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
      const i = age < 0 ? -2 : scorchFrame(look, age * 0.55, this.e.reduced);
      if (i === -1) {
        c.sp.destroy();
        continue;
      }
      live = true;
      c.sp.visible = i >= 0;
      if (i >= 0 && frames) c.sp.texture = frames[i];
    }
    this.sounds(t);
    if (!live && t > ASKEL.END * this.e.pace + 500) this.done = true;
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
    if (this.id !== 'askel') return;
    at('dash', ASKEL.SPRINT, 'dash');
    at('rear', ASKEL.REAR + 200, 'crackle');
    at('blast', ASKEL.BLAST, 'fireWhoosh');
    at('roar', ASKEL.BLAST + ASKEL.REACH_MS, 'fireBoom');
    at('away', ASKEL.AWAY + 200, 'dash');
  }

  /** A hit of the strike has landed (the call's beat). */
  hit(i: number): void {
    if (i !== 0) return;
    if (this.e.shake && !this.e.reduced) this.e.fx?.rumble(0.6);
  }

  /** Take everything off the board. */
  drop(): void {
    for (const c of this.scorch) if (!c.sp.destroyed) c.sp.destroy();
    this.scorch = [];
    this.done = true;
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
    // (his shadow, then him)
    const shadow: Look = { src: shadowUrl(), cols: 1, w: Math.round(g.size * 0.9), h: Math.round(g.size * 0.28), ox: 0.5, oy: 0.5 };
    const fig: Look = { src: scaledFigure(e.figure, g.size), cols: 1, w: g.size, h: g.size, ox: 0.5, oy: 0.95 };
    const poseAt = (n: number) => {
      const t = this.t(n);
      const p = askelPose(g, t, k);
      if (!p) return null;
      if (e.reduced) return { ...p, x: g.stand.x, squash: 1, rot: 0, lift: 0, shake: 0, alpha: Math.max(0, Math.min(1, t / 300, (ASKEL.GONE * k - t) / 300)) };
      return p;
    };
    e.cc.add(e.host, {
      look: shadow,
      pose: (n) => {
        const p = poseAt(n);
        return p && { x: p.x, y: p.y + 2, alpha: p.alpha * (1 - Math.min(0.6, p.lift / (g.size * 0.3))), col: 0, sx: p.squash };
      },
    });
    e.cc.add(e.host, {
      look: fig,
      pose: (n) => {
        const p = poseAt(n);
        if (!p) return null;
        return { x: p.x + p.shake, y: p.y - p.lift, alpha: p.alpha, col: 0, flip: p.face === 1, rot: (p.face * p.rot * Math.PI) / 180, sx: p.squash };
      },
    });
    // (where the torrent leaves him: his jaws, in front of his chest as he drops to his forepaws)
    const face = aim.x >= g.stand.x ? 1 : -1;
    const mouth = { x: g.stand.x + face * g.size * 0.3, y: g.stand.y - g.size * 0.42 };
    this.mouthAt = mouth;
    // (the fire gathering in his throat as he rears: the tile fire, small, at his jaws)
    if (!e.reduced) e.cc.add(e.host, ...stagePieces(fire, mouth.x - face * g.size * 0.05, mouth.y + 18, sc, { delay: (ASKEL.REAR + 250) * k, ms: (ASKEL.BLAST - ASKEL.REAR - 250) * k, mul: 0.55 }, e.glow, born, e.env));
    // (the dust he throws up: skidding to a stop, dropping onto his forepaws, wheeling away)
    const dust = (x: number, y: number, at: number, mul: number, flip = false) => this.dustAt(x, y, at * k, mul, born, flip);
    if (!e.reduced) {
      dust(g.stand.x + (g.stand.x >= g.from.x ? 1 : -1) * g.size * 0.2, g.stand.y, ASKEL.SKID, 0.8, g.stand.x < g.from.x);
      dust(g.stand.x + face * g.size * 0.2, g.stand.y, ASKEL.BLAST - 60, 0.95);
      dust(g.stand.x, g.stand.y, ASKEL.AWAY + 160, 0.75, face > 0);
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
      return { x: mouth.x, y: mouth.y, alpha: j.alpha, col: frameOf(jet, t), rot: left ? ang - Math.PI : ang, flip: left, sx: Math.max(0.04, j.reach) };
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
      const smokes = tiles.filter((_, i) => i % 3 === 1).slice(0, e.saver ? 3 : 8);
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
            return { x: tl.p.x, y: tl.p.y + 4, alpha: Math.min(1, (t - from) / 500) * fade * 0.85, col: frameOf(sm, t + i * 130), flip: i % 2 === 1 };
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

  /** The board's tiles in the sim's cone (Askel's) that the torrent scorches: those among the foes (within two tiles of one), never the
   *  far reach of the cone over the heroes' ground. */
  private coneTiles(): { u: number; v: number }[] {
    const { shape, e } = this;
    if (!shape.apex || shape.dir === undefined) return [];
    const foes = e.b.units.filter((x) => x.side === 'foe' && x.alive);
    const near = (u: number, v: number) => foes.some((f) => Math.max(Math.abs(f.u - u), Math.abs(f.v - v)) <= 2);
    const out: { u: number; v: number }[] = [];
    for (let v = 0; v < e.b.board.d; v++)
      for (let u = 0; u < e.b.board.w; u++) if (tileAt(e.b.board, u, v) && near(u, v) && inCone(shape.apex, shape.dir, shape.half ?? 30, { u, v })) out.push({ u, v });
    return out;
  }

  /** Where the creature stands, for the camera (page px, unframed). */
  standAt(): P | null {
    return this.geo?.stand ?? null;
  }
  mouth(): P | null {
    return this.mouthAt;
  }
}
