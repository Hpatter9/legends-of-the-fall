// EIDOLON-RESTAGE: the lightning of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is burning blue wire: its panes
// go dark first and the wires last, and they are out. A bolt comes down on one of the struck and goes round them, again and again, faster each time and branching
// thicker, till they are joined in one blazing web that shakes; then one great strike from the top of the picture lands among them, each outline alight for a
// beat, and throws them; and the current runs out along the edges of the tiles.
import { Mesh, Texture, type Geometry, type Shader } from 'pixi.js';
import { chainOrder, easeInOut, easeOut, flown, leaps, seg, thrownAt } from '../eidolonBlowRules';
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
  /** Each leap of the bolt: when, from which foe (-1: out of the sky) and to which. */
  private run: { at: number; from: number; to: number }[];
  /** The threads it leaves between them: each pair once, and when it was first joined. */
  private web: { a: number; b: number; at: number }[] = [];
  /** When each foe is first touched. */
  private hit: number[];
  private mid = { x: 0, y: 0 };

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), wireLook())];
  }

  constructor(private s: BlowStage) {
    const n = s.foes.length;
    const b = s.spec.beats;
    const order = chainOrder(s.foes.map((q) => q.at));
    this.run = leaps(b, n).map((l, i, all) => ({ at: l.at, to: order[l.n], from: i && n > 1 ? order[all[i - 1].n] : -1 }));
    this.hit = s.foes.map((_, i) => this.run.find((l) => l.to === i)?.at ?? b.OPEN);
    const join = (a: number, c: number, at: number) => {
      if (a >= 0 && a !== c && !this.web.some((w) => (w.a === a && w.b === c) || (w.a === c && w.b === a))) this.web.push({ a, b: c, at });
    };
    for (const l of this.run) join(l.from, l.to, l.at);
    // (and across, as it closes into one)
    const far = Math.max(1, s.saver ? 4 : 9);
    for (let i = 0; i < n && this.web.length < n + far; i++) for (let j = i + 1; j < n && this.web.length < n + far; j++) join(order[i], order[j], b.SPENT - 330 + 110 * rnd(i * 5 + j));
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
    return this.s.spec.beats.HOLD + this.s.spec.beats.HOLD_MS + 90;
  }

  /** How far it has built (0 to 1): all of it grows together, and never goes back until the strike. */
  private charge(t: number): number {
    const b = this.s.spec.beats;
    return seg(t, b.OPEN, b.SPENT - 40);
  }
  /** The great strike: whole at once, held, and dying over what follows. */
  private strike(t: number): number {
    const b = this.s.spec.beats;
    return seg(t, b.SPENT - 16, b.SPENT + 12) * (1 - easeInOut(seg(t, b.HOLD, b.HOLD + b.HOLD_MS + 230)));
  }
  /** The heart of a foe, where the bolt goes through it, shaking as the web tightens. */
  private heart(i: number, m: Moment) {
    const q = this.s.foes[i].at;
    const c = this.charge(m.t) ** 2 * (m.t < this.s.spec.beats.SPENT ? 5.5 : 0) * this.s.k;
    return { x: q.x + c * Math.sin(m.T * 83 + i * 2.1), y: q.y - this.s.tall[i] * 0.48 + c * 0.7 * Math.cos(m.T * 71 + i * 3.7) };
  }

  private bolt(a: { x: number; y: number }, b: { x: number; y: number }, wide: number, seed: number, run: number, strength: number, under = false): void {
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (len > 2) (under ? this.s.U : this.s.O).put(9, (a.x + b.x) / 2, (a.y + b.y) / 2, len, wide, seed, run, strength, false, Math.atan2(b.y - a.y, b.x - a.x));
  }

  frame(m: Moment): void {
    const { s } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { U, O, W, H } = s;
    const k = s.k;
    if (this.wire) {
      const q = seg(t, 0, b.OPEN + 60);
      this.wire.visible = q < 1;
      wireLook().u.uS = q;
    }
    const c = this.charge(t), blow = this.strike(t);
    const before = t < b.SPENT;
    m.light({ x: W * 0.5, y: s.row }, W * (0.7 + 0.35 * c), before ? 0.06 + 0.34 * c * c : Math.max(0.12, 0.66 * blow));
    if (m.over) return;
    const sky = m.page(0, -30).y;
    if (before) {
      // (the threads of it: thicker and brighter as it goes round)
      for (const [n, w] of this.web.entries()) {
        const on = seg(t, w.at, w.at + 40);
        if (on > 0) this.bolt(this.heart(w.a, m), this.heart(w.b, m), (30 + 74 * c * c) * k, n * 1.7 + 3, 1, on * (0.30 + 0.70 * c * c));
      }
      // (its head, and the last few places it has been)
      for (let i = 0; i < this.run.length; i++) {
        const l = this.run[i];
        const age = t - l.at;
        if (age < -45 || age > 210) continue;
        const to = this.heart(l.to, m);
        const from = l.from < 0 ? { x: to.x + (rnd(i) - 0.35) * 110 * k, y: sky } : this.heart(l.from, m);
        const lit = 1 - 0.85 * easeOut(seg(age, 30, 200));
        this.bolt(from, to, (l.from < 0 ? 62 : 48) * k * (0.8 + 0.5 * c), i + 1, seg(age, -45, 0), lit);
        // (and forks off it into the ground, more of them each time round)
        const forks = Math.min(s.saver ? 1 : 3, Math.floor((i / Math.max(1, s.foes.length)) * 1.2));
        for (let j = 0; j < forks && age > 0; j++) {
          const g = rnd(i * 7 + j) * Math.PI * 2, r = (34 + 58 * rnd(i * 3 + j) * (0.5 + c)) * k;
          this.bolt(to, { x: to.x + Math.cos(g) * r, y: to.y + Math.sin(g) * r * 0.6 + s.tall[l.to] * 0.3 }, 24 * k, i * 3 + j, 1, 0.8 * lit);
        }
      }
      U.put(2, this.mid.x, this.mid.y - 14 * k, 340 * k, 200 * k, 3, 0.8, 0.52 * c * c);
    }
    if (blow > 0.01) {
      // (one thing, from the top of the picture to the ground among them, its roots going out to each)
      const foot = { x: this.mid.x, y: this.mid.y + 4 * k };
      U.put(2, foot.x, foot.y, 430 * k, 230 * k, 5, 0.9, 0.72 * blow);
      U.put(2, foot.x, (sky + foot.y) / 2, 210 * k, (foot.y - sky) * 1.5, 6, 0.6, 0.50 * blow);
      this.bolt({ x: foot.x + 18 * k, y: sky }, foot, 250 * k, 91, 1, blow);
      this.bolt({ x: foot.x - 60 * k, y: sky }, foot, 120 * k, 92, 1, 0.8 * blow);
      this.bolt({ x: foot.x + 96 * k, y: sky }, foot, 110 * k, 93, 1, 0.7 * blow);
      if (t < b.HOLD + b.HOLD_MS + 90) s.foes.forEach((q, i) => this.bolt(foot, { x: q.at.x, y: q.at.y - s.tall[i] * 0.3 }, 60 * k, i + 101, 1, blow));
    }
    // (the current, running out along the edges of the tiles)
    for (const [n, e] of s.edges.entries()) {
      const age = t - (b.SPENT + 30 + e.d * 85);
      if (age < 0 || age > 420) continue;
      const back = rnd(n) > 0.5;
      this.bolt(back ? e.b : e.a, back ? e.a : e.b, 15 * k, n * 0.7, seg(age, 0, 50), 0.95 * (1 - easeOut(seg(age, 90, 420))) * (1 - 0.09 * e.d), true);
    }
    // (static after it: short arcs along the ground where they stood, fewer and fewer)
    const left = seg(t, b.HOLD + 100, b.HOLD + 240) * (1 - seg(t, b.BACK - 160, b.LIGHT + 200));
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
    // (they hang a beat in the strike before it throws them)
    const age = flown(b, t, b.SPENT + 40);
    const c = this.charge(t), blow = this.strike(t);
    const all = t < b.SPENT ? 0.9 * c * c : blow;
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
    const shake = on * (t < b.SPENT ? 1 + 3.2 * c * c : 0) * Math.sin(T * 90 + i * 2);
    // (a shape in the dark till it is touched)
    const black = Math.max(on, 0.9 * seg(t, 0, 60)) * (fo.felled ? 1 : 1 - easeInOut(seg(age, 260, 760)));
    return {
      x: px + shake / s.zoom, lift, rot: away * thr.rot, size: 1.02 + 0.32 * seg(age, 0, 120) * (fo.felled ? 1 - 0.7 * seg(age, 380, 760) : 1 - seg(age, 380, 820)),
      hot: black, ice: 0, rim: Math.max(0.12, Math.min(1, lit * 1.25)) * (age < 200 ? 0.85 + 0.15 * Math.sin(T * 50 + i) : 1),
      line: on * (t < b.SPENT ? 0.45 * c * c : Math.max(blow, 0.55 * (1 - seg(age, 60, 380)))),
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
