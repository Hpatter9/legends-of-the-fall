// DUCHESS-EIDOLON: Duchess's blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). Her charge comes out of the film on to the board: its last picture, the hearth's light, is blown away down
// her lane, and what comes behind it is a low wall of dust and torn heather, rolling from the heroes' side to the foes', a great horned shape in it for a moment; the struck are knocked aside as it
// passes; and what she carries streams out behind her in pale lights, back to the heroes she has mended, one of them stopping at the one she raised. Heather, bone white and pale blue, the sun low behind.
import { Matrix, Mesh, Rectangle, Sprite, Texture, type Geometry, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, heathLane, heathLights, seg, thrownAt, type HeathLane, type P } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';
import { loadImage } from './loadImage';

/** The film's last picture going: blown off along her lane (`uDir`, on the screen), its edge breaking into dust. */
const GONE = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uS; uniform vec2 uFit, uDir;
${NOISE}
void main(){
  // (away from its edge it is the picture as it is, or nothing: worked out no further there)
  float g = dot(vUV - 0.5, uDir)*0.80 + 0.5, e = uS*1.7 - 0.36; if(g < e - 0.34){ o = vec4(0.0); return; }
  float a = 1.0, dust = 0.0, n = 0.5; if(g < e + 0.64){ vec2 p = vec2(vUV.x*0.5, vUV.y); n = vn(p*vec2(7.0,9.0) - uDir*uS*3.0); g += (n - 0.5)*0.42 + (vn(p*25.0 - uDir*uS*7.0) - 0.5)*0.12; a = smoothstep(e - 0.05, e + 0.05, g); if(a < 0.01){ o = vec4(0.0); return; } dust = smoothstep(e + 0.34, e, g); }
  vec3 c = texture(uTex, 0.5 + (vUV - uDir*0.16*uS - 0.5)*uFit*(1.0 - 0.12*uS)).rgb;
  c = mix(c, mix(vec3(0.46,0.33,0.44), vec3(0.96,0.90,0.82), n), dust*0.85); o = vec4(c*a, a);
}`;
/** The wall: along x from one side of it to the other, standing on its foot (y 1), its crest rolling over. */
const WALL = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uT, uA, uSpan;
${NOISE}
void main(){
  float up = 1.0 - vUV.y, x = vUV.x*uSpan; float ends = smoothstep(0.0,0.38,vUV.x)*smoothstep(1.0,0.62,vUV.x);
  float top = (0.55 + 0.42*vn(vec2(x*0.7, uT*0.8)))*(0.35 + 0.65*ends) - 0.45*(1.0 - ends); if(ends < 0.01 || up > top + 0.40){ o = vec4(0.0); return; }
  float n = fbm(vec2(x*0.9 + up*0.6, up*1.9 + uT*1.9)); float roll = vn(vec2(x*2.3 - uT*0.5, up*4.4 + uT*3.4)); float d = top - up + (n - 0.5)*0.62 + (roll - 0.5)*0.24;
  float a = smoothstep(0.0, 0.20, d)*ends*smoothstep(0.0, 0.10, up)*uA; if(a < 0.01){ o = vec4(0.0); return; }
  // (bone white along the crest, heather and earth under it, the low sun coming through its foot)
  float crest = smoothstep(0.42, 0.04, d); vec3 c = mix(vec3(0.24,0.17,0.25), vec3(0.62,0.52,0.60), n*1.2); c = mix(c, vec3(0.95,0.93,0.92), crest*(0.35 + 0.65*roll)); c += vec3(0.42,0.22,0.08)*(1.0 - up)*(1.0 - up)*n*ends;
  o = vec4(min(c, 1.0)*a, a);
}`;
const goneLook = (): Look => kept('heathgone', () => makeLook(VERT, GONE, { uS: f(2), uFit: vec(2, [1, 1]), uDir: vec(2, [1, 0]) }, Texture.EMPTY));
const wallLook = (): Look => kept('heathwall', () => makeLook(VERT, WALL, { uT: f(), uA: f(1), uSpan: f(5) }));

/** Her in the dust: four cels of her charge, small (`tools/duchess-eidolon/pack.py`); fetched as her film is. */
const CELS = 4;
/** (served with the Eidolons' other sheets, `build.mjs`) */
const SHAPE = 'eidolons/fx/blow-duchess.webp';
let cels: Texture[] | null = null;
let coming: Promise<void> | null = null;
export const loadHeathArt = (): Promise<void> => (coming ??= loadImage(SHAPE).then((im) => {
  const { source } = Texture.from(im);
  const w = im.width / CELS;
  cels = Array.from({ length: CELS }, (_, i) => new Texture({ source, frame: new Rectangle(i * w, 0, w, im.height) }));
}).catch(() => void (coming = null)));

export class HeathBlow implements BlowElement {
  readonly glow = [0.62, 0.66, 0.95] as const;
  readonly edge = [0.86, 0.90, 1, 0.4] as const;
  readonly cold = 5;
  private gone: Mesh<Geometry, Shader> | null = null;
  private walls: Mesh<Geometry, Shader>[];
  private her: Sprite | null = null;
  private lane: HeathLane;
  private lights: ReturnType<typeof heathLights>;

  static warm(): (Mesh<Geometry, Shader> | Sprite)[] {
    const out: (Mesh<Geometry, Shader> | Sprite)[] = [mesh(quad(0, 0, 4, 4), goneLook()), mesh(quad(0, 0, 4, 4), wallLook())];
    const c = cels;
    if (c) {
      const sp = new Sprite(c[0]);
      sp.setSize(4, 4);
      out.push(sp);
    }
    return out;
  }

  constructor(private s: BlowStage) {
    this.lane = heathLane(s.foes.map((x) => x.at), s.lane, s.spec.beats, s.k);
    this.lights = heathLights(s.mended.length, s.spec.beats);
    const l = this.lane;
    if (s.last) {
      const g = goneLook();
      setTex(g, s.last);
      (g.u.uFit as Float32Array).set(s.fit);
      (g.u.uDir as Float32Array).set([l.way.x, l.way.y]);
      this.gone = mesh(quad(0, 0, 1, 1), g);
      this.gone.scale.set(s.W, s.H);
      s.cover.addChild(this.gone);
    }
    // (its dust as wide as it is high, however the lane lies)
    wallLook().u.uSpan = (Math.hypot(l.across.x, l.across.y) * l.half * 2) / (58 * s.k);
    this.walls = [0, 1].map(() => mesh(quad(0, 0, 1, 1), wallLook()));
    const c = cels;
    if (c) {
      this.her = new Sprite(c[0]);
      this.her.anchor.set(0.5, 0.885);
      this.her.tint = 0x51425e;
    }
    s.field.addChild(this.walls[1], ...(this.her ? [this.her] : []), this.walls[0]);
  }

  numberAt(i: number): number {
    return this.lane.taken[i] + 240;
  }
  /** Where on the ground the wall is, `c` tiles to the side of her lane's middle. */
  private at(t: number, c = 0, back = 0): P {
    const l = this.lane;
    const d = l.from + (l.to - l.from) * ((t - l.t0) / (l.t1 - l.t0)) - back;
    return { x: l.start.x + l.way.x * d + l.across.x * c, y: l.start.y + l.way.y * d + l.across.y * c };
  }

  frame(m: Moment): void {
    const { s, lane: l } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { U, O, k } = s;
    if (this.gone) {
      const q = seg(t, 0, b.OPEN);
      this.gone.visible = q < 1;
      goneLook().u.uS = q;
    }
    // (the sun, low, where she came from)
    const sun = m.night * (0.5 + 0.5 * easeOut(seg(t, 0, 400))) * (1 - seg(t, l.t0 + 200, l.t0 + 420));
    const low = this.at(l.t0, 0, 40 * k);
    U.put(2, low.x, low.y - 30 * k, 420 * k, 190 * k, 1, 1, 0.5 * sun);
    m.light(m.screen({ x: low.x, y: low.y - 20 * k }), 270 * k * m.zoom, 0.55 * sun);

    const run = seg(t, l.t0 - 120, l.t0 + 60) * (1 - easeIn(seg(t, l.t1 - 40, b.PASSED + 160))) * (m.over ? 0 : 1);
    const w = wallLook().u;
    w.uT = T;
    w.uA = 0.94 * run;
    this.walls.forEach((q, n) => {
      q.visible = run > 0.01;
      if (!q.visible) return;
      const c = this.at(t, 0, n * 62 * k), half = l.half * (n ? 0.92 : 1) * (n ? -1 : 1), high = (n ? 138 : 108) * k * (0.6 + 0.4 * run);
      q.setFromMatrix(new Matrix(l.across.x * half * 2, l.across.y * half * 2, 0, high, c.x - l.across.x * half, c.y - l.across.y * half - high + 10 * k));
    });
    if (this.her) {
      const a = seg(t, l.t0 - 40, l.t0 + 120) * (1 - easeInOut(seg(t, l.t0 + 0.62 * (l.t1 - l.t0), l.t1)));
      this.her.visible = a > 0.01 && !m.over;
      if (this.her.visible && cels) {
        const c = this.at(t, 0, 26 * k);
        const size = (190 * k) / cels[0].height;
        this.her.texture = cels[Math.floor(t / 85) % CELS];
        this.her.scale.set(size * (l.way.x < 0 ? -1 : 1), size);
        this.her.position.set(c.x, c.y);
        this.her.alpha = 0.9 * a;
      }
    }
    const front = this.at(t);
    m.light(m.screen({ x: front.x, y: front.y - 30 * k }), 220 * k * m.zoom, 0.9 * run);
    // (its light comes along the ground behind her, warm through the dust)
    const warm = this.at(t, 0, 90 * k);
    U.put(2, warm.x, warm.y - 34 * k, 330 * k, 170 * k, 2, 1, 0.8 * run);
    // (the dust she leaves lying along the lane, thinning; the sprigs and petals torn up at the wall's foot, falling behind it)
    const lie = (1 - easeInOut(seg(t, b.PASSED, b.LIGHT + 200))) * seg(t, l.t0, l.t0 + 200);
    for (let i = 0; i < (s.saver ? 4 : 5) && lie > 0; i++) {
      const at0 = l.t0 + ((i + 0.5) / 5) * (l.t1 - l.t0);
      const q = this.at(at0, (rnd(i + 4) - 0.5) * l.half);
      const old = seg(t, at0, at0 + 160);
      U.put(3, q.x, q.y - 12 * k, (190 + 50 * rnd(i)) * k, 84 * k, i, 0.8, 0.5 * old * lie);
    }
    for (let i = 0; i < (s.saver ? 10 : 20) && !m.over; i++) {
      const at0 = l.t0 + rnd(i + 40) * (l.t1 - l.t0) * 0.96, q = seg(t, at0, at0 + 620);
      if (q <= 0 || q >= 1) continue;
      const c = this.at(at0 + 240 * easeOut(q), (rnd(i + 12) * 2 - 1) * l.half * 0.8);
      const y = c.y - (30 + 95 * rnd(i + 21)) * k * Math.sin(Math.PI * Math.min(1, q * 1.08)), a = 1 - q * q * q;
      if (i % 3) O.put(12, c.x, y, (26 + 16 * rnd(i)) * k, (15 + 6 * rnd(i)) * k, i, rnd(i + 3), a, false, rnd(i + 8) * 6 + q * (i % 2 ? 7 : -7));
      else O.put(1, c.x, y, 6 * k, 6 * k, i, 0.12, a);
    }
    // (its foot, before those it reaches)
    for (let i = 0; i < (s.saver ? 3 : 5) && run > 0.01; i++) {
      const c = this.at(t, ((i + 0.5) / 5 * 2 - 1) * l.half * 0.8, -14 * k);
      O.put(3, c.x + 8 * k * Math.sin(T * 5 + i), c.y - 8 * k, (96 + 40 * rnd(i)) * k, (44 + 16 * rnd(i + 2)) * k, i + 0.3 * T, 1, 0.55 * run);
    }
    this.carried(m);
  }

  /** What she carries, going back: each a pale light with a tail, to the hero it mends (with nobody to mend, back along the lane, going out). */
  private carried(m: Moment): void {
    const { s, lane: l } = this;
    const { t } = m;
    const { U, O, k } = s;
    this.lights.forEach(({ off, on }, i) => {
      const h = s.mended[i];
      const a = this.at(off, (i % 2 ? 0.5 : -0.5) * (1 + (i >> 1) * 0.5));
      const from = { x: a.x, y: a.y - 105 * k };
      const to = h ? { x: h.at.x, y: h.at.y - 26 * k } : this.at(l.t0, (i - 1) * 0.8, 60 * k);
      const mid = { x: (from.x + to.x) / 2 - l.way.x * 30 * k, y: Math.min(from.y, to.y) - (60 + 26 * rnd(i + 2)) * k };
      const spot = (q: number): P => ({ x: (1 - q) ** 2 * from.x + 2 * q * (1 - q) * mid.x + q * q * to.x, y: (1 - q) ** 2 * from.y + 2 * q * (1 - q) * mid.y + q * q * to.y + 7 * k * Math.sin(q * 9 + i * 2) * (1 - q) });
      const q = seg(t, off, on);
      if (q > 0 && q < 1) {
        const fade = seg(q, 0, 0.08) * (h ? 1 : 1 - q);
        for (let j = 0; j < (s.saver ? 5 : 9); j++) {
          const c = spot(easeInOut(Math.max(0, q - j * 0.017)) * 0.5 + 0.5 * Math.max(0, q - j * 0.017));
          O.put(1, c.x, c.y, (11 - j) * k, (11 - j) * k, j, j ? 0.5 : 1, fade * (1 - j * 0.1));
          if (!j) {
            O.put(2, c.x, c.y, 62 * k, 62 * k, i, 0, 0.62 * fade);
            m.light(m.screen(c), 62 * k * m.zoom, 0.6 * fade);
          }
        }
      }
      if (!h) return;
      // (it settles: a glow about the feet and a few motes up; over the one she raised, a tall pale light it gets up in)
      const age = t - on, left = seg(age, 0, 90) * (1 - easeInOut(seg(age, 220, h.risen ? 1000 : 640)));
      if (left > 0) {
        U.put(2, h.at.x, h.at.y - 6 * k, (h.risen ? 170 : 120) * k, (h.risen ? 84 : 60) * k, i, 0, (h.risen ? 0.62 : 0.4) * left);
        O.put(2, h.at.x, h.at.y - 30 * k, 60 * k, 84 * k, i, 0, (h.risen ? 0.26 : 0.14) * left);
        if (h.risen) U.put(10, h.at.x, h.at.y + 4 * k, 70 * k, 230 * k, 0.3, 0.5, 0.5 * left, true);
        m.light(m.screen({ x: h.at.x, y: h.at.y - 24 * k }), 96 * k * m.zoom, 0.9 * left);
        for (let j = 0; j < 4; j++) O.put(1, h.at.x + (rnd(i * 7 + j) - 0.5) * 44 * k, h.at.y - (8 + age * 0.06 * (0.6 + rnd(j + i))) * k, 5 * k, 5 * k, j, 0.6, left);
      }
      if (h.risen) s.pose(h.id, age > 460 || m.over ? null : { x: 0, lift: 0, rot: -1.4 * (1 - easeInOut(seg(age, 40, 460))), fall: 0, hid: false });
    });
  }

  foe(i: number, m: Moment): FoePose {
    const { s, lane: l } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const age = t - l.taken[i];
    const thr = thrownAt(age, fo.felled);
    // (aside, and a little along; never out of the picture; as far on a board held close as on one held back)
    const a = l.aside[i];
    const room = Math.max(14, (a.x > 0 ? s.W - s.on[i].x : s.on[i].x) - 30 * s.k * s.zoom);
    const out = Math.min(s.spec.out, room / Math.max(0.2, Math.abs(a.x))) * a.k / s.zoom;
    const near = 0.22 * Math.sin(Math.PI * seg(age, 0, 620));
    const dim = 1 - easeInOut(seg(t, b.BACK, b.BACK + 300));
    m.light(m.screen({ x: fo.at.x, y: fo.at.y - 16 * s.k }), 70 * s.k * m.zoom, 0.5 * dim);
    const hot = 0.72 * seg(t, 0, 80) * (fo.felled ? 1 : 1 - seg(age, 420, 900));
    return {
      x: out * a.x * thr.x, lift: ((s.spec.up * a.k * thr.lift) / s.zoom) - out * a.y * thr.x, rot: thr.rot * (a.x < 0 ? -1 : 1), size: 1 + near, hot, ice: 0,
      rim: 0.45 + 0.4 * Math.sin(Math.PI * seg(age, -120, 420)), alpha: fo.felled ? 1 - easeInOut(seg(t, b.BACK - 60, b.BACK + 300)) : 1 - seg(age, 1000, 1150),
      fall: Math.max(0, age), hid: fo.felled || age < 1000,
    };
  }

  drop(): void {
    for (const h of this.s.mended) if (h.risen) this.s.pose(h.id, null);
    for (const x of [this.gone, ...this.walls]) {
      const g = x?.geometry;
      x?.destroy();
      g?.destroy(true);
    }
    setTex(goneLook());
  }
}
