// EIDOLON-RESTAGE: the stone of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with, `stoneArt.ts` its pieces). The film's last picture is
// boulders from edge to edge: they go on past us and are gone, and over the struck the mountain is coming down, its snow first. One great blow: a held
// beat; the ground breaks outwards from it in a ring, each tile's slab thrown up and settling; the struck are thrown out of it; the mountain falls to
// pieces where it stands, and its stones roll to a stop in the dust.
import { Mesh, Sprite, Texture, type Geometry, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, flown, quakeAt, seg, slabTilt, stoneAt, throwTo, thrownAt } from '../eidolonBlowRules';
import { slabShape } from './blowIce';
import { f, kept, makeLook, mesh, setTex, vec, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';
import { stoneArt, STONE_SHEET, type StoneArt } from './stoneArt';

/** A picture in pieces. `uFly` 1: stones going by us, each outwards and nearer; 0: a thing falling to pieces where it stands, none of them lower than its foot (`uFoot`). */
const RUBBLE_V = `
in vec2 aPosition; in vec2 aMid; in vec2 aUV; in vec3 aR; out vec2 vUV; out float vA; out float vDark;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix; uniform float uS, uFly, uFoot; uniform vec2 uAt, uScreen;
void main(){
  vUV = aUV; vec2 off = aMid - uAt; float t = max(0.0, uS - aR.x*(1.0 - 0.6*uFly)); float spin = (aR.y - 0.5)*(uFly > 0.5 ? 1.6*t : 7.0*t*t); float c = cos(spin), s = sin(spin); vec2 d = aPosition - aMid; d = vec2(c*d.x - s*d.y, s*d.x + c*d.y);
  vec2 by = aMid + d*(1.0 + 3.0*t + 9.0*t*t) + off*(2.6*t + 16.0*t*t) + vec2((aR.y - 0.5)*uScreen.x, uScreen.y*0.5)*t*t*2.0;
  float fell = uScreen.y*(0.05*t + 2.6*t*t); vec2 down = aMid + d*(1.0 - 0.25*min(1.0, t*3.0)) + vec2((off.x*0.9 + (aR.y - 0.5)*uScreen.x*0.4)*t, min(fell, max(0.0, uFoot + (aR.y - 0.4)*uScreen.y*0.06 - aMid.y)));
  vA = uFly > 0.5 ? 1.0 : 1.0 - smoothstep(0.30, 0.44, t); vDark = uFly > 0.5 ? min(0.55, t*1.6) : min(0.30, t*2.0);
  gl_Position = vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(mix(down, by, uFly), 1.0)).xy, 0.0, 1.0);
}`;
const RUBBLE = `
precision highp float; in vec2 vUV; in float vA; in float vDark; out vec4 o; uniform sampler2D uTex; uniform vec4 uCut; uniform float uFade;
void main(){ vec4 c = texture(uTex, uCut.xy + vUV*uCut.zw); float a = vA*(1.0 - uFade); o = vec4(c.rgb*(1.0 - vDark)*a, c.a*a); }`;
const rubbleLook = (of: 'last' | 'peak'): Look => kept(`rubble-${of}`, () => makeLook(RUBBLE_V, RUBBLE, { uS: f(9), uFly: f(of === 'last' ? 1 : 0), uFoot: f(), uAt: vec(2), uScreen: vec(2, [1, 2]), uCut: vec(4, [0, 0, 1, 1]), uFade: f() }, Texture.EMPTY));

/** A picture cut into rough stones: a grid of `nx` by `ny`, its corners pulled about, as corners in shares of the picture. */
function rough(nx: number, ny: number, seed: number): (readonly [number, number])[][] {
  const at = (i: number, j: number): readonly [number, number] => [(i + (i > 0 && i < nx ? (rnd(seed + i * 7 + j * 31) - 0.5) * 0.75 : 0)) / nx, (j + (j > 0 && j < ny ? (rnd(seed + i * 13 + j * 17 + 5) - 0.5) * 0.75 : 0)) / ny];
  return Array.from({ length: nx * ny }, (_, n) => {
    const i = n % nx, j = Math.floor(n / nx);
    return [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)];
  });
}

export class StoneBlow implements BlowElement {
  readonly glow = [0.46, 0.52, 0.62] as const;
  readonly edge = [0.78, 0.84, 0.95, 0.42] as const;
  readonly cold = 4;
  private art: StoneArt | null = stoneArt();
  private last: Mesh<Geometry, Shader> | null = null;
  private peak: Mesh<Geometry, Shader> | null = null;
  /** The peak's size on the page. */
  private pw = 0;
  private ph = 0;
  /** Where it comes down: among the struck. */
  private heart = { x: 0, y: 0 };
  private tiles: { x: number; y: number; d: number; sp: Sprite }[] = [];
  private stones: { sp: Sprite; a: number; n: number }[] = [];
  private puffs: { sp: Sprite; a: number; front: boolean; n: number }[] = [];

  static warm(): Mesh<Geometry, Shader>[] {
    const one = () => slabShape([[[0, 0], [1, 0], [1, 1]]], 4, 4, [1, 1]);
    return [mesh(one(), rubbleLook('last')), mesh(one(), rubbleLook('peak'))];
  }

  constructor(private s: BlowStage) {
    const n = Math.max(1, s.foes.length);
    this.heart = { x: s.foes.reduce((a, q) => a + q.at.x, 0) / n, y: s.foes.reduce((a, q) => a + q.at.y, 0) / n };
    if (s.last) {
      const l = rubbleLook('last');
      setTex(l, s.last);
      (l.u.uAt as Float32Array).set([s.W * 0.5, s.H * 0.42]);
      (l.u.uScreen as Float32Array).set([s.W, s.H]);
      this.last = mesh(slabShape(rough(3, 5, 3), s.W, s.H, s.fit), l);
      s.cover.addChild(this.last);
    }
    const a = this.art;
    if (!a) return;
    // (the slabs of the ground: a tile's own place, the nearest the blow first and those behind first drawn)
    const at = s.edges.filter((e) => e.b.y > e.a.y).map((e) => ({ x: e.b.x, y: e.a.y, d: e.d }));
    for (const t of at.sort((p, q) => p.y - q.y)) {
      const sp = new Sprite(a.slabs[0][0]);
      sp.anchor.set(0.5, 0.56);
      sp.visible = false;
      this.tiles.push({ ...t, sp });
      s.field.addChild(sp);
    }
    const P = STONE_SHEET.peak;
    this.ph = Math.min(s.H * 0.62, s.W * 1.02) / s.zoom;
    this.pw = (this.ph * P.w) / P.h;
    const l = rubbleLook('peak');
    setTex(l, a.base);
    (l.u.uAt as Float32Array).set([(this.pw * P.tipX) / P.w, this.ph * 0.8]);
    (l.u.uScreen as Float32Array).set([this.pw, this.ph * 0.9]);
    l.u.uFoot = (this.ph * P.tipY) / P.h;
    (l.u.uCut as Float32Array).set([0, 0, P.w / STONE_SHEET.w, P.h / STONE_SHEET.h]);
    this.peak = mesh(slabShape(rough(4, 5, 11), this.pw, this.ph, [1, 1]), l);
    this.peak.pivot.set((this.pw * P.tipX) / P.w, (this.ph * P.tipY) / P.h);
    s.field.addChild(this.peak);
    const few = s.saver;
    for (let i = 0; i < (few ? 9 : 18); i++) {
      const sp = new Sprite(a.puffs[i % 4]);
      sp.anchor.set(0.5, 0.62);
      const g = ((i + 0.4 * rnd(i)) / (few ? 9 : 18)) * Math.PI * 2;
      const front = Math.sin(g) > 0.15;
      this.puffs.push({ sp, a: g, front, n: i });
      (front ? s.front : s.field).addChild(sp);
    }
    for (let i = 0; i < (few ? 14 : 30); i++) {
      const sp = new Sprite(a.stones[i % 4][0]);
      sp.anchor.set(0.5, 0.6);
      const g = i * 2.399 + 0.5 * rnd(i + 60);
      this.stones.push({ sp, a: g, n: i });
      (Math.sin(g) > -0.1 ? s.front : s.field).addChild(sp);
    }
    for (const q of [...this.puffs, ...this.stones]) q.sp.visible = false;
  }

  /** When it lands, on the clock the thrown keep (the held beat taken out). */
  private get land(): number {
    return this.s.spec.beats.SPENT;
  }
  numberAt(): number {
    return this.s.spec.beats.HOLD + this.s.spec.beats.HOLD_MS + 110;
  }

  frame(m: Moment): void {
    const { s } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { U, O, W, H } = s;
    const k = s.k, hx = this.heart.x, hy = this.heart.y;
    const age = flown(b, t, this.land);
    const leave = 1 - easeInOut(seg(t, b.BACK - 60, b.END - 120));
    if (this.last) {
      // (they were coming at us: they go on, and by)
      this.last.visible = t < b.OPEN + 20;
      rubbleLook('last').u.uS = (t / 1000) * 1.7;
      rubbleLook('last').u.uFade = easeIn(seg(t, b.OPEN * 0.4, b.OPEN));
    }
    if (this.peak) {
      // (it is falling already behind them)
      const down = seg(t, 0, this.land) ** 2;
      const top = m.page(0, -40).y - hy;
      this.peak.visible = age < 640 && !m.over;
      this.peak.position.set(hx + 26 * k * (1 - down), hy + 10 * k + (top - 10 * k) * (1 - down));
      this.peak.rotation = 0.16 * (1 - down) + 0.03;
      const l = rubbleLook('peak');
      // (it stands a moment as it struck, and goes from its foot upwards)
      l.u.uS = Math.max(0, age - 90) / 1000;
      l.u.uFade = easeIn(seg(age, 380, 620));
    }
    // (the light: it goes from them as the mountain comes over; and is thrown back wide by the blow, a swell and never a flash)
    const hit = age > 0 ? 1 - 0.6 * easeInOut(seg(age, 60, 900)) : 0;
    m.light({ x: W * 0.5, y: s.row }, W * (age > 0 ? 0.95 : 0.8 - 0.3 * seg(t, 0, this.land)), (age > 0 ? 0.72 * hit * seg(age, 0, 70) + 0.10 : 0.30 - 0.16 * seg(t, 0, this.land)) * leave + 0.02);
    // (snow on the air before it, and after it)
    for (let i = 0; i < (s.saver ? 12 : 26) && m.night > 0; i++) {
      const v = 0.10 + 0.16 * rnd(i + 5);
      const q = m.page(((rnd(i + 9) + 0.03 * Math.sin(T + i) + 1) % 1) * W, H * ((rnd(i + 70) + v * T) % 1));
      const z = (2 + 3.4 * rnd(i + 31)) / m.zoom;
      O.put(1, q.x, q.y, z, z, i, 0.9, m.night * (0.3 + 0.4 * rnd(i + 3)));
    }
    if (age <= 0 || m.over) {
      for (const q of [...this.tiles, ...this.puffs, ...this.stones]) q.sp.visible = false;
      return;
    }
    // (the ground split, out from it all round)
    const cracks = s.saver ? 7 : 12;
    for (let i = 0; i < cracks; i++) {
      const g = ((i + 0.6 * rnd(i + 2)) / cracks) * Math.PI * 2;
      const len = (74 + 74 * rnd(i + 21)) * k;
      const cx = Math.cos(g), cy = Math.sin(g) * 0.5;
      U.put(8, hx + (cx * len) / 2, hy + (cy * len) / 2, len * Math.hypot(cx, cy), 30 * k, rnd(i + 2), seg(age, 0, 150 + 90 * rnd(i)), 0.95 * leave, false, Math.atan2(cy, cx));
    }
    const a = this.art;
    if (!a) return;
    // (each tile's slab, as the break reaches it)
    this.tiles.forEach((q, i) => {
      const w = age - quakeAt(q.d);
      const { sp } = q;
      const { tilt, lift } = slabTilt(w, q.d);
      sp.visible = w > 0 && q.d < 3.4 && rnd(i + 4) > 0.12 * q.d;
      if (!sp.visible) return;
      sp.texture = a.slabs[i % 2][Math.min(7, Math.round(tilt * 7))];
      const z = (96 * k) / 128;
      sp.scale.set(q.x < hx ? z : -z, z);
      sp.position.set(q.x, q.y - lift * 46 * k + 2 * k);
      sp.alpha = seg(w, 0, 40) * (1 - easeInOut(seg(w, 640, 1060))) * leave;
      sp.tint = 0xb4bccb;
    });
    // (the mountain's own stones: thrown out, down, and rolling to a stop)
    for (const { sp, a: g, n: i } of this.stones) {
      const big = i % 5 === 0;
      const w = age - 20 - 190 * rnd(i + 3);
      sp.visible = w > 0;
      if (w <= 0) continue;
      const p = stoneAt(w, 0.6 + 0.8 * rnd(i + 8));
      const far = (big ? 46 + 44 * rnd(i + 6) : 52 + 92 * rnd(i + 6)) * k;
      const z = ((big ? 30 + 12 * rnd(i) : 9 + 13 * rnd(i) ** 2) * k) / 92;
      sp.texture = a.stones[i % 4][(Math.floor(p.out * (big ? 5 : 11) + i) + 8) % 8];
      sp.rotation = (g > 0 ? 1 : -1) * p.out * 1.4 + i;
      sp.scale.set(z);
      sp.position.set(hx + Math.cos(g) * far * p.out, hy + Math.sin(g) * far * 0.55 * p.out - p.up * (big ? 46 : 86) * k);
      sp.alpha = leave;
      sp.tint = 0xd2d6de;
    }
    // (dust and snow, low along the ground)
    for (const { sp, a: g, n: i, front } of this.puffs) {
      const w = age - 50 - 40 * rnd(i + 9);
      const go = 0.72 * easeOut(seg(w, 0, 420)) + 0.28 * easeOut(seg(w, 0, 1500));
      const far = (70 + 56 * rnd(i + 12)) * k;
      const z = ((44 + 62 * go) * (0.7 + 0.6 * rnd(i + 14)) * k) / 200;
      sp.visible = w > 0;
      sp.scale.set((Math.cos(g) < 0 ? -1 : 1) * z * 1.35, z * 0.66);
      sp.position.set(hx + Math.cos(g) * far * go, hy + Math.sin(g) * far * 0.5 * go + 6 * k);
      sp.rotation = 0.10 * Math.sin(i) * go;
      sp.alpha = 0.82 * seg(w, 0, 70) * (1 - easeInOut(seg(w, 260 + 240 * rnd(i), 1150))) * (front ? 0.42 : 0.8) * leave;
      sp.tint = i % 3 === 0 ? 0xe6ecf4 : i % 3 === 1 ? 0xb4b2b0 : 0x8f8c8a;
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const k = s.k;
    const { x, y } = fo.at;
    // (the nearest thrown first, by a hair)
    const d = Math.hypot(x - this.heart.x, y - this.heart.y) / (64 * k);
    const age = flown(b, t, this.land + Math.min(110, d * 40));
    const thr = thrownAt(age, fo.felled);
    const away = x < this.heart.x - 4 * k ? -1 : 1;
    // (none is thrown off the screen: one at its edge, or past it, comes down inside it, with room to lie outwards)
    const px = (throwTo(s.on[i].x, away * s.spec.out, Math.max(30 * k, s.tall[i]) * s.zoom + 14, s.W) * thr.x) / s.zoom;
    const lit = (age > 0 ? 0.55 + 0.35 * (1 - seg(age, 0, 500)) : 0.42 - 0.30 * seg(t, 0, this.land)) * (1 - seg(t, b.BACK, b.END));
    m.light(m.screen({ x: x + px * 0.6, y: y - 16 * k }), 92 * k * m.zoom, 0.55 * lit);
    // (in its shadow they are shapes; the blow shows them)
    const black = 0.80 * (1 - easeInOut(seg(age, 40, 620)));
    return {
      x: px, lift: (s.spec.up * thr.lift * (1.12 - 0.12 * Math.min(3, d))) / s.zoom, rot: away * thr.rot,
      size: 1.02, hot: black, ice: 0, rim: Math.max(0.15, lit),
      alpha: fo.felled ? 1 - easeInOut(seg(t, b.BACK - 120, b.BACK + 240)) : 1 - seg(age, 1010, 1130),
      fall: Math.max(0, age), hid: fo.felled || age < 1010,
    };
  }

  drop(): void {
    for (const q of [this.last, this.peak]) {
      const g = q?.geometry;
      q?.destroy();
      g?.destroy(true);
    }
    for (const q of [...this.tiles, ...this.puffs, ...this.stones]) q.sp.destroy();
    setTex(rubbleLook('last'));
    setTex(rubbleLook('peak'));
  }
}
