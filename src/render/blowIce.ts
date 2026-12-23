// EIDOLON-RESTAGE: the ice of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is a sheet of ice already cracked:
// it breaks along those cracks (`iceSlabs.ts`, cut from the picture itself), the slabs turning and falling away past us. Behind it the struck stand white
// and blue, each in a block of ice; a held breath, nothing moving; the cracks run along the ground to each and up through its block; and all of them burst.
import { Geometry, Mesh, Texture, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, seg } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, setTex, vec, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';
import { ICE_SLABS } from './iceSlabs';

const SLAB_V = `
in vec2 aPosition; in vec2 aMid; in vec2 aUV; in vec3 aR; out vec2 vUV; out float vA; out float vEdge; out float vTilt;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix; uniform float uS; uniform vec2 uAt, uScreen;
void main(){
  vUV = aUV; vEdge = aR.z;
  // (each lets go a little after the ones nearer the break; it tips, turns, comes a little towards us, and drops)
  vec2 off = aMid - uAt; float t = max(0.0, uS - aR.x); float spin = (aR.y - 0.5)*2.6*t*t*3.0; float c = cos(spin), s = sin(spin); float tip = cos(3.4*t*(0.4 + aR.y));
  vec2 d = (aPosition - aMid)*vec2(1.0, mix(1.0, tip, min(1.0, t*5.0))); d = vec2(c*d.x - s*d.y, s*d.x + c*d.y)*(1.0 + 0.55*t);
  vec2 p = aMid + d + normalize(off + vec2(0.1))*uScreen.y*0.16*t + vec2(0.0, uScreen.y*(0.10*t + 3.4*t*t));
  vA = 1.0 - smoothstep(0.50, 0.62, t); vTilt = min(1.0, t*6.0)*(0.5 + 0.5*tip);
  gl_Position = vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(p, 1.0)).xy, 0.0, 1.0);
}`;
const SLAB = `
precision highp float; in vec2 vUV; in float vA; in float vEdge; in float vTilt; out vec4 o; uniform sampler2D uTex;
void main(){ vec3 c = texture(uTex, vUV).rgb; float e = smoothstep(9.0, 1.0, vEdge)*min(1.0, vTilt*3.0); c = c*(1.0 - 0.28*vTilt) + e*vec3(0.55,0.68,0.70); float a = vA*(1.0 - 0.10*min(1.0, vTilt*3.0)); o = vec4(min(c,1.0)*a, a); }`;
const slabLook = (): Look => kept('slab', () => makeLook(SLAB_V, SLAB, { uS: f(9), uAt: vec(2), uScreen: vec(2, [1, 2]) }, Texture.EMPTY));

export class IceBlow implements BlowElement {
  readonly glow = [0.30, 0.72, 1] as const;
  readonly edge = [0.7, 0.92, 1, 0.4] as const;
  readonly cold = 1;
  private slabs: Mesh<Geometry, Shader> | null = null;
  /** Where the cracks run from on the page: the ground under the middle of them. */
  private heart = { x: 0, y: 0 };

  static warm(): Mesh<Geometry, Shader>[] {
    // (a shape of its own kind, with nothing of it on the screen)
    return [mesh(slabShape([[[0, 0], [1, 0], [1, 1]]], 4, 4, [1, 1]), slabLook())];
  }

  constructor(private s: BlowStage) {
    const n = Math.max(1, s.foes.length);
    this.heart = { x: s.foes.reduce((a, q) => a + q.at.x, 0) / n, y: s.foes.reduce((a, q) => a + q.at.y, 0) / n };
    if (s.last) {
      const l = slabLook();
      setTex(l, s.last);
      (l.u.uAt as Float32Array).set([s.W * 0.5, s.H * 0.42]);
      (l.u.uScreen as Float32Array).set([s.W, s.H]);
      this.slabs = mesh(slabShape(ICE_SLABS, s.W, s.H, s.fit), l);
      s.cover.addChild(this.slabs);
    }
  }

  /** When a foe's block bursts: all but at once, the nearest the heart first. */
  private burst(i: number): number {
    const d = Math.hypot(this.s.foes[i].at.x - this.heart.x, this.s.foes[i].at.y - this.heart.y);
    return this.s.spec.beats.SPENT + Math.min(90, d * 0.5);
  }
  numberAt(i: number): number {
    return this.burst(i) + 90;
  }

  frame(m: Moment): void {
    const { s } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { U, O, W, H } = s;
    const k = s.k;
    if (this.slabs) {
      const gone = t > b.OPEN + 260;
      this.slabs.visible = !gone;
      slabLook().u.uS = t / 1000;
    }
    const cold = 1 - 0.65 * seg(t, b.BACK, b.END);
    m.light({ x: W * 0.5, y: s.row }, W * 0.8, 0.16 * cold);
    // (frost breath along the ground, still while they are held, thrown out as they burst, thinning after)
    const puff = seg(t, b.SPENT, b.PASSED);
    const mist = (t < b.SPENT ? 0.30 : 0.30 + 0.45 * Math.sin(Math.PI * Math.min(1, puff * 1.1))) * (1 - 0.5 * seg(t, b.PASSED, b.END)) * m.stay;
    for (let i = 0; i < (s.saver ? 5 : 10); i++) {
      const a = i * 2.399;
      const r = (28 + 86 * rnd(i + 4)) * k * (1 + 0.8 * easeOut(puff));
      U.put(3, this.heart.x + Math.cos(a) * r * 1.35 + 5 * Math.sin(T * 0.5 + i), this.heart.y + Math.sin(a) * r * 0.5 - 6 * k - 12 * k * easeOut(puff), (92 + 60 * rnd(i)) * k, (38 + 24 * rnd(i + 9)) * k, i, 0.8, mist);
    }
    // (motes of frost hanging in the air: they hardly move till the burst)
    for (let i = 0; i < (s.saver ? 12 : 28) && m.night > 0; i++) {
      const q = m.page(((rnd(i + 9) + 0.012 * T * (rnd(i) - 0.5) + 0.10 * (rnd(i + 2) - 0.5) * easeOut(puff) + 1) % 1) * W, H * ((0.06 + 0.86 * rnd(i + 70) + 0.010 * T + 0.05 * easeOut(puff)) % 1));
      const z = (2 + 3 * rnd(i + 31)) / m.zoom;
      O.put(1, q.x, q.y, z, z, i, 0.6, m.night * (0.35 + 0.45 * rnd(i + 3)) * (0.7 + 0.3 * Math.sin(T * 2 + i)));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const { U, O } = s;
    const k = s.k;
    const at = this.burst(i);
    const age = t - at;
    // (the crack runs along the ground to it, then up through the block)
    const run = seg(t, at - 420, at - 190);
    const crack = seg(t, at - 240, at - 40);
    const x = fo.at.x, y = fo.at.y;
    const dx = x - this.heart.x, dy = y - this.heart.y;
    const len = Math.hypot(dx, dy);
    if (run > 0 && !m.over && len > 6) U.put(8, this.heart.x + dx / 2, this.heart.y + dy / 2, len, 26 * k, rnd(i + 2), run, (1 - 0.6 * seg(age, 200, 900)) * m.night, false, Math.atan2(dy, dx));
    for (let j = 0; j < 2 && run > 0 && !m.over; j++) {
      const a = Math.atan2(dy, dx) + (j ? 1 : -1) * (0.7 + 0.8 * rnd(i * 5 + j));
      const l = (46 + 44 * rnd(i * 3 + j)) * k;
      U.put(8, x + (Math.cos(a) * l) / 2, y + (Math.sin(a) * l * 0.5) / 2, l, 18 * k, rnd(i * 7 + j), crack, 0.85 * (1 - 0.6 * seg(age, 200, 900)) * m.night, false, Math.atan2(Math.sin(a) * 0.5, Math.cos(a)));
    }
    // (its light: pale through the hold, a swell as it bursts, never a flash)
    m.light(m.screen({ x, y: y - 14 * k }), 96 * k * m.zoom, (0.46 + 0.22 * Math.sin(Math.PI * seg(age, -40, 420))) * (1 - 0.5 * seg(t, b.BACK, b.END)));
    U.put(2, x, y - 10 * k, 150 * k, 96 * k, i, 0.4, 0.16 * (1 - seg(age, 0, 700)) * m.stay);
    // (as tall as what it holds, and a little over)
    const tall = Math.max(58 * k, s.tall[i] * 1.12);
    const wide = tall * 0.92;
    if (age < 0) {
      // (a taller spire behind it, the block it stands in, a low one at its feet)
      U.put(6, x + wide * 0.22, y + 3 * k, wide * 0.7, tall * 1.2, rnd(i + 40), crack, 0.95, true);
      O.put(6, x, y + 9 * k, wide, tall, rnd(i), crack, 0.86, true);
      O.put(6, x - wide * 0.36, y + 13 * k, wide * 0.46, tall * 0.42, rnd(i + 80), crack, 0.95, true);
    } else if (age < 820) {
      // (thrown out and down, every piece turning)
      const q = age / 820;
      const chips = s.saver ? 7 : 15;
      for (let j = 0; j < chips; j++) {
        const a = -Math.PI * (0.04 + 0.92 * ((j + rnd(i * 11 + j)) / chips));
        const v = (tall * 0.6 + tall * 1.1 * rnd(i * 7 + j)) * easeOut(q);
        const z = tall * (0.09 + 0.26 * rnd(i * 13 + j) ** 2) * (1 - 0.35 * q);
        // (each from its own place in the block, lying its own way)
        const px = x + (rnd(i * 17 + j + 3) - 0.5) * wide, py = y - tall * (0.08 + 0.8 * rnd(i * 19 + j + 5));
        const turn = 6.28 * rnd(i * 23 + j + 7) + (rnd(i * 29 + j) - 0.5) * 11 * q;
        O.put(7, px + Math.cos(a) * v, py + Math.sin(a) * v * 0.8 + tall * 1.25 * easeIn(q), z * (0.55 + 0.6 * rnd(i * 31 + j)), z * (1 + rnd(i * 37 + j)), rnd(j), rnd(i + j), 0.92 * (1 - easeIn(seg(q, 0.45, 1))), false, turn);
      }
      if (q < 0.55) O.put(3, x, y - 20 * k, (70 + 130 * easeOut(q)) * k, (56 + 60 * easeOut(q)) * k, i, 1, 0.75 * (1 - q / 0.55));
    }
    // (a tremble as the cracks climb; then one felled goes with its ice, and one left standing drops out of it and staggers)
    const shake = age < 0 ? crack * 1.1 * Math.sin(t * 0.21 + i) : 0;
    const back = seg(age, 0, 520);
    return {
      x: (shake + s.spec.out * 0.5 * Math.sin(Math.PI * back) * (dx < 0 ? -1 : 1) * (age > 0 ? 1 : 0)) / s.zoom,
      lift: (s.spec.up * 0.5 * Math.sin(Math.PI * seg(age, 0, 340))) / s.zoom,
      rot: age > 0 ? 0.30 * Math.sin(Math.PI * seg(age, 0, 640)) * (dx < 0 ? -1 : 1) : 0,
      size: 1.04, hot: 0, ice: fo.felled ? 1 : 1 - easeInOut(seg(age, 120, 700)), rim: 0,
      alpha: fo.felled ? 1 - seg(age, 0, 130) : 1 - seg(age, 760, 900),
      fall: Math.max(0, age), hid: fo.felled || age < 760,
    };
  }

  drop(): void {
    const g = this.slabs?.geometry;
    this.slabs?.destroy();
    g?.destroy(true);
    setTex(slabLook());
  }
}

/** The slabs as one shape: each a fan about its middle, carrying where it is cut from the picture and how far each point is from its edge. */
export function slabShape(slabs: readonly (readonly (readonly [number, number])[])[], W: number, H: number, fit: readonly [number, number]): Geometry {
  const data: number[] = [];
  // (the picture covers the screen, its middle on the screen's)
  const px = (u: number, v: number) => ({ x: (0.5 + (u - 0.5) / fit[0]) * W, y: (0.5 + (v - 0.5) / fit[1]) * H, u, v });
  slabs.forEach((sl, n) => {
    const at = sl.map(([u, v]) => px(u, v));
    const mid = px(sl.reduce((a, c) => a + c[0], 0) / sl.length, sl.reduce((a, c) => a + c[1], 0) / sl.length);
    const far = Math.hypot(mid.x - W * 0.5, mid.y - H * 0.42) / H;
    const late = 0.02 + 0.16 * far + 0.07 * rnd(n + 3);
    at.forEach((a, i) => {
      const b = at[(i + 1) % at.length];
      const e = Math.hypot(b.x - a.x, b.y - a.y) || 1;
      const deep = Math.abs((b.x - a.x) * (a.y - mid.y) - (a.x - mid.x) * (b.y - a.y)) / e;
      for (const [q, d] of [[mid, deep], [a, 0], [b, 0]] as const) data.push(q.x, q.y, mid.x, mid.y, q.u, q.v, late, rnd(n), d);
    });
  });
  const arr = new Float32Array(data);
  const at = (format: string, offset: number) => ({ buffer: arr, format: format as 'float32x2', stride: 36, offset });
  return new Geometry({ attributes: { aPosition: at('float32x2', 0), aMid: at('float32x2', 8), aUV: at('float32x2', 16), aR: at('float32x3', 24) } });
}
