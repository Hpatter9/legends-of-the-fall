// A pool of little sheet sprites (puffs, sparks, trails, smoke) that fly, spin and fade on the fight's clock. Sprites are
// reused, not made fresh, and the count is capped, so a big fight stays cheap on a phone. Battery saver halves how many
// the effects ask for (`rate`), and the cap is lower too.

import { Container, Sprite, type Texture } from 'pixi.js';
import { paintSprite } from './cinematicArt';
import { boostedScale } from '../ultEpicRules';
import { BLEND_FROM_MS, blend, feels, softOut, swell } from './feelRules';

export interface Burst {
  frames: Texture[];
  /** The individual ability source, retained for material audits and comparison galleries. */
  art?: string;
  x: number;
  y: number;
  /** Size on screen (the sheet's frames are 32px). */
  scale?: number;
  /** Ms a frame stays up (default 70). */
  frameMs?: number;
  /** Ms to wait before it shows. */
  delay?: number;
  /** How long it lives (ms); default is one run through the frames. */
  life?: number;
  /** Repeat the frames for its whole life, instead of holding the last one. */
  loop?: boolean;
  /** Drift, in px per ms. */
  vx?: number;
  vy?: number;
  /** Pull down, in px per ms squared. */
  gravity?: number;
  /** Growth, in scale per ms. */
  grow?: number;
  /** Spin, in radians per ms. */
  spin?: number;
  rotation?: number;
  stretchX?: number;
  stretchY?: number;
  tint?: number;
  alpha?: number;
  add?: boolean;
  /** A big moment (a burst, a death): lets through a fuller cap than the small bits do. */
  prio?: boolean;
  /** Never refused, however full it is: a skill's own picture, of which there are a few at a time (BATTLE-FX). */
  must?: boolean;
  /** Keep its full strength to the end instead of thinning over its last third (BLENDER-FX: a rendered sheet's own frames carry its
   *  going, and a wind-up must be at its height as the blow lands). */
  solid?: boolean;
  /** ON-FIGHTER: drawn as it is, over whoever it lies on, with no copy under them: only for a flash of at most the rule's brief
   *  moment (a hit spark's first frames). */
  bare?: boolean;
  /** Its half-size on screen, for the FX-CLEAR cover (default: a 32px frame's at its scale; a painted 96px cell gives its own). */
  half?: number;
  /** BATTLE-SENSE: the part this is of a whole clip (`from` ms into its `of`), which opens and softens over all of it, about its anchor,
   *  (dx, dy) from its middle. */
  run?: { from: number; of: number; dx: number; dy: number };
}

interface Live {
  sp: Sprite;
  /** BATTLE-SENSE: the next picture, coming up through this one (`blend`). */
  next?: Sprite;
  b: Burst;
  scale: number;
  t: number;
  vy: number;
  frames: number;
  span: number;
  /** The `cover` multiplier, fixed when it starts. */
  k: number;
  /** Where its own drift has taken it, apart from the pose's lift (a painted still rises, falls and leans on top of this: `paintedPose`). */
  bx: number;
  by: number;
}

/** Whether a bit is drawn squashed (a ground ring): a turned squash would spin its ellipse, so it does not turn. */
const flatOf = (b: Burst): boolean => b.stretchX !== undefined && b.stretchY !== undefined && Math.abs(b.stretchX) !== Math.abs(b.stretchY);

export class Particles {
  readonly root = new Container();
  private live: Live[] = [];
  private pool: Sprite[] = [];
  /** How many a call should make (1, or half on battery saver). */
  density = 1;
  /** Most that can be on screen at once. */
  cap = 200;
  /** Reduced motion keeps painted shapes steady while retaining the cast and impact cues. */
  calm = false;
  /** FX-CLEAR: what a bit's alpha is multiplied by, from where it starts and its half-size (`Fx` thins those over a fighter,
   *  `overFighter.ts`); none: 1. */
  cover?: (x: number, y: number, half: number) => number;
  /** ON-FIGHTER (`onFighterRules.ts`): where a bit that lies over a fighter's body is ALSO drawn, at its full strength, under that
   *  body: the pools it is copied to (one over each row of the ground it covers, or the fighter's own layer) and how to carry the
   *  bit into each one's space (its origin `ox, oy` and scale `k`; `a`, how strongly the copy is drawn there, 1 when not given);
   *  null where it lies over no one. `flat`: the bit lies along the ground (a ring, a disc), as against one that rises. The copy here is then thinned by `cover`. */
  under?: (x: number, y: number, half: number, flat: boolean) => { to: Particles; ox: number; oy: number; k: number; a?: number }[] | null;
  /** ULT-EPIC: what the bits made now are scaled by (an ultimate's moment draws its effects about twice the size: `Fx.setEpic`); their
   *  drift and growth with them, so a burst spreads as far as it is big; capped, `boostedScale`). 1 the rest of the time. */
  boost = 1;

  /** Whether to make one of a thing that happens with chance `p` (this also scales it by the density). */
  rate(p: number): boolean {
    return Math.random() < p * this.density;
  }

  /** Make one, unless the cap is full (then nothing: a crowded moment just shows fewer). */
  spawn(b: Burst): void {
    if (!b.frames.length) return;
    if (this.boost !== 1) {
      const scale = boostedScale(b.scale ?? 1, this.boost, b.frames[0].orig.width);
      const k = scale / (b.scale ?? 1);
      b = { ...b, scale, ...(b.vx ? { vx: b.vx * k } : {}), ...(b.vy ? { vy: b.vy * k } : {}), ...(b.grow ? { grow: b.grow * k } : {}), ...(b.gravity ? { gravity: b.gravity * k } : {}), ...(b.half ? { half: b.half * k } : {}), ...(b.run ? { run: { ...b.run, dx: b.run.dx * k, dy: b.run.dy * k } } : {}) };
    }
    if (!b.must && this.live.length >= (b.prio ? this.cap * 1.3 : this.cap)) return;
    const low = b.bare ? null : this.under?.(b.x, b.y, b.half ?? 16 * (b.scale ?? 1) * Math.max(b.stretchX ?? 1, b.stretchY ?? 1, 1), flatOf(b));
    for (const one of low ?? []) {
      const k = one.k;
      one.to.calm = this.calm;
      one.to.spawn({ ...b, x: (b.x - one.ox) / k, y: (b.y - one.oy) / k, scale: (b.scale ?? 1) / k, ...(b.vx ? { vx: b.vx / k } : {}), ...(b.vy ? { vy: b.vy / k } : {}), ...(b.grow ? { grow: b.grow / k } : {}), ...(b.gravity ? { gravity: b.gravity / k } : {}), ...(b.half ? { half: b.half / k } : {}), ...(b.run ? { run: { ...b.run, dx: b.run.dx / k, dy: b.run.dy / k } } : {}), ...(one.a !== undefined ? { alpha: (b.alpha ?? 1) * one.a } : {}) });
    }
    const sp = this.pool.pop() ?? new Sprite();
    sp.anchor.set(0.5);
    sp.position.set(b.x, b.y);
    sp.rotation = b.rotation ?? 0;
    sp.tint = b.tint ?? 0xffffff;
    sp.blendMode = b.add ? 'add' : 'normal';
    sp.visible = b.delay ? false : true;
    const k = this.cover && !b.bare ? this.cover(b.x, b.y, b.half ?? 16 * (b.scale ?? 1) * Math.max(b.stretchX ?? 1, b.stretchY ?? 1, 1)) : 1;
    sp.alpha = (b.alpha ?? 1) * k;
    sp.texture = b.frames[0];
    sp.scale.set(b.scale ?? 1);
    const pose = paintSprite(sp, 0, b.life ?? b.frames.length * (b.frameMs ?? 70), b.scale ?? 1, b.rotation ?? 0, (b.alpha ?? 1) * k, b.loop ?? false, this.calm, flatOf(b));
    if (pose) sp.position.set(b.x + pose.dx * 32 * (b.scale ?? 1), b.y + pose.dy * 32 * (b.scale ?? 1));
    sp.scale.x *= b.stretchX ?? 1;
    sp.scale.y *= b.stretchY ?? 1;
    this.root.addChild(sp);
    const frameMs = b.frameMs ?? 70;
    // (a painted strip, not one of the surfaces that move by themselves (`paintSprite`), and none too quick to need it)
    let next: Sprite | undefined;
    if (!pose && !this.calm && b.frames.length > 1 && frameMs >= BLEND_FROM_MS && feels('smooth')) {
      next = this.pool.pop() ?? new Sprite();
      next.anchor.set(0.5);
      next.tint = b.tint ?? 0xffffff;
      next.blendMode = b.add ? 'add' : 'normal';
      next.visible = false;
      this.root.addChild(next);
    }
    this.live.push({ sp, next, b, scale: b.scale ?? 1, t: -(b.delay ?? 0), vy: b.vy ?? 0, frames: b.frames.length, span: b.life ?? b.frames.length * frameMs, k, bx: b.x, by: b.y });
  }

  /** Whether anything is playing or waiting to play. */
  get busy(): boolean {
    return this.live.length > 0;
  }

  /** Step every live one by `dt` ms; the ones that are done go back in the pool. */
  step(dt: number): void {
    const keep: Live[] = [];
    for (const p of this.live) {
      p.t += dt;
      if (p.t >= p.span) {
        this.retire(p.sp);
        if (p.next) this.retire(p.next);
        continue;
      }
      keep.push(p);
      if (p.t < 0) continue;
      const { b, sp } = p;
      sp.visible = true;
      p.vy += (b.gravity ?? 0) * dt;
      p.bx += (b.vx ?? 0) * dt;
      p.by += p.vy * dt;
      sp.position.set(p.bx, p.by);
      if (b.spin) sp.rotation += b.spin * dt;
      p.scale = Math.max(0.05, p.scale + (b.grow ?? 0) * dt);
      sp.scale.set(p.scale);
      const frameMs = b.frameMs ?? 70;
      const f = b.loop ? Math.floor(p.t / frameMs) % p.frames : Math.min(p.frames - 1, Math.floor(p.t / frameMs));
      sp.texture = b.frames[f];
      // (a fade over the last third, so a puff thins out instead of popping)
      const left = 1 - p.t / p.span;
      sp.alpha = (b.alpha ?? 1) * p.k * (b.solid ? 1 : Math.min(1, left * 3));
      const pose = paintSprite(sp, p.t, p.span, p.scale, (b.rotation ?? 0) + (this.calm ? 0 : (b.spin ?? 0) * p.t), (b.alpha ?? 1) * p.k, b.loop ?? false, this.calm, flatOf(b));
      if (pose) sp.position.set(p.bx + pose.dx * 32 * p.scale, p.by + pose.dy * 32 * p.scale);
      sp.scale.x *= b.stretchX ?? 1;
      sp.scale.y *= b.stretchY ?? 1;
      if (b.run && !this.calm && feels('smooth')) {
        // (one clip in two parts: it opens and softens over the whole of it)
        const k = (b.run.from + p.t) / b.run.of;
        const s = swell(k);
        sp.scale.x *= s;
        sp.scale.y *= s;
        sp.position.set(sp.position.x + b.run.dx * (s - 1), sp.position.y + b.run.dy * (s - 1));
        sp.alpha *= softOut(k);
      }
      if (p.next) {
        const { next } = p;
        const to = b.loop ? (f + 1) % p.frames : f + 1;
        const mix = to < p.frames ? blend(p.t / frameMs - Math.floor(p.t / frameMs)) : { now: 1, next: 0 };
        next.visible = mix.next > 0.01;
        if (next.visible) {
          next.texture = b.frames[to];
          next.position.copyFrom(sp.position);
          next.scale.copyFrom(sp.scale);
          next.rotation = sp.rotation;
          next.alpha = sp.alpha * mix.next;
        }
        sp.alpha *= mix.now;
      }
    }
    this.live = keep;
  }

  clear(): void {
    for (const p of this.live) {
      this.retire(p.sp);
      if (p.next) this.retire(p.next);
    }
    this.live = [];
  }

  private retire(sp: Sprite): void {
    sp.visible = false;
    sp.removeFromParent();
    this.pool.push(sp);
  }
}
