// EIDOLON-RESTAGE: the Shadow Hunt on the board (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film ends in black; out of it his two eyes open over the far edge of
// the field, and nothing of him but a horned dark round them. His chains are in the foes already: they burn from his end, and snap taut. A held breath; then all of it is drawn in,
// each foe through a starlit tear under its own feet. The tears spit out those who live. Looks only: the sim holds everyone where they stand.
import { Container, Mesh, Sprite, type Geometry, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, HUNT, huntSunk, seg, type P } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';

/** His eyes, and the dark about them: a thin violet mist that his horns and his crown stand before. `uOpen` how far the eyes are open, `uHot`, `uA` how much of it there is; x runs from
 *  -1 to 1 across the quad, y as far as it is tall. */
const EYES = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uOpen, uHot, uA, uT, uTall, uSlit;
${NOISE}
float sg(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d = b - a; float h = clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0); return length(p - a - d*h) - mix(r0, r1, h); }
void main(){
  vec2 p = vec2(vUV.x*2.0 - 1.0, (0.5 - vUV.y)*uTall); float ax = abs(p.x);
  // (the shape of him, darker than the dark: a skull, two horns going out past the sides, a crown's points)
  float s = length((p - vec2(0.0, -0.10))*vec2(1.0, 1.25)) - 0.60; vec2 m = vec2(ax, p.y); s = min(s, sg(m, vec2(0.42, 0.28), vec2(0.78, 0.44), 0.15, 0.11)); s = min(s, sg(m, vec2(0.78, 0.44), vec2(0.93, 0.80), 0.11, 0.03));
  for(int i = 0; i < 4; i++){ float x = float(i)*0.115; s = min(s, sg(m, vec2(x, 0.30), vec2(x*1.25, 0.74 - 0.075*float(i) + (i == 0 ? 0.08 : 0.0)), 0.045, 0.004)); }
  float mist = 0.55 + 0.75*(vn(p*2.6 + vec2(uT*0.10, -uT*0.16)) - 0.5) + 0.4*(vn(p*6.0 - uT*0.12) - 0.5); float r = length(p*vec2(0.86, 1.0/uTall*1.9)); float fall = smoothstep(1.0, 0.15, r);
  vec3 c = vec3(0.24, 0.085, 0.60)*mist*fall*(0.55 + 0.45*uHot); float body = smoothstep(0.03, -0.03, s); c *= 1.0 - 0.96*body; c += vec3(0.36, 0.15, 0.85)*exp(-abs(s)*34.0)*0.22*fall; float a = fall*(0.55 + 0.45*body)*0.96;
  // (an eye: the lids; the iris's threads; the slit)
  vec2 e = vec2((ax - 0.47)/0.33, p.y/0.33); float t = 0.20; e = vec2(e.x*cos(t) - e.y*sin(t), e.x*sin(t) + e.y*cos(t)); float x = -e.x, q = max(0.0, 1.0 - x*x);
  float up = uOpen*0.52*pow(q, 0.72)*(1.0 - 0.34*x), lo = -uOpen*0.36*pow(q, 0.85)*(1.0 + 0.25*x), in1 = abs(x) < 1.0 ? min(up - e.y, e.y - lo) : -length(vec2(abs(x) - 1.0, e.y)); float d = max(0.0, -in1);
  vec3 g = vec3(0.50, 0.20, 1.0)*(0.42*exp(-d*7.0) + 0.15*exp(-d*2.4))*min(1.0, uOpen*2.0);
  if(in1 > -0.02){ vec2 v = e - vec2(0.0, -0.05); float l = length(v*vec2(0.92, 1.0)), an = atan(v.y, v.x); float th = 0.6*vn(vec2(an*9.0, l*2.6 - uT*0.1)) + 0.4*vn(vec2(an*31.0, l*3.0));
    vec3 i = mix(vec3(1.0, 0.93, 1.0), vec3(0.74, 0.36, 1.0), smoothstep(0.04, 0.34, l)); i = mix(i, vec3(0.34, 0.07, 0.86), smoothstep(0.28, 0.72, l)); i = mix(i, vec3(0.10, 0.01, 0.30), smoothstep(0.62, 1.05, l)); i *= 0.45 + 0.95*th; i *= 1.0 + 0.8*uHot*exp(-l*l*7.0);
    float w = uSlit*sqrt(max(0.0, 1.0 - pow(v.y/0.62, 2.0))); i *= smoothstep(-0.012, 0.03, abs(v.x) - w); i *= smoothstep(0.0, 0.13, up - e.y)*0.75 + 0.25; float k = smoothstep(0.0, 0.03, in1); g = mix(g, i, k); a = max(a, k); }
  c += g; o = vec4(min(c, 1.0), a)*uA;
}`;
const eyesLook = (): Look => kept('hunteyes', () => makeLook(VERT, EYES, { uOpen: f(), uHot: f(), uA: f(0.01), uT: f(), uTall: f(1.6), uSlit: f(0.08) }));
/** Everything drawn in to a point: threads of light running inwards and turning, the point itself, and a ring that closes on it. `uK` how far it has gone; `uR` where the ring is. */
const PULL = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uK, uR, uA, uT;
${NOISE}
void main(){
  vec2 p = vUV*2.0 - 1.0; float r = length(p); if(r > 1.0){ o = vec4(0.0); return; } float an = atan(p.y, p.x) + 1.5*uK/(0.25 + r); float c1 = an*11.0, id = floor(c1), w = abs(fract(c1) - 0.5); float ph = fract(h1(vec2(id, 3.0)) + r*0.55 + uT*(1.5 + h1(vec2(id, 9.0))));
  float line = smoothstep(0.16, 0.02, w)*smoothstep(0.0, 0.55, ph)*smoothstep(1.0, 0.75, ph)*step(0.35, h1(vec2(id, 5.0)))*smoothstep(1.0, 0.6, r)*smoothstep(0.04, 0.2, r); vec3 c = mix(vec3(0.42, 0.16, 1.0), vec3(1.0, 0.86, 1.0), 0.5*line)*line*uK;
  c += vec3(0.60, 0.30, 1.0)*exp(-r*mix(15.0, 34.0, uK))*uK*1.3 + vec3(1.0, 0.94, 1.0)*exp(-r*r*900.0)*uK; if(uR > 0.0) c += vec3(0.72, 0.44, 1.0)*(exp(-abs(r - uR)*90.0) + 0.3*exp(-abs(r - uR)*16.0))*smoothstep(0.0, 0.12, uR)*(1.0 - uR*0.35);
  c = min(c, 1.0)*uA; o = vec4(c, 0.35*max(c.r, c.b));
}`;
const pullLook = (): Look => kept('huntpull', () => makeLook(VERT, PULL, { uK: f(0.01), uR: f(), uA: f(0.01), uT: f() }));

/** The kind of a chain in the batch (`Bits`): its seed is how many times as long as it is thick. */
const CHAIN = 12, HIS = 13;
/** How tall his dark is, a share of its width. */
const TALL = 0.86;

export class HuntBlow implements BlowElement {
  readonly glow = [0.42, 0.16, 0.95] as const;
  readonly edge = [0.66, 0.38, 1, 0.3] as const;
  readonly cold = 5;
  private black: Sprite | null = null;
  private eyes: Mesh<Geometry, Shader>;
  private pull: Mesh<Geometry, Shader>;
  private box = new Container();
  /** The middle of the struck (page px), where it is all drawn in to; and where his eyes are (screen px). */
  private mid: P;
  private eyeY: number;
  /** Those the tears have given back. */
  private back: boolean[] = [];

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), eyesLook()), mesh(quad(0, 0, 4, 4), pullLook())];
  }

  constructor(private s: BlowStage) {
    if (s.last) {
      this.black = new Sprite(s.last);
      this.black.setSize(s.W, s.H);
      s.cover.addChild(this.black);
    }
    const held = s.foes.filter((_, i) => s.on[i].x > 0 && s.on[i].x < s.W);
    const of = held.length ? held : s.foes;
    const n = Math.max(1, of.length);
    this.mid = { x: of.reduce((a, x) => a + x.at.x, 0) / n, y: of.reduce((a, x) => a + x.at.y, 0) / n - 24 * s.k };
    // (over the far edge of what the camera holds: above the farthest of them, and never off the top)
    const top = s.foes.reduce((a, _, i) => (s.on[i].x > 0 && s.on[i].x < s.W ? Math.min(a, s.on[i].y - s.tall[i] * s.zoom) : a), s.H * 0.5);
    this.eyeY = Math.max(s.H * 0.15, Math.min(s.H * 0.26, top - s.W * 0.14));
    this.eyes = mesh(quad(-0.5, -0.5, 0.5, 0.5), eyesLook());
    this.pull = mesh(quad(-0.5, -0.5, 0.5, 0.5), pullLook());
    this.box.addChild(this.eyes);
    s.field.addChild(this.box);
    s.front.addChild(this.pull);
  }

  numberAt(): number {
    return HUNT.BLOW + 30;
  }

  frame(m: Moment): void {
    const { s, mid } = this;
    const b = s.spec.beats;
    const { t } = m;
    const { O, U, k } = s;
    if (this.black) {
      this.black.alpha = 1 - easeInOut(seg(t, 0, b.OPEN));
      this.black.visible = this.black.alpha > 0;
    }
    // (his eyes: they open, narrow as he draws breath, are wide as he pulls, and are gone with the light)
    const heat = seg(t, HUNT.HEAT, b.HOLD), drag = seg(t, HUNT.DRAG, HUNT.BLOW);
    const open = easeOut(seg(t, 40, 260)) * (1 - 0.6 * easeInOut(seg(t, HUNT.HEAT, b.HOLD))) + 0.62 * easeOut(seg(t, HUNT.DRAG, HUNT.DRAG + 80));
    const there = seg(t, 20, 200) * (1 - easeIn(seg(t, HUNT.BLOW - 70, HUNT.BLOW + 60)));
    const e = eyesLook().u;
    e.uOpen = Math.min(1.05, open) * (1 - easeIn(seg(t, HUNT.BLOW - 90, HUNT.BLOW)));
    e.uHot = 0.3 + 0.7 * heat;
    e.uA = m.over ? 0 : there;
    e.uT = m.T;
    e.uTall = TALL * 2;
    e.uSlit = 0.1 - 0.06 * heat;
    this.eyes.visible = !m.over && there > 0.01;
    const at = m.page(s.W / 2, this.eyeY), wide = (s.W * 1.16) / m.zoom;
    this.eyes.position.set(at.x, at.y);
    this.eyes.scale.set(wide, wide * TALL);
    m.light({ x: s.W / 2, y: this.eyeY }, s.W * 0.8, 0.22 * there);

    // (it is all drawn in, the point hangs there, and the ring closes on it)
    const p = pullLook().u;
    const ring = seg(t, HUNT.BLOW - 20, HUNT.BLOW + 190);
    p.uK = easeIn(drag) * (1 - seg(t, HUNT.BLOW, HUNT.BLOW + 110));
    p.uR = ring > 0 && ring < 1 ? 0.95 * (1 - easeOut(ring)) : 0;
    p.uA = m.over ? 0 : 1;
    p.uT = m.T;
    this.pull.visible = !m.over && ((p.uK as number) > 0.01 || (p.uR as number) > 0);
    const w = (s.W * 1.5) / m.zoom;
    this.pull.position.set(mid.x, mid.y);
    this.pull.scale.set(w, w);

    // (the light on them: from the tears under them and the chains in them)
    const calm = 1 - easeInOut(seg(t, b.BACK, b.LIGHT + 200));
    m.light({ x: s.W * 0.5, y: s.row + 24 }, s.W * 0.8, 0.3 * calm * seg(t, 60, 260));

    if (m.over) return;
    const slack = seg(t, HUNT.SNAP, HUNT.SNAP + 50), jolt = Math.max(0, 1 - (t - HUNT.SNAP) / 150) * slack;
    const chains = (1 - seg(t, HUNT.BLOW - 60, HUNT.BLOW)) * seg(t, 60, 200);
    const from = m.page(s.W / 2, this.eyeY + s.W * 0.05);
    s.foes.forEach((fo, i) => {
      const { x, y } = fo.at, h = s.tall[i], sunk = this.sunk(i, t);
      const near = s.on[i].x > -20 && s.on[i].x < s.W + 20;
      // (the light out of the tear: as it opens, as it spits, as it seals)
      const tear = seg(t, HUNT.DRAG - 60, HUNT.DRAG + 60) * (1 - seg(t, HUNT.SEAL, HUNT.SEAL + 200));
      U.put(2, x, y, 110 * k, 58 * k, i, 0.4, 0.9 * tear);
      m.light(m.screen({ x, y: y - 14 * k }), 54 * k * m.zoom, 0.55 * calm * seg(t, 40, 240));
      if (chains <= 0.01 || !near) return;
      // (one of his own, down from the dark under his eyes; and out of the ground round it, hooked in an arm and in a leg)
      const spots: [P, P][] = [[{ x: from.x + (x - from.x) * 0.3, y: from.y }, { x: x + 0.02 * h, y: y - 0.56 * h }], [{ x: x - 42 * k, y: y + 12 * k }, { x: x - 0.17 * h, y: y - 0.44 * h }], [{ x: x + 40 * k, y: y + 17 * k }, { x: x + 0.13 * h, y: y - 0.16 * h }]];
      const fat = 13 * k;
      spots.slice(0, s.saver ? 2 : 3).forEach(([a, c], j) => {
        const down = sunk * h, ty = c.y + down;
        if (j && ty > y + 2 * k) return;
        const x1 = c.x, y1 = Math.min(ty, y), hum = (j ? 1 : 2.4) * jolt * 5 * k * Math.sin(t * 0.11 + i + j * 2);
        const dx = x1 - a.x, dy = y1 - a.y, len = Math.max(fat, Math.hypot(dx, dy));
        // (not yet taut, it hangs in two lengths; then one line)
        const drop = (1 - slack) * len * (j ? 0.1 : 0.05) + hum;
        const glow = Math.max(0, Math.min(1, heat * 1.6 - (j ? 0.6 : 0)));
        if (Math.abs(drop) < 0.7 * k) O.put(j ? CHAIN : HIS, (a.x + x1) / 2, (a.y + y1) / 2, len, fat, len / fat, glow, chains, false, Math.atan2(dy, dx));
        else {
          const mx = (a.x + x1) / 2 - (dy / len) * drop, my = (a.y + y1) / 2 + Math.abs(dx / len) * drop + drop * 0.5;
          const l1 = Math.hypot(mx - a.x, my - a.y), l2 = Math.hypot(x1 - mx, y1 - my);
          // (the first half has no hook: its seed is under nothing)
          O.put(j ? CHAIN : HIS, (a.x + mx) / 2, (a.y + my) / 2, l1, fat, -l1 / fat, glow, chains, false, Math.atan2(my - a.y, mx - a.x));
          O.put(CHAIN, (mx + x1) / 2, (my + y1) / 2, l2, fat, l2 / fat, glow, chains, false, Math.atan2(y1 - my, x1 - mx));
        }
        if (jolt > 0.05) O.put(2, x1, y1, 46 * k, 46 * k, i, 0.9, 0.8 * jolt);
      });
      // (what is thrown up as one comes back)
      const spit = seg(t, HUNT.SPIT, HUNT.SPIT + 420);
      if (this.back[i] && spit > 0 && spit < 1) for (let q = 0; q < 5; q++) O.put(1, x + (rnd(i * 5 + q) - 0.5) * 60 * k * spit, y - 74 * k * Math.sin(Math.PI * spit) * (0.4 + 0.6 * rnd(q + i)), 6 * k, 6 * k, q, 0.8, 1 - spit);
    });
    // (smoke and sparks drawn in with the rest)
    const bits = s.saver ? 14 : 30;
    if (drag > 0 && t < HUNT.BLOW) for (let i = 0; i < bits; i++) {
      const q = easeIn(Math.min(1, drag * (1 + 0.5 * rnd(i + 3)))), an = rnd(i) * Math.PI * 2 + 1.2 * q, far = (150 + 190 * rnd(i * 3)) * k * (1 - q);
      O.put(i % 3 ? 1 : 3, mid.x + Math.cos(an) * far, mid.y + Math.sin(an) * far * 0.7, (i % 3 ? 7 : 44) * k * (1 - 0.6 * q), (i % 3 ? 7 : 34) * k * (1 - 0.6 * q), i, 0.7, 0.8 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)));
    }
  }

  /** How much of foe `i` is under the ground (0 to 1; below 0 it is in the air). */
  private sunk(i: number, t: number): number {
    if (t >= HUNT.SPIT && this.back[i] === undefined) this.back[i] = !this.s.foes[i].felled;
    return huntSunk(t, this.back[i] ?? false);
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const u = this.sunk(i, t), h = s.tall[i];
    const crash = t - HUNT.LAND;
    const snap = t - HUNT.SNAP;
    const jerk = snap > 0 && snap < 170 ? Math.sin(snap * 0.075) * 5 * s.k * (1 - snap / 170) : t < HUNT.SNAP ? 0 : Math.sin(m.T * 46 + i) * 1.1 * s.k * (1 - seg(t, HUNT.BLOW - 20, HUNT.BLOW));
    const land = crash > 0 && crash < 220 ? Math.sin(crash * 0.07) * 2.4 * s.k * (1 - crash / 220) : 0;
    const dark = 0.86 * (1 - easeInOut(seg(t, HUNT.SPIT, HUNT.LAND + 60)));
    // (one that the fall has killed lies burning away where it came down)
    const dies = this.back[i] && fo.felled ? seg(crash, 40, 420) : 0;
    const under = u >= 0.995 || (!this.back[i] && t >= HUNT.BLOW);
    const there = this.back[i] ? 1 - seg(t, b.PASSED + 110, b.PASSED + 210) : 1;
    return {
      x: jerk + land, lift: -u * h, sunk: Math.max(0, u) * h, rot: this.back[i] && u < 0 ? 0.5 * Math.sin(Math.PI * seg(t, HUNT.SPIT, HUNT.LAND)) * (i % 2 ? 1 : -1) : 0, size: 1,
      hot: dark, ice: 0, rim: 0.7 + 0.3 * seg(t, HUNT.HEAT, b.HOLD), alpha: under ? 0 : dies ? 1 - seg(crash, 400, 430) : there, gone: dies,
      fall: 0, hid: fo.felled || !this.back[i] || there > 0,
    };
  }

  drop(): void {
    for (const x of [this.eyes, this.pull]) {
      const g = x.geometry;
      x.destroy();
      g.destroy(true);
    }
    this.black?.destroy();
    this.box.destroy();
  }
}
