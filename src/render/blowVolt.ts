// EIDOLON-RESTAGE: the lightning of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is burning blue wire: its panes
// go dark first and the wires last, and they are out. A bolt comes down on one of the struck, and leaps to the next, a beat between each; every one it has
// touched stays lit, black, with its light along it; then all of them at once, a held moment; and they are thrown.
import { Mesh, Texture, type Geometry, type Shader } from 'pixi.js';
import { chainOrder, easeInOut, easeOut, leapAt, seg, thrownAt } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';

/** The picture going out: what is dark in it first, what burns last, unevenly, as a wire cools. */
const WIRE = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uS; uniform vec2 uFit;
${NOISE}
void main(){
  vec3 c = texture(uTex, 0.5 + (vUV - 0.5)*uFit).rgb; float l = dot(c, vec3(0.25,0.45,0.30)); float n = fbm(vUV*vec2(3.0,6.0) + 3.0);
  float th = uS*1.5 - 0.15 + (n - 0.5)*0.35; float a = smoothstep(th - 0.10, th + 0.16, l); c = mix(c, c*vec3(0.55,0.75,1.15), uS); a *= 1.0 - smoothstep(0.85, 1.0, uS); o = vec4(min(c, 1.0)*a, a*(1.0 - 0.4*uS));
}`;
const wireLook = (): Look => kept('wire', () => makeLook(VERT, WIRE, { uS: f(2), uFit: vec(2, [1, 1]) }, Texture.EMPTY));

export class VoltBlow implements BlowElement {
  readonly glow = [0.24, 0.46, 1] as const;
  readonly edge = [0.62, 0.84, 1, 0.26] as const;
  readonly cold = 3;
  private wire: Mesh<Geometry, Shader> | null = null;
  private order: number[];
  /** When the bolt reaches each foe. */
  private hit: number[];
  private mid = { x: 0, y: 0 };

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), wireLook())];
  }

  constructor(private s: BlowStage) {
    const n = s.foes.length;
    this.order = chainOrder(s.foes.map((q) => q.at));
    this.hit = s.foes.map((_, i) => leapAt(s.spec.beats, this.order.indexOf(i), n) - (s.last ? 0 : s.spec.beats.OPEN * 0.6));
    this.mid = { x: s.foes.reduce((a, q) => a + q.at.x, 0) / Math.max(1, n), y: s.foes.reduce((a, q) => a + q.at.y, 0) / Math.max(1, n) };
    if (!s.last) return;
    const l = wireLook();
    setTex(l, s.last);
    (l.u.uFit as Float32Array).set(s.fit);
    this.wire = mesh(quad(0, 0, 1, 1), l);
    this.wire.scale.set(s.W, s.H);
    s.cover.addChild(this.wire);
  }

  numberAt(): number {
    return this.s.spec.beats.SPENT + 170;
  }

  /** The heart of a foe, where the bolt goes through it. */
  private heart(i: number) {
    const q = this.s.foes[i].at;
    return { x: q.x, y: q.y - this.s.tall[i] * 0.48 };
  }
  /** All of them at once: up over a moment, held, and let go as they are thrown. */
  private all(t: number): number {
    const b = this.s.spec.beats;
    return seg(t, b.SPENT - 110, b.SPENT - 50) * (1 - easeOut(seg(t, b.SPENT + 40, b.PASSED)));
  }

  private bolt(a: { x: number; y: number }, b: { x: number; y: number }, wide: number, seed: number, run: number, strength: number): void {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > 2) this.s.O.put(9, (a.x + b.x) / 2, (a.y + b.y) / 2, len, wide, seed, run, strength, false, Math.atan2(b.y - a.y, b.x - a.x));
  }

  frame(m: Moment): void {
    const { s } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { U, O, W, H } = s;
    const k = s.k;
    if (this.wire) {
      const q = seg(t, 0, b.OPEN);
      this.wire.visible = q < 1;
      wireLook().u.uS = q;
    }
    const all = this.all(t);
    m.light({ x: W * 0.5, y: s.row }, W * 0.9, 0.10 + 0.34 * all);
    if (m.over) return;
    this.order.forEach((i, n) => {
      const to = this.heart(i);
      const from = n ? this.heart(this.order[n - 1]) : { x: to.x + 40 * k, y: m.page(0, -30).y };
      const at = this.hit[i];
      const age = t - at;
      if (age < -70 || t > b.SPENT + 120) return;
      // (it leaps, burns full, thins to a thread that holds; and all the threads swell together)
      const thread = (0.34 + 0.12 * Math.sin(T * 40 + n * 2)) * (n ? 1 : 1 - seg(age, 180, 320));
      const lit = Math.max(1 - easeOut(seg(age, 40, 260)), thread, all * (n ? 1 : 0.9)) * (1 - seg(t, b.SPENT + 20, b.SPENT + 120));
      this.bolt(from, to, (n ? 46 : 64) * k * (0.75 + 0.6 * lit), n + 1, seg(age, -70, 0), lit);
      if (all > 0.05 && n > 1) this.bolt(this.heart(this.order[n - 2]), to, 40 * k, n + 31, 1, 0.75 * all);
    });
    if (all > 0.05 && this.order.length) {
      const i = this.order[0];
      this.bolt({ x: this.mid.x + 26 * k, y: m.page(0, -30).y }, this.heart(i), 96 * k, 77, 1, all);
      U.put(2, this.mid.x, this.mid.y - 14 * k, 330 * k, 190 * k, 3, 0.8, 0.40 * all);
    }
    // (static after it: short arcs along the ground where they stood, fewer and fewer)
    const left = seg(t, b.SPENT + 60, b.SPENT + 160) * (1 - seg(t, b.BACK - 200, b.LIGHT + 200));
    if (left > 0) for (let j = 0; j < (s.saver ? 3 : 7); j++) {
      const beat = Math.floor(T * 7 + j * 0.37);
      if (rnd(beat * 3 + j) > 0.62 * left + 0.12) continue;
      const q = s.foes[Math.floor(rnd(beat + j * 5) * s.foes.length)]?.at;
      if (!q) continue;
      const g = rnd(beat * 7 + j) * Math.PI * 2, l = (26 + 34 * rnd(beat + j)) * k;
      this.bolt({ x: q.x + (rnd(j + beat) - 0.5) * 50 * k, y: q.y + (rnd(j * 3 + beat) - 0.5) * 18 * k }, { x: q.x + Math.cos(g) * l, y: q.y + Math.sin(g) * l * 0.5 }, 18 * k, j + beat * 0.13, 1, 0.8 * left);
    }
    // (sparks adrift in the dark)
    for (let i = 0; i < (s.saver ? 8 : 20) && m.night > 0; i++) {
      const p = m.page(((rnd(i + 9) + 0.02 * T * (rnd(i) - 0.5) + 1) % 1) * W, H * (0.1 + 0.75 * ((rnd(i + 70) + 0.02 * T) % 1)));
      const z = (1.8 + 2.4 * rnd(i + 31)) / m.zoom;
      O.put(1, p.x, p.y, z, z, i, 0.6, m.night * (0.25 + 0.4 * rnd(i + 3)) * (0.5 + 0.5 * Math.sin(T * 5 + i * 2)));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t, T } = m;
    const { U, O } = s;
    const k = s.k;
    const { x, y } = fo.at;
    const since = t - this.hit[i];
    const age = t - b.SPENT;
    const all = this.all(t);
    const on = seg(since, -10, 30);
    // (its light: a start as it is touched, then held low; all of it as they all go)
    const lit = on * Math.max(0.42 + 0.5 * (1 - easeOut(seg(since, 0, 260))), all) * (1 - 0.35 * easeOut(seg(age, 60, 420))) * (1 - seg(t, b.BACK, b.END));
    U.put(2, x, y - 6 * k, 150 * k, 78 * k, i, 0.6, 0.50 * lit * m.stay);
    m.light(m.screen({ x, y: y - 16 * k }), 98 * k * m.zoom, 0.72 * lit);
    const thr = thrownAt(age, fo.felled);
    const away = x < this.mid.x - 4 * k ? -1 : 1;
    const room = away > 0 ? s.W - 34 * k * s.zoom - s.on[i].x : s.on[i].x - 34 * k * s.zoom;
    const px = (away * Math.min(s.spec.out, Math.max(8, room)) * thr.x) / s.zoom;
    const lift = (s.spec.up * thr.lift) / s.zoom;
    // (sparks off it as it is thrown)
    if (age > 0 && age < 700 && !m.over) for (let j = 0; j < (s.saver ? 5 : 11); j++) {
      const q = seg(age, j * 9, j * 9 + 460);
      if (q <= 0 || q >= 1) continue;
      const g = rnd(i * 17 + j) * Math.PI * 2, v = (30 + 78 * rnd(i * 5 + j)) * k * easeOut(q);
      O.put(1, x + px * 0.5 + Math.cos(g) * v, y - s.tall[i] * 0.45 + Math.sin(g) * v * 0.8 + 46 * k * q * q, (11 - 8 * q) * k * 0.6, 2.2 * k, j, 1 - 0.4 * q, 1 - q, false, g);
    }
    const shake = on * (age < 0 ? 1 : 0) * 1.3 * Math.sin(T * 90 + i * 2);
    // (a shape in the dark till it is touched)
    const black = Math.max(on, 0.9 * seg(t, 0, 60)) * (fo.felled ? 1 : 1 - easeInOut(seg(age, 260, 760)));
    return {
      x: px + shake / s.zoom, lift, rot: away * thr.rot, size: 1.02 + 0.32 * seg(age, 0, 120) * (fo.felled ? 1 - 0.7 * seg(age, 380, 760) : 1 - seg(age, 380, 820)),
      hot: black, ice: 0, rim: Math.max(0.12, Math.min(1, lit * 1.25)) * (age < 200 ? 0.85 + 0.15 * Math.sin(T * 50 + i) : 1),
      alpha: fo.felled ? 1 - easeInOut(seg(t, b.BACK - 120, b.BACK + 240)) : 1 - seg(age, 800, 920),
      fall: Math.max(0, age), hid: fo.felled || age < 800,
    };
  }

  drop(): void {
    const g = this.wire?.geometry;
    this.wire?.destroy();
    g?.destroy(true);
    setTex(wireLook());
  }
}
