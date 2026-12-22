// EIDOLON-RESTAGE: the fire of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture, all fire going from left to
// right, tears open from the left; a river of it still pours over the foes from edge to edge and is spent; the struck hang black against it and
// are thrown along it; the ground burns on.
import { Mesh, Texture, type Geometry, type Shader } from 'pixi.js';
import { easeInOut, flown, passedAt, seg, takenAt, thrownAt } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';

/** The river of fire: along x from where it enters (0) to its end (1), across y. */
const JET = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uT, uHead, uTail, uAspect, uSeed;
${NOISE}
void main(){
  float x = vUV.x, y = (vUV.y - 0.5)*2.0;
  float body = 0.80 + 0.12*x;
  float run = uT*3.4;
  float bend = (vn(vec2(x*2.6 - run*0.8, uSeed)) - 0.5) * 0.30 * x; y -= bend;
  // (torn along the way it goes: long licks near the mouth, breaking up as it spreads)
  vec2 w = vec2(vn(vec2(x*4.0 - run*1.6, y*2.0 + uSeed)), vn(vec2(x*4.0 - run*1.9 + 7.0, y*2.0))) - 0.5;
  float n = fbm(vec2(x*uAspect*1.7 - run*2.3 + w.x*0.7, y*(3.4 - 1.5*x) + uSeed + w.y*1.3));
  float n2 = fbm(vec2(x*uAspect*4.2 - run*3.6 + w.x*2.0, y*6.5 + 9.0 + w.y*2.0));
  float edge = abs(y) / body;
  float d = 1.0 - edge + (n - 0.5)*2.3*(0.22 + x) + (n2-0.5)*(0.5 + 1.1*x) - 0.10*x*x + 0.10;
  // (its front a ragged head of flame, its root leaving the mouth when it is spent)
  float front = uHead*1.12 - x + (n - 0.5)*0.34; d *= smoothstep(0.0, 0.16, front); d *= smoothstep(-0.05, 0.22, x - uTail*1.25 + (n-0.5)*0.35 + 0.14*step(uTail,0.0));
  d -= 1.4*smoothstep(0.66, 1.0, abs(vUV.y - 0.5)*2.0);
  float h = clamp(d*0.80 + (1.0-x)*0.30*smoothstep(0.55,0.0,edge), 0.0, 1.0);
  // (tongues, not haze: the heat stepped a little, as paint is laid)
  h = mix(h, floor(h*7.0+0.5)/7.0, 0.55);
  float a = smoothstep(0.10, 0.26, d);
  vec3 c = fire(h);
  o = vec4(c*a, a*(0.62 + 0.3*(1.0-h)));
}`;

/** The film's last picture, still going from left to right, tearing open: from the left, and away from the river (`uRow`, its height on the screen)
 *  first, its torn edge burning. `uFit` how the picture covers the screen, as the film's own element does. */
const TEAR = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uT, uTorn, uRow; uniform vec2 uFit, uScreen;
${NOISE}
void main(){
  vec2 p = vec2(vUV.x*uScreen.x/uScreen.y, vUV.y); float run = uTorn*0.55;
  float n = fbm(vec2(p.x*3.0 - run*2.0, p.y*8.0)), n2 = vn(vec2(p.x*9.0 - run*7.0, p.y*24.0));
  // (drawn out to the right as it goes)
  vec2 q = vec2(vUV.x*(1.0 - 0.45*uTorn) - run*0.35 + (n-0.5)*0.10*uTorn, vUV.y + (n-0.5)*0.05*uTorn); q.x = abs(q.x);
  vec3 c = texture(uTex, 0.5 + (q-0.5)*uFit).rgb;
  float off = min(1.0, abs(vUV.y - uRow)*2.4); float g = 0.30 + vUV.x*0.62 - off*0.34 + (n-0.5)*0.62 + (n2-0.5)*0.16;
  float e = uTorn*1.55 - 0.28; float a = smoothstep(e - 0.03, e + 0.03, g); float rim = smoothstep(e + 0.20, e, g);
  c = mix(c, fire(0.98 - 0.55*smoothstep(e+0.06, e-0.02, g)), rim*0.85);
  o = vec4(min(c, 1.0)*a, a);
}`;


const riverLook = (): Look => kept('river', () => makeLook(VERT, JET, { uT: f(), uHead: f(), uTail: f(), uAspect: f(3), uSeed: f(3.7) }));
const tearLook = (): Look => kept('tear', () => makeLook(VERT, TEAR, { uT: f(), uTorn: f(2), uRow: f(0.4), uFit: vec(2, [1, 1]), uScreen: vec(2, [1, 2]) }, Texture.EMPTY));

export class FireBlow implements BlowElement {
  readonly glow = [1, 0.4, 0.1] as const;
  readonly edge = [1, 0.72, 0.28, 0.4] as const;
  readonly cold = 0;
  private river: Mesh<Geometry, Shader>;
  private tear: Mesh<Geometry, Shader> | null = null;
  /** When the river takes each foe, and when it has left it. */
  private taken: number[];
  private passed: number[];
  private flow = 1;

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), riverLook()), mesh(quad(0, 0, 4, 4), tearLook())];
  }

  constructor(private s: BlowStage) {
    const b = s.spec.beats;
    this.taken = s.on.map((p) => takenAt(b, p.x, s.W) * (s.last ? 1 : 0.4));
    this.passed = s.on.map((p) => passedAt(b, p.x, s.W));
    this.river = mesh(quad(0, -0.5, 1, 0.5), riverLook());
    s.field.addChild(this.river);
    if (s.last) {
      const l = tearLook();
      setTex(l, s.last);
      (l.u.uScreen as Float32Array).set([s.W, s.H]);
      (l.u.uFit as Float32Array).set(s.fit);
      this.tear = mesh(quad(0, 0, 1, 1), l);
      this.tear.scale.set(s.W, s.H);
      s.cover.addChild(this.tear);
    }
  }

  numberAt(i: number): number {
    return this.passed[i] - 60;
  }

  frame(m: Moment): void {
    const { s } = this;
    const { W, H, row } = s;
    const b = s.spec.beats;
    const { t, T } = m;
    if (this.tear) {
      const torn = seg(t, 0, b.OPEN);
      this.tear.visible = torn < 1;
      const u = tearLook().u;
      u.uT = T;
      u.uTorn = torn;
      u.uRow = row / H;
    }
    // (over them from edge to edge, thinning as it is spent, its root and then its end going off to the right)
    const tail = seg(t, b.SPENT, b.PASSED);
    this.flow = 1 - tail;
    this.river.visible = tail < 1 && m.stay > 0;
    if (this.river.visible) {
      const at = m.page(-W * 0.12, row);
      const u = riverLook().u;
      const tall = s.spec.tall;
      this.river.position.set(at.x, at.y);
      this.river.scale.set((W * 1.42) / m.zoom, (H * tall * (1 + 0.5 * (1 - seg(t, 0, b.SPENT)))) / m.zoom);
      u.uT = T;
      u.uHead = 1.2;
      u.uTail = tail * 0.98;
      u.uAspect = (W * 1.42) / (H * tall);
      m.light({ x: W * (0.5 + 0.7 * tail), y: row }, W * 0.85, 0.55 * this.flow);
    }
    // (the ground between them, where it ran)
    const { U, O } = s;
    const k = s.k;
    const bed = seg(t, 60, 260) * (1 - 0.12 * seg(t, b.PASSED, b.BACK)) * (1 - 0.3 * seg(t, b.BACK, b.END)) * m.stay;
    if (bed > 0 && s.foes.length) for (let i = 0; i < (s.saver ? 5 : 9); i++) {
      const p = s.foes[i % s.foes.length].at;
      U.put(5, p.x + (rnd(i + 3) - 0.35) * 120 * k, p.y + (rnd(i + 23) - 0.4) * 46 * k, 96 * k, (30 + 34 * rnd(i + 9)) * k * bed, rnd(i + 51), 0.85, bed, true);
    }
    // (embers going over with it, then rising)
    for (let i = 0; i < (s.saver ? 12 : 30) && m.night > 0; i++) {
      const fast = this.flow * 1.5 + 0.12;
      const ph = (T * (0.16 + 0.2 * rnd(i)) + rnd(i + 5)) % 1;
      const q = m.page(((rnd(i + 9) + (t / 1000) * fast * (0.6 + rnd(i + 2)) + 0.05 * Math.sin(T + i)) % 1.1) * W, H * (0.95 - 0.9 * ph));
      const z = (2.4 + 3.6 * rnd(i + 31)) / m.zoom;
      O.put(1, q.x, q.y, z * (1 + 3 * this.flow), z, i, 0.8, m.night * 0.9 * Math.sin(Math.PI * ph));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const k = s.k;
    const age = flown(b, t, this.taken[i]);
    const thr = thrownAt(age, fo.felled);
    // (the throw is the screen's: as far on a board held close as on one held back; and never out of the picture)
    const room = Math.max(10, s.W - 34 * k * s.zoom - s.on[i].x);
    const x = (Math.min(s.spec.out, room) * thr.x) / s.zoom, lift = (s.spec.up * thr.lift) / s.zoom;
    const at = { x: fo.at.x + x, y: fo.at.y };
    const { U, O } = s;
    // (its ground: high while the river feeds it, low and glowing after)
    const burn = seg(age, 0, 90) * (1 - 0.22 * seg(t, this.passed[i], this.passed[i] + 140)) * (1 - 0.3 * seg(t, b.BACK, b.END)) * m.stay;
    if (burn > 0) {
      U.put(2, fo.at.x + x * 0.5, at.y - 4 * k, 170 * k, 84 * k, i, 0.5, 0.5 * burn);
      U.put(5, fo.at.x + x * 0.4, at.y + 7 * k, 112 * k, 64 * k * burn, rnd(i * 3), 0.95, burn, true);
      O.put(5, fo.at.x + x * 0.4 + 6 * k, at.y + 13 * k, 84 * k, 30 * k * burn, rnd(i * 3 + 1), 0.95, burn, true);
    }
    m.light(m.screen({ x: at.x, y: at.y - 12 * k }), 105 * k * m.zoom, (0.62 + 0.25 * this.flow) * Math.min(1, burn * 1.6));
    // (sparks torn off it along the river)
    if (age > 0 && age < 900 && !m.over) for (let j = 0; j < (s.saver ? 5 : 10); j++) {
      const q = seg(age, j * 26, j * 26 + 520);
      if (q <= 0 || q >= 1) continue;
      const r = rnd(i * 17 + j);
      O.put(1, at.x + (20 + 130 * r) * q * k, at.y - (12 + 26 * rnd(i * 5 + j)) * k - lift - 24 * k * Math.sin(Math.PI * q) * (r - 0.3), (9 - 6 * q) * k * 0.7, 2.6 * k * 0.7, j, 1 - 0.5 * q, 1 - q * q, false, -0.2 + 0.4 * r);
    }
    // (black against it, its light along the edge they turn to it; thrown up at us, so nearer in the air; one left standing is itself again)
    const near = 0.5 * seg(age, 0, 120) * (fo.felled ? 1 - 0.7 * seg(age, 460, 820) : 1 - seg(age, 420, 900));
    return {
      x, lift, rot: thr.rot, size: 1 + near,
      hot: seg(age, 0, 70) * (fo.felled ? 1 : 1 - seg(t, this.passed[i] + 60, this.passed[i] + 420)), ice: 0,
      rim: 0.35 + 0.65 * this.flow, alpha: fo.felled ? 1 - easeInOut(seg(t, b.BACK - 120, b.BACK + 260)) : 1 - seg(age, 1000, 1150),
      fall: Math.max(0, age), hid: fo.felled || age < 1000,
    };
  }

  drop(): void {
    for (const x of [this.river, this.tear]) {
      const g = x?.geometry;
      x?.destroy();
      g?.destroy(true);
    }
    setTex(tearLook());
  }
}
