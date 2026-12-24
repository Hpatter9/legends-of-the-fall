// KING-CASTS (docs/notes/king-casts.md): the king's casts on the field, each spell travelling its own way and each ruler's flourish on it
// (the rules are `kingCastRules.ts`). Looks only: the sim's spell has already landed as it was cast (`fx.ts` draws its own effect where it
// strikes); this is the king sending it. Drawn from the painted pieces (`tools/battle-fx/paint.py`; the sigils `tools/blender-fx/king-casts/`, served as `ui/king-casts/`): a few
// sprites a cast, kept in a pool and only moved, framed and faded each frame (COOL-RUN). Reduced motion: no travel, a still glow where it
// lands and a steady sigil.

import { Container, Rectangle, Sprite, Texture } from 'pixi.js';
import castMeta from '../art/fx/king-casts/casts.json';
import { loadImage } from './loadImage';
import {
  castLife, castTints, DROP_HANG, dropAt, easeIn, easeOut, fallFrom, LOOPS, lobAt, PIECES, scatter, sigilAt, sigilOf, stagger, swarmAt, WAY_MS, weaveAt,
  type CastLook, type Piece, type Pt,
} from '../kingCastRules';

const META = castMeta as unknown as { cell: number; frames: number; beam: [number, number]; bolts: number; sigil: number };
const FR = META.frames;

/** The sheets, cut into frames once loaded (null until then). */
let elements: Texture[][] | null = null;
let beams: Texture[] | null = null;
let sigils: Texture[] | null = null;
let asked = false;
function load(): void {
  if (asked) return;
  asked = true;
  const cut = (img: HTMLImageElement | ImageBitmap, w: number, h: number, rows: number, cols: number, fine = 1): Texture[][] => {
    const base = Texture.from(img as HTMLImageElement);
    // (BATTLE-FX: the painted pieces are drawn at twice the board's pixels)
    base.source.resolution = fine;
    return Array.from({ length: rows }, (_, r) => Array.from({ length: cols }, (_, c) => new Texture({ source: base.source, frame: new Rectangle(c * w, r * h, w, h) })));
  };
  void loadImage('ui/king-casts/elements.webp').then((img) => void (elements = cut(img, META.cell, META.cell, PIECES.length, FR, 2)), () => {});
  void loadImage('ui/king-casts/beams.webp').then((img) => void (beams = cut(img, META.beam[0], META.beam[1], 1, META.bolts + 1, 2)[0]), () => {});
  void loadImage('ui/king-casts/sigils.webp').then((img) => void (sigils = cut(img, META.sigil, META.sigil, 1, 10)[0]), () => {});
}

/** A piece's frame: a loop by the time, a life by its share. */
function tex(p: Piece, f: number): Texture | null {
  if (p === 'bolt' || p === 'pillar') return beams ? beams[p === 'pillar' ? META.bolts : Math.abs(Math.floor(f)) % META.bolts] : null;
  if (!elements) return null;
  const row = elements[PIECES.indexOf(p)];
  return row ? row[Math.max(0, Math.min(FR - 1, Math.floor(f)))] : null;
}
const loopFrame = (ms: number) => Math.floor(ms / 70) % FR;
const lifeFrame = (k: number) => Math.min(FR - 1, Math.floor(Math.max(0, k) * FR));
/** Pieces that stand on the ground (laid at a target's feet), and those that hang at a body's middle. */
const GROUND: ReadonlySet<Piece> = new Set<Piece>(['ring', 'vortex', 'vine', 'dome', 'pillar', 'bolt']);
const BODY = 16;
/** How much bigger than its cell's world size a travelling piece is drawn, and a landing at a body's middle. */
const GROW = 1.8;
const LAND_GROW: Partial<Record<Piece, number>> = { flare: 1.6, burst: 1.7, orb: 1.6, gust: 1.5, vine: 1.4, shard: 1.5, ring: 1.15, vortex: 1.15, dome: 1.25 };

/** A cast on its way: its look and tints, when it was cast (the page's clock), when it is released, where from and to. */
interface Live {
  look: CastLook;
  ruler: string;
  at: number;
  release: number;
  from: Pt | null;
  ground: Pt;
  to: Pt[];
  line: Pt[];
  west: boolean;
  tint: { piece: number; impact: number; edge: number };
  touched: Set<number>;
  shed: number;
  /** KF-SPELLS, BATTLE-FX: its own painting tells of it on the board, so nothing travels or lands after its strike: only the king's sigil and hand. */
  bare: boolean;
}
/** A piece left to play its own life: a trail's puff, a touch's speck, a sweep's mark. */
interface Mote {
  piece: Piece | 'touch';
  x: number;
  y: number;
  vx: number;
  vy: number;
  at: number;
  life: number;
  scale: number;
  tint: number;
  rot: number;
  add: boolean;
  alpha: number;
}

export class KingCast {
  readonly root = new Container();
  private sigilBed = new Container();
  private sigil = new Sprite();
  private pool: Sprite[] = [];
  private used = 0;
  private lives: Live[] = [];
  private motes: Mote[] = [];
  private touch: Texture[] | null = null;

  constructor() {
    this.sigil.anchor.set(0.5);
    this.sigil.blendMode = 'add';
    this.sigilBed.addChild(this.sigil);
    this.sigilBed.visible = false;
    this.sigilBed.scale.y = 0.42;
  }

  /** The sigil's bed, laid by the field on the disc's top under the king. */
  get sigilLayer(): Container {
    return this.sigilBed;
  }

  /** A spell cast: it leaves the king's hand at `release` (ms after now), for each of `to` (or scattered round the one), along `line` for a
   *  sweep or a wall. */
  start(look: CastLook, ruler: string, now: number, release: number, ground: Pt, to: Pt[], line: Pt[], west: boolean, bare = false): void {
    load();
    const targets = look.to === 'tile' && look.n > 1 ? scatter(to[0], look.n) : to;
    this.lives.push({ look, ruler, at: now, release, from: null, ground, to: targets.length ? targets : [ground], line, west, tint: castTints(look, ruler), touched: new Set(), shed: 0, bare });
    if (this.lives.length > 4) this.lives.shift();
  }

  /** Each frame: every cast on its way drawn at its moment; `hand` is where the king's casting hand is now, `disc` the disc's top (the sigil's
   *  place), `touch` the ruler's specks (its disc's trail sheet). */
  frame(now: number, hand: Pt, disc: Pt, discW: number, touch: Texture[] | null, still: boolean): void {
    this.touch = touch;
    this.used = 0;
    this.lives = this.lives.filter((c) => now - c.at < c.release + castLife(c.look));
    // (the sigil: the newest cast's ruler's, on the disc)
    const top = this.lives[this.lives.length - 1];
    const sg = top && sigils ? sigilAt(now - top.at, top.release + castLife(top.look), still) : null;
    this.sigilBed.visible = !!sg && sg.alpha > 0;
    if (sg && top && sigils) {
      this.sigil.texture = sigils[sigilOf(top.ruler)];
      this.sigil.tint = top.tint.edge;
      this.sigil.alpha = sg.alpha;
      this.sigil.rotation = sg.turn;
      const s = (discW * 0.92 * sg.scale) / META.sigil;
      this.sigil.scale.set(s);
      this.sigilBed.position.set(disc.x, disc.y);
    }
    for (const c of this.lives) this.drawCast(c, now, hand, still);
    this.drawMotes(now);
    for (let i = this.used; i < this.pool.length; i++) this.pool[i].visible = false;
  }

  private sprite(t: Texture | null, x: number, y: number, scale: number, tint: number, alpha: number, add = false, rot = 0, ax = 0.5, ay = 0.5): Sprite | null {
    if (!t || alpha <= 0.01) return null;
    let s = this.pool[this.used];
    if (!s) {
      s = new Sprite();
      this.pool.push(s);
      this.root.addChild(s);
    }
    this.used++;
    s.visible = true;
    s.texture = t;
    s.anchor.set(ax, ay);
    s.position.set(x, y);
    s.scale.set(scale);
    s.rotation = rot;
    s.tint = tint;
    s.alpha = Math.min(1, alpha);
    s.blendMode = add ? 'add' : 'normal';
    return s;
  }

  /** A piece where it lands: on the ground (a ring, a vortex, vines, a shell, a pillar or a bolt) or at a body's middle. */
  private land(p: Piece, at: Pt, k: number, now: number, tint: number, big: number, still: boolean): void {
    const ground = GROUND.has(p);
    const f = still ? 3 : p === 'bolt' ? Math.floor(now / 60) : LOOPS.has(p) ? loopFrame(now) : lifeFrame(k);
    const fade = still ? 0.8 * (1 - k) : p === 'bolt' ? (k < 0.5 ? (Math.floor(now / 50) % 3 === 0 ? 0.4 : 1) : 1 - (k - 0.5) * 2) : p === 'pillar' ? Math.min(1, k * 6) * (1 - easeIn(k)) : LOOPS.has(p) ? 1 - easeIn(k) : 1;
    const sc = (p === 'ring' || p === 'vortex' ? 1.3 : p === 'dome' ? 0.9 : p === 'pillar' || p === 'bolt' ? 0.75 : 1) * big * (LAND_GROW[p] ?? 1);
    this.sprite(tex(p, f), at.x, ground ? at.y + (p === 'pillar' || p === 'bolt' ? 4 : p === 'dome' ? 6 : 0) : at.y - BODY, sc, tint, fade, false, 0, 0.5, p === 'pillar' || p === 'bolt' ? 0.92 : p === 'dome' ? 0.62 : p === 'vine' ? 0.8 : 0.5);
  }

  /** A travelling piece with its edge of the ruler's colour under it. */
  private fly(c: Live, p: Piece, at: Pt, rot: number, now: number, scale: number, alpha = 1, frame?: number): void {
    const f = frame ?? (LOOPS.has(p) ? loopFrame(now) : 4);
    // (the pieces fill a third of their cell: drawn at `GROW` so they read on a phone)
    scale *= GROW;
    this.sprite(tex('flare', 1), at.x, at.y, scale * 0.8, c.tint.edge, 0.45 * alpha);
    this.sprite(tex(p, f), at.x, at.y, scale, c.tint.piece, alpha, false, rot);
  }

  private mote(m: Omit<Mote, 'vx' | 'vy' | 'rot' | 'add' | 'alpha'> & Partial<Mote>): void {
    if (this.motes.length > 60) this.motes.shift();
    this.motes.push({ vx: 0, vy: 0, rot: 0, add: false, alpha: 1, ...m });
  }

  /** The ruler's touch thrown off a landing: a few of its specks, out and up. */
  private touchAt(c: Live, at: Pt, now: number, n = 5): void {
    if (!this.touch) return;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + (c.at % 7);
      this.mote({ piece: 'touch', x: at.x, y: at.y - BODY, vx: Math.cos(a) * 0.05, vy: -0.03 - 0.03 * ((i * 37) % 5) / 5, at: now, life: 700, scale: 1.1, tint: 0xffffff, add: false });
    }
  }

  private drawCast(c: Live, now: number, hand: Pt, still: boolean): void {
    const t = now - c.at - c.release;
    if (t < 0) return;
    if (!c.from) c.from = { ...hand };
    const look = c.look;
    if (c.bare) {
      const k = t / 260;
      if (k < 1) this.sprite(tex('flare', lifeFrame(k)), hand.x, hand.y, 1.5, c.tint.piece, 1 - k);
      return;
    }
    const { go, land } = WAY_MS[look.way];
    const big = look.big ? 1.35 : 1;
    const n = look.way === 'sweep' || look.way === 'wall' ? 1 : look.n;
    for (let i = 0; i < n; i++) {
      const ti = t - i * stagger(look.way);
      if (ti < 0) continue;
      const to = c.to[i % c.to.length];
      const k = ti / go;
      // (reduced motion: no travel, only where it lands, held still and fading)
      if (still) {
        if (ti < go + land) this.land(look.impact, to, Math.max(0, (ti - go) / land), now, c.tint.impact, big, true);
        continue;
      }
      if (look.way === 'sweep' || look.way === 'wall') {
        this.drawLine(c, ti, now, big);
        continue;
      }
      if (k < 1) this.travel(c, i, ti, k, to, now, big);
      else if (ti < go + land) {
        const lk = (ti - go) / land;
        if (!c.touched.has(i)) {
          c.touched.add(i);
          this.touchAt(c, to, now);
        }
        if (look.way === 'swirl' && look.piece !== 'vortex') {
          // (the summoned or the decoys: wisps or glints circling in as the whirl turns)
          for (let j = 0; j < 3; j++) {
            const a = now / 260 + (j / 3) * Math.PI * 2;
            const r = 26 * (1 - lk);
            this.fly(c, look.piece, { x: to.x + Math.cos(a) * r, y: to.y - 8 + Math.sin(a) * r * 0.5 }, a + Math.PI / 2, now, 0.7, 1 - lk);
          }
        }
        if (look.way === 'run') this.land('vine', to, lk, now, c.tint.piece, big * 1.2, false);
        this.land(look.impact, to, lk, now, c.tint.impact, big, false);
        // (a flash as a thrown or dropped piece strikes)
        if (lk < 0.4 && look.impact !== 'flare' && look.way !== 'ward' && look.way !== 'shout' && look.way !== 'swirl') this.land('flare', to, lk / 0.4, now, c.tint.edge, 0.7 * big, false);
      }
    }
    // (the touch: the ruler's specks shed along the way while anything of the cast is in flight)
    if (t < go + (n - 1) * stagger(look.way) && now - c.shed > 80 && this.touch) {
      c.shed = now;
      const k = Math.min(1, t / go);
      const p = { x: c.from.x + (c.to[0].x - c.from.x) * k, y: c.from.y + (c.to[0].y - BODY - c.from.y) * k };
      this.mote({ piece: 'touch', x: p.x, y: p.y, vy: 0.01, at: now, life: 600, scale: 1, tint: 0xffffff, add: false });
    }
  }

  /** A piece on its way, by its way of travelling. */
  private travel(c: Live, i: number, ti: number, k: number, to: Pt, now: number, big: number): void {
    const look = c.look;
    const from = c.from!;
    const body = { x: to.x, y: to.y - BODY };
    switch (look.way) {
      case 'lob': {
        const p = lobAt(from, body, k, 30 + 10 * i);
        this.fly(c, 'fireball', p, p.angle, now, 0.75 * big);
        if (Math.floor(ti / 45) !== Math.floor((ti - 17) / 45)) this.mote({ piece: 'glint', x: p.x, y: p.y, vy: -0.02, at: now, life: 320, scale: 0.4 * big, tint: 0xffa348, rot: p.angle, alpha: 0.85 });
        break;
      }
      case 'drop': {
        const d = dropAt(to, k);
        this.sprite(tex('flare', 2), d.x, d.y - BODY, 1.0, c.tint.edge, 0.4 * d.formed);
        this.sprite(tex('shard', d.formed * 5), d.x, d.y - BODY - 6, 1.4 * big, c.tint.piece, Math.min(1, 0.3 + d.formed), false);
        // (a gathering of the hand's light to where it forms, at first)
        if (k < 0.3) this.sprite(tex('glint', loopFrame(now)), from.x + (to.x - from.x) * (k / 0.3), from.y + (to.y - DROP_HANG - BODY - from.y) * (k / 0.3), 0.9, c.tint.edge, 1 - k / 0.3);
        break;
      }
      case 'sky': {
        // (the king raises a hand: a glint goes up from it; the strike comes down from the sky at the end of the go)
        this.sprite(tex('glint', loopFrame(now)), from.x, from.y - 60 * easeOut(k), 1.1, c.tint.edge, 1 - k);
        if (k > 0.6) this.land(look.piece, to, 0, now, c.tint.piece, big, false);
        break;
      }
      case 'run': {
        // (vines racing along the ground from the disc's foot to under the target)
        const g = c.ground;
        const steps = 7;
        for (let s = 0; s <= steps * k; s++) {
          const q = s / steps;
          const at = { x: g.x + (to.x - g.x) * q + (s % 2 ? 4 : -4), y: g.y + (to.y - g.y) * q };
          const age = (k - q) * WAY_MS.run.go;
          this.sprite(tex('vine', lifeFrame(Math.min(0.9, age / 500))), at.x, at.y, 0.75, c.tint.piece, 1 - Math.max(0, age - 250) / 250, false, 0, 0.5, 0.8);
        }
        break;
      }
      case 'fall': {
        const f0 = fallFrom(body, c.west);
        const q = easeIn(k);
        const p = { x: f0.x + (body.x - f0.x) * q, y: f0.y + (body.y - f0.y) * q };
        const ang = Math.atan2(body.y - f0.y, body.x - f0.x);
        this.fly(c, 'glint', p, 0, now, 0.8 * big);
        this.mote({ piece: 'glint', x: p.x, y: p.y, at: now, life: 260, scale: 0.45, tint: c.tint.piece, rot: ang, alpha: 0.7 });
        break;
      }
      case 'swarm': {
        const p = swarmAt(from, body, k, i);
        this.fly(c, 'wisp', p, p.angle, now, 0.65, Math.min(1, k * 5));
        break;
      }
      case 'fly': {
        const q = easeIn(k) * 0.5 + k * 0.5;
        const p = { x: from.x + (body.x - from.x) * q, y: from.y + (body.y - from.y) * q };
        const ang = Math.atan2(body.y - from.y, body.x - from.x);
        this.fly(c, look.piece, p, look.piece === 'dome' ? 0 : ang, now, look.piece === 'dome' ? 0.45 : 0.8, 1, look.piece === 'dome' ? 4 : undefined);
        break;
      }
      case 'weave': {
        const p = weaveAt(from, body, k);
        this.fly(c, 'glint', p, 0, now, 0.75 * big);
        this.mote({ piece: 'glint', x: p.x, y: p.y, at: now, life: 240, scale: 0.4, tint: c.tint.piece, alpha: 0.6 });
        break;
      }
      case 'ward':
      case 'swirl': {
        const q = easeOut(k);
        this.fly(c, look.piece === 'vortex' ? 'glint' : look.piece, { x: from.x + (body.x - from.x) * q, y: from.y + (body.y - from.y) * q - 30 * Math.sin(Math.PI * k) }, 0, now, 0.6);
        break;
      }
      case 'gust': {
        const q = easeOut(k);
        const ang = Math.atan2(body.y - from.y, body.x - from.x);
        this.sprite(tex('gust', lifeFrame(0.3 + k * 0.5)), from.x + (body.x - from.x) * q, from.y + (body.y - from.y) * q, 1.6, c.tint.piece, 1, true, ang);
        break;
      }
      case 'shout': {
        // (a ring rolling out from the disc, once for the cast)
        if (i === 0) this.sprite(tex('ring', lifeFrame(k * 0.7)), c.ground.x, c.ground.y, 1.2 + 3 * easeOut(k), c.tint.piece, 1 - k * 0.6, true);
        break;
      }
    }
  }

  /** A sweep down its line (a beam, shards, vines, a ball of lightning running along it) or a wall rising across its tiles. */
  private drawLine(c: Live, t: number, now: number, big: number): void {
    const look = c.look;
    const { go, land } = WAY_MS[look.way];
    const from = c.from!;
    const line = c.line.length ? c.line : c.to;
    const first = line[0];
    if (look.way === 'wall') {
      // (a mote flies to the wall's middle, then the wall rises tile by tile out from it)
      const mid = line[Math.floor(line.length / 2)];
      if (t < go) {
        const q = easeOut(t / go);
        this.fly(c, look.piece === 'wisp' ? 'wisp' : look.piece === 'fireball' ? 'fireball' : 'glint', { x: from.x + (mid.x - from.x) * q, y: from.y + (mid.y - BODY - from.y) * q - 30 * Math.sin(Math.PI * q) }, Math.atan2(mid.y - from.y, mid.x - from.x), now, 0.7);
        return;
      }
      const order = [...line].sort((a, b) => Math.abs(a.x - mid.x) - Math.abs(b.x - mid.x));
      order.forEach((p, j) => {
        const lt = t - go - j * stagger('wall');
        if (lt < 0 || lt > land) return;
        const k = lt / land;
        if (!c.touched.has(j)) {
          c.touched.add(j);
          if (j === 0) this.touchAt(c, p, now);
        }
        const rise = easeOut(Math.min(1, k * 3));
        const fade = 1 - easeIn(Math.max(0, (k - 0.6) / 0.4));
        if (look.impact === 'spear') this.sprite(tex('spear', loopFrame(now)), p.x, p.y + 10 - 22 * rise, 0.7, c.tint.impact, fade, false, -Math.PI / 2);
        else if (look.impact === 'shard') this.sprite(tex('shard', 7), p.x, p.y - 4 - 14 * rise, 0.9 * big, c.tint.impact, fade, false, Math.PI);
        else this.land(look.impact, p, k, now, c.tint.impact, big, false);
        this.sprite(tex('ring', lifeFrame(k)), p.x, p.y, 0.7, c.tint.edge, 0.6 * fade);
      });
      return;
    }
    // (the sweep: thrown to the line's near end over the first share of its go, then run along it, marking each tile as it passes)
    const lead = 0.25;
    const k = t / go;
    const moving: Piece = look.piece === 'pillar' || look.piece === 'shard' ? 'glint' : look.piece;
    if (k < lead) {
      const q = easeOut(k / lead);
      this.fly(c, moving, { x: from.x + (first.x - from.x) * q, y: from.y + (first.y - BODY - from.y) * q }, 0, now, 0.7);
      return;
    }
    const q = Math.min(1, (k - lead) / (1 - lead));
    const pos = q * (line.length - 1);
    if (k < 1) {
      const a = line[Math.floor(pos)];
      const b = line[Math.min(line.length - 1, Math.floor(pos) + 1)];
      const f = pos - Math.floor(pos);
      const p = { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - BODY };
      if (moving === 'vine') this.mote({ piece: 'vine', x: p.x, y: p.y + BODY, at: now, life: 420, scale: 0.6, tint: c.tint.piece, add: false });
      else this.fly(c, moving, p, Math.atan2(b.y - a.y, b.x - a.x), now, 0.8 * big);
    }
    for (let j = 0; j < line.length; j++) {
      if (c.touched.has(j) || j > pos + 0.01) continue;
      c.touched.add(j);
      const p = line[j];
      const mark: Piece = look.piece === 'pillar' ? 'pillar' : look.piece === 'shard' ? 'shard' : look.piece === 'vine' ? 'vine' : look.impact;
      this.mote({ piece: mark, x: p.x, y: p.y, at: now, life: land, scale: mark === 'pillar' ? 0.6 : 0.8, tint: mark === look.impact ? c.tint.impact : c.tint.piece, add: mark === 'pillar' || mark === 'flare', alpha: 1 });
      if (j === line.length - 1 || j === 0) this.touchAt(c, p, now, 3);
    }
  }

  private drawMotes(now: number): void {
    this.motes = this.motes.filter((m) => now - m.at < m.life);
    for (const m of this.motes) {
      const age = now - m.at;
      const k = age / m.life;
      const x = m.x + m.vx * age;
      const y = m.y + m.vy * age;
      if (m.piece === 'touch') {
        if (this.touch) this.sprite(this.touch[Math.min(this.touch.length - 1, Math.floor(k * this.touch.length))], x, y, m.scale, m.tint, 1 - k, m.add);
        continue;
      }
      const ground = GROUND.has(m.piece);
      const fade = m.piece === 'pillar' ? Math.min(1, k * 6) * (1 - easeIn(k)) : m.piece === 'shard' ? 1 - easeIn(Math.max(0, (k - 0.6) / 0.4)) : LOOPS.has(m.piece) ? 1 - k : 1;
      const f = LOOPS.has(m.piece) ? loopFrame(now) : m.piece === 'shard' ? Math.min(7, k * 14) : lifeFrame(k);
      this.sprite(tex(m.piece, f), x, ground ? y + (m.piece === 'pillar' ? 4 : 0) : y, m.scale * (m.piece === 'pillar' ? 1 : 1.6), m.tint, m.alpha * fade, m.add, m.rot, 0.5, m.piece === 'pillar' ? 0.92 : m.piece === 'vine' ? 0.8 : m.piece === 'shard' ? 0.75 : 0.5);
    }
  }

  /** A new board, or the camp: every cast dropped. */
  reset(): void {
    this.lives = [];
    this.motes = [];
    this.sigilBed.visible = false;
    for (const s of this.pool) s.visible = false;
  }
}
