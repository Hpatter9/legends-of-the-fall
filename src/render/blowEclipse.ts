// EIDOLON-RESTAGE: the Black Sun on the board (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is the light in his opening claw: it burns away from
// its own middle, and the board is behind it, dark, his black sun standing over the far edge, each of the struck a black figure on a little lit ground with its shadow thrown at us. His
// chains spring out of the ground under them, one, three, then all, and pull tight. A held breath; then the light goes out of everything into one point, and those who have
// fallen are hauled down through a tear each, lit from under them, their hands last. Those who live are wrenched to their knees, and let go. The day comes back from the middle outwards. Looks only.
import { Mesh, Texture, type Geometry, type Shader } from 'pixi.js';
import { BLOWS, chainsAt, easeIn, easeInOut, easeOut, handsAt, sunkAt, seg, type EclipseTimes, type P } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';

/** The film's last picture, eaten from the light in it outwards, its edge burning gold. */
const CLAW = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uS, uTall; uniform vec2 uFit;
${NOISE}
void main(){
  vec2 d = (vUV - vec2(0.5, 0.515))*vec2(1.0, uTall); float r = length(d), an = atan(d.y, d.x); float n = vn(vec2(an*3.0 + 20.0, uS*2.0)) - 0.5 + 0.5*(vn(vec2(an*11.0 + 60.0, r*4.0 - uS*3.0)) - 0.5); float e = r - (uS*1.75 - 0.12) - 0.22*n*(0.3 + uS);
  float a = smoothstep(0.0, 0.03, e); vec3 c = texture(uTex, 0.5 + (vUV - 0.5)*uFit).rgb; float rim = exp(-max(e, 0.0)*9.0); c = mix(c, vec3(1.0, 0.78, 0.36), 0.75*rim) * (1.0 - 0.45*uS);
  float halo = exp(-max(-e, 0.0)*7.0)*(1.0 - a)*(1.0 - uS); o = vec4(min(c, 1.0)*a + vec3(1.0, 0.56, 0.16)*halo*0.7, max(a, halo*0.25));
}`;
const clawLook = (): Look => kept('eclipseclaw', () => makeLook(VERT, CLAW, { uS: f(2), uTall: f(2), uFit: vec(2, [1, 1]) }, Texture.EMPTY));

/** The black sun and the fire that stands round it. `uR` how large it is, a share of the quad's half. */
const SUN = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uR, uA, uT;
${NOISE}
void main(){
  vec2 d = vUV*2.0 - 1.0; float l = length(d); if(l > 1.0){ o = vec4(0.0); return; } vec2 dir = d/max(l, 0.001); float r = l/max(uR, 0.001), o1 = max(r - 1.0, 0.0);
  float wide = fbm(dir*2.6 - dir*uT*0.35 + 7.0), fine = fbm(dir*8.5 - dir*(uT*1.5 - o1*2.4) + 31.0); float reach = 0.10 + 1.15*pow(clamp(wide*1.5 - 0.22, 0.0, 1.0), 1.6); float k = 1.0 - o1/reach - 1.1*(fine - 0.47)*smoothstep(0.02, 0.25, o1); float tong = smoothstep(0.0, 0.18, k);
  vec3 c = mix(vec3(0.20, 0.04, 0.55), vec3(0.78, 0.38, 1.0), clamp(k*k, 0.0, 1.0))*tong + vec3(1.0, 0.80, 1.0)*exp(-o1*42.0)*0.9 + vec3(0.12, 0.03, 0.30)*exp(-o1*2.0); float edge = smoothstep(1.0, 0.7, l), body = smoothstep(1.0, 0.97, r);
  c = c*(1.0 - body)*edge; o = vec4(min(c, 1.0), max(body, 0.55*tong*edge*(1.0 - body)))*uA;
}`;
const sunLook = (): Look => kept('eclipsesun', () => makeLook(VERT, SUN, { uR: f(0.4), uA: f(0.01), uT: f() }));

/** Everything drawn in to a point: threads of light running inwards and turning, and the point itself. `uK` how far it has gone. */
const PULL = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uK, uP, uT;
${NOISE}
void main(){
  vec2 p = vUV*2.0 - 1.0; float r = length(p); if(r > 1.0){ o = vec4(0.0); return; } float an = atan(p.y, p.x) + 1.5*uK/(0.25 + r); float c1 = an*11.0, id = floor(c1), w = abs(fract(c1) - 0.5); float ph = fract(h1(vec2(id, 3.0)) + r*0.55 + uT*(1.5 + h1(vec2(id, 9.0))));
  float line = smoothstep(0.16, 0.02, w)*smoothstep(0.0, 0.55, ph)*smoothstep(1.0, 0.75, ph)*step(0.35, h1(vec2(id, 5.0)))*smoothstep(1.0, 0.6, r)*smoothstep(0.04, 0.2, r); vec3 c = mix(vec3(0.42, 0.16, 1.0), vec3(1.0, 0.82, 0.62), 0.6*line)*line*uK;
  c += vec3(0.60, 0.30, 1.0)*exp(-r*30.0)*uP*0.9 + vec3(1.0, 0.86, 0.62)*exp(-r*r*1500.0)*uP*1.3; c = min(c, 1.0); o = vec4(c, 0.35*max(c.r, c.b));
}`;
const pullLook = (): Look => kept('eclipsepull', () => makeLook(VERT, PULL, { uK: f(0.01), uP: f(0.01), uT: f() }));

/** The kind of a chain in the batch (`Bits`): its seed is how many times as long as it is thick (below nothing: no hook at its end). */
const CHAIN = 13, TEAR = 14, HAND = 15;

export class EclipseBlow implements BlowElement {
  /** (his violet, and none of it in the day that comes back) */
  readonly glow: [number, number, number] = [0.42, 0.16, 0.95];
  readonly edge = [0.70, 0.42, 1, 0.16] as const;
  readonly cold = 6;
  private claw: Mesh<Geometry, Shader> | null = null;
  private sun: Mesh<Geometry, Shader>;
  private pull: Mesh<Geometry, Shader>;
  /** The middle of the struck (page px), where it is all drawn in to; and when each one's chains come up. */
  private mid: P;
  private at: number[];
  private e: EclipseTimes;

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), clawLook()), mesh(quad(0, 0, 4, 4), sunLook()), mesh(quad(0, 0, 4, 4), pullLook())];
  }

  constructor(private s: BlowStage) {
    this.e = s.spec.eclipse ?? BLOWS.vaelkhar.eclipse!;
    if (s.last) {
      const l = clawLook();
      setTex(l, s.last);
      (l.u.uFit as Float32Array).set(s.fit);
      l.u.uTall = s.H / s.W;
      this.claw = mesh(quad(0, 0, 1, 1), l);
      this.claw.scale.set(s.W, s.H);
      s.cover.addChild(this.claw);
    }
    const held = s.foes.filter((_, i) => s.on[i].x > 0 && s.on[i].x < s.W);
    const of = held.length ? held : s.foes;
    const n = Math.max(1, of.length);
    this.mid = { x: of.reduce((a, x) => a + x.at.x, 0) / n, y: of.reduce((a, x) => a + x.at.y, 0) / n - 20 * s.k };
    this.at = chainsAt(s.foes.map((x) => x.at), this.mid, this.e);
    this.sun = mesh(quad(-0.5, -0.5, 0.5, 0.5), sunLook());
    this.pull = mesh(quad(-0.5, -0.5, 0.5, 0.5), pullLook());
    s.field.addChild(this.sun);
    s.front.addChild(this.pull);
  }

  numberAt(): number {
    return this.e.BLOW + 20;
  }

  frame(m: Moment): void {
    const { s, mid } = this;
    const { t, T } = m;
    const { W, H } = s;
    if (this.claw) {
      const q = seg(t, 0, s.spec.beats.OPEN);
      this.claw.visible = q < 1;
      clawLook().u.uS = q * (0.55 + 0.45 * q);
    }
    // (his sun over the far edge; it is drawn in with the rest)
    const drag = seg(t, this.e.DRAG, this.e.DRAG + 0.8 * (this.e.BLOW - this.e.DRAG)), gone = easeInOut(drag);
    const wide = (W * 0.86) / m.zoom, at = m.page(W / 2, H * 0.135), to = { x: at.x + (mid.x - at.x) * gone, y: at.y + (mid.y - at.y) * gone };
    const u = sunLook().u;
    u.uR = 0.36;
    u.uA = m.over ? 0 : 1 - gone;
    u.uT = T;
    this.sun.visible = !m.over && gone < 1;
    this.sun.position.set(to.x, to.y);
    this.sun.scale.set(wide * (1 - gone));
    const p = pullLook().u;
    const point = (0.55 * seg(t, this.e.DRAG + 80, this.e.GONE) + 0.45 * seg(t, this.e.SEAL - 60, this.e.BLOW)) * (1 - easeInOut(seg(t, this.e.DAY, this.e.DAY + 160)));
    p.uK = 0.8 * easeInOut(drag) * (1 - seg(t, this.e.BLOW, this.e.BLOW + 90));
    p.uP = point;
    p.uT = T;
    this.pull.visible = !m.over && (point > 0.01 || (p.uK as number) > 0.01);
    const w = (W * 1.5) / m.zoom;
    this.pull.position.set(mid.x, mid.y);
    this.pull.scale.set(w, w);
    // (the day, from the middle outwards)
    const day = seg(t, this.e.DAY, s.spec.beats.LIGHT);
    [0.42, 0.16, 0.95].forEach((v, i) => (this.glow[i] = v * (1 - Math.min(1, day * 3))));
    if (day > 0) m.light(m.screen(mid), H * (0.04 + 1.5 * easeInOut(day)), 2.4 * Math.min(1, day * 4));
    // (what is left of the light, on the far ground under his sun)
    m.light({ x: W / 2, y: H * 0.2 }, W * 0.75, 0.30 * (1 - gone) * seg(t, 60, 260) * (day > 0 ? 0 : 1));
    if (drag > 0 && drag < 1) for (let i = 0; i < (s.saver ? 12 : 26); i++) {
      const q = easeIn(Math.min(1, drag * (1 + 0.5 * rnd(i + 3)))), an = rnd(i) * Math.PI * 2 + 1.2 * q, far = (150 + 190 * rnd(i * 3)) * s.k * (1 - q);
      s.O.put(1, mid.x + Math.cos(an) * far, mid.y + Math.sin(an) * far * 0.7, 6 * s.k * (1 - 0.6 * q), 6 * s.k * (1 - 0.6 * q), i, 0.7, 0.8 * Math.sin(Math.PI * Math.min(1, q * 0.9 + 0.1)));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const fo = s.foes[i];
    const { t } = m;
    const { U, O, k } = s;
    const { x, y } = fo.at, h = Math.max(46 * k, s.tall[i]);
    const T0 = this.at[i];
    const { e } = this;
    const lit = seg(t, 40, 240) * (1 - easeInOut(seg(t, fo.felled ? e.DRAG : e.GONE, fo.felled ? e.DRAG + 0.5 * (e.GONE - e.DRAG) : e.BLOW)));
    const down = fo.felled ? sunkAt(t, e) : 0;
    const freed = seg(t, this.e.BLOW + 30, this.e.BLOW + 200);
    const tight = seg(t, this.e.TIGHT, this.e.TIGHT + 70);
    // (one who lives goes to its knees; a boss will not, and strains)
    const knees = fo.felled ? 0 : (fo.boss ? 0.3 : 1) * easeOut(tight) * (1 - easeInOut(seg(t, this.e.BLOW + 90, this.e.BLOW + 420)));
    const age = t - T0, jolt = Math.max(Math.max(0, 1 - Math.abs(age - 70) / 110), t > this.e.TIGHT ? Math.max(0, 1 - (t - this.e.TIGHT) / 150) : 0);
    const strain = t > this.e.TIGHT && t < this.e.BLOW ? (fo.boss ? 2.2 : 1) * Math.sin(m.T * 46 + i * 2) * 1.1 * k : 0;
    if (!m.over) {
      // (the ground it stands on, a little lit from behind; its shadow, long, towards us)
      const side = Math.max(-1, Math.min(1, (s.on[i].x / s.W) * 2 - 1)), lean = Math.PI / 2 - 0.55 * side, long = h * (1.5 + 0.5 * seg(t, 120, 700)) * (1 - 0.35 * knees);
      U.put(2, x, y, h * 2.5, h * 1.15, i, 0.4, 0.42 * lit);
      U.put(11, x + (Math.cos(lean) * long) / 2, y + (Math.sin(lean) * long * 0.62) / 2, long, h * 0.5, i, 1, 0.95 * lit, false, Math.atan2(Math.sin(lean) * 0.62, Math.cos(lean)));
      m.light(m.screen({ x, y: y - 6 * k }), h * 1.5 * m.zoom, 0.72 * lit);
      // (the tear it goes down through: ripped open as they drag, the light standing up out of it behind it; its hands at the edge, the last of it; and closed)
      if (fo.felled) {
        const open = easeOut(seg(t, e.DRAG - 90, e.DRAG + 60)) * (1 - easeIn(seg(t, e.GONE, e.SEAL))), wide = Math.max(74 * k, h * 1.35);
        if (open > 0.01) {
          U.put(2, x, y - h * 0.34, h * 2.0 * open, h * 2.0, i, 0.6, 0.6 * open);
          U.put(TEAR, x, y, wide * (0.35 + 0.65 * open), wide * 0.5 * open, rnd(i + 3), 0.9, Math.min(1, open * 3));
          m.light(m.screen({ x, y: y - 8 * k }), wide * 1.15 * m.zoom, 0.62 * open);
        }
        const slid = handsAt(t, e), hands = seg(down, 0.62, 0.78);
        if (fo.hands && hands > 0 && slid < 1) for (const side of [-1, 1]) {
          const big = Math.max(17 * k, h * 0.30), up = big * (0.25 + 0.75 * hands) * (1 - slid);
          O.put(HAND, x + side * h * (0.20 - 0.06 * slid) + 1.2 * k * Math.sin(m.T * 31 + side + i), y + 3 * k, side * big * 1.05, up, rnd(i * 2 + side), 0.9, Math.min(1, hands * 2), true, side * 0.16);
        }
      }
      const there = seg(age, 0, 30) * (fo.felled ? 1 - seg(t, e.GONE - 60, e.GONE) : 1 - freed);
      if (there > 0.01 && s.on[i].x > -40 && s.on[i].x < s.W + 40) {
        const all: [number, number, number][] = [[-0.62, -0.17, 0.60], [0.60, 0.15, 0.42], [-0.95, -0.10, 0.86], [0.98, 0.12, 0.80], [0.1, 0.02, 0.24]];
        const n = fo.boss ? (s.saver ? 3 : 5) : s.saver ? 1 : 2;
        const fat = (fo.boss ? 13.5 : 10.5) * k, out = Math.max(34 * k, h * 0.62);
        all.slice(0, n).forEach(([gx, bx, up], j) => {
          // (out of the ground beside it, and into it; earth thrown up)
          const a: P = { x: x + gx * out, y: y + (10 + 5 * j) * k }, grow = easeOut(seg(age, j * 22, j * 22 + 95));
          const c: P = { x: x + bx * h * (1 - 0.4 * down) + strain, y: Math.min(y + 2 * k, y - up * h * (1 - 0.30 * knees) + down * h) };
          if (grow <= 0) return;
          U.put(2, a.x, a.y, 54 * k, 26 * k, j, 0.8, there * (0.16 + 0.34 * jolt));
          const slack = (1 - tight) * (1 - 0.6 * grow), hum = jolt * 4 * k * Math.sin(t * 0.13 + j * 2 + i);
          const ex = a.x + (c.x - a.x) * grow, ey = a.y + (c.y - a.y) * grow, dx = ex - a.x, dy = ey - a.y, len = Math.max(fat, Math.hypot(dx, dy)), heat = Math.max(0.04, 0.5 * jolt, 0.42 * seg(t, this.e.DRAG - 60, this.e.DRAG + 120));
          const off = slack * len * 0.16 + hum;
          if (Math.abs(off) < 0.8 * k) O.put(CHAIN, (a.x + ex) / 2, (a.y + ey) / 2, len, fat, len / fat, heat, there, false, Math.atan2(dy, dx));
          else {
            const mx = (a.x + ex) / 2 - (dy / len) * off * Math.sign(gx || 1), my = (a.y + ey) / 2 + (dx / len) * off * Math.sign(gx || 1);
            const l1 = Math.hypot(mx - a.x, my - a.y), l2 = Math.hypot(ex - mx, ey - my);
            O.put(CHAIN, (a.x + mx) / 2, (a.y + my) / 2, l1, fat, -l1 / fat, heat, there, false, Math.atan2(my - a.y, mx - a.x));
            O.put(CHAIN, (mx + ex) / 2, (my + ey) / 2, l2, fat, l2 / fat, heat, there, false, Math.atan2(ey - my, ex - mx));
          }
          if (grow >= 1 && jolt > 0.05) O.put(2, c.x, c.y, 34 * k, 34 * k, j, 0.9, 0.55 * jolt);
          const fly = seg(age, j * 22, j * 22 + 380);
          if (fly > 0 && fly < 1 && !s.saver) for (let q = 0; q < 3; q++) O.put(1, a.x + (rnd(i * 5 + q + j) - 0.5) * 50 * k * fly, a.y - 50 * k * Math.sin(Math.PI * fly) * (0.4 + 0.6 * rnd(q + i)), 5 * k, 5 * k, q, 0.8, 1 - fly);
        });
      }
    }
    const black = seg(t, 0, 90) * (fo.felled ? 1 : 1 - easeInOut(seg(t, this.e.DAY + 60, this.e.DAY + 420)));
    const back = s.spec.beats.PASSED + 160;
    return {
      x: strain + jolt * 2.4 * k * Math.sin(t * 0.09 + i), lift: 0, sunk: down * h, rot: 0.13 * knees * (i % 2 ? 1 : -1), size: 1, sx: 1 + 0.05 * knees - 0.22 * down, sy: 1 - 0.27 * knees,
      hot: black, ice: 0, rim: fo.felled ? 0.55 + 0.3 * lit + 0.15 * jolt : 0.45 + 0.4 * lit + 0.15 * jolt, alpha: fo.felled ? (down >= 0.995 ? 0 : 1) : 1 - seg(t, back, back + 100), fall: 0, hid: fo.felled || t < back,
    };
  }

  drop(): void {
    for (const x of [this.claw, this.sun, this.pull]) {
      const g = x?.geometry;
      x?.destroy();
      g?.destroy(true);
    }
    setTex(clawLook());
  }
}
