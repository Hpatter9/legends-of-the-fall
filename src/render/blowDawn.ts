// EIDOLON-RESTAGE: the light of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is gold glass from edge to edge,
// going outwards: it draws in to a column over each of the struck, and what is left is a shaft of light coming down on them in the dark. They stand
// black in it, their shadows thrown long; and it burns them away, from their edges inwards. His window's colours go sliding over the tiles, away from where he
// was, and his light comes down on the heroes he mends. Pale gold, and never pure white.
import { Matrix, Mesh, Texture, type Geometry, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, healedAt, seg } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';

const MOST = 4;
/** Feet nearer than this (shares of the screen's width) share a column. */
const NEAR = 0.32;
/** The picture drawing in to its columns (`uX`: each from where to where across the screen, -9 none; those standing near are one column, or a dark seam stood
 *  between them as it narrowed), still going outwards as it does, each column's edge alight. */
const GLASS = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uS, uN; uniform vec2 uFit; uniform vec4 uXa, uXb;
${NOISE}
void main(){
  float near = 9.0; for(int i=0;i<4;i++) near = min(near, max(max(uXa[i] - vUV.x, vUV.x - uXb[i]), 0.0));
  float n = vn(vec2(vUV.x*26.0, vUV.y*2.2 + uS*1.5)) - 0.5; near = max(0.0, near + n*0.05*(0.3 + uS)*smoothstep(0.02, 0.09, near)); // (uneven at its edges, never down its middle)
  float wide = 0.07 + 1.0*pow(1.0 - min(1.0, uS/0.72), 1.6); float a = smoothstep(wide, wide - 0.05 - 0.14*uS*(1.0 - uS)*4.0*smoothstep(0.08, 0.40, wide), near);
  // (drawn long as it goes: the panes become the streaks of the shaft)
  vec2 q = vec2(0.5 + (vUV.x - 0.5)*(1.0 - 0.18*uS), 0.42 + (vUV.y - 0.42)*(1.0 - 0.75*uS)); vec3 c = texture(uTex, 0.5 + (q - 0.5)*uFit).rgb;
  float rim = smoothstep(wide - 0.11, wide, near)*step(near, wide); c = mix(c, vec3(1.0,0.80,0.42), 0.35*uS + 0.4*rim);
  a *= 1.0 - smoothstep(0.60, 1.0, uS); o = vec4(min(c, 1.0)*a, a*(1.0 - 0.35*uS));
}`;
/** The morning through his window, lying on the ground (`uS`: how far it has slid, in tiles; `uT` a clock; `uA` how strong): the quad is laid on the board's own plane, `REACH`
 *  tiles either way from the struck. */
const REACH = 6.5;
const PANES = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uS, uA;
${NOISE}
vec2 at(vec2 c){ return c + 0.5 + 0.62*(vec2(h1(c), h1(c + 31.7)) - 0.5); }
void main(){
  vec2 g = (vUV - 0.5)*${(2 * REACH).toFixed(1)}; float far = length(g)/${REACH.toFixed(1)}; vec2 p = (g - vec2(uS, 0.0))*vec2(0.52, 0.74); vec2 n = floor(p); vec2 id = n, mr = vec2(0.0); float a = 9.0;
  for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 c = n + vec2(x,y), r = at(c) - p; float d = dot(r,r); if(d < a){ a = d; id = c; mr = r; } }
  float b = 9.0; for(int y=-2;y<=2;y++) for(int x=-2;x<=2;x++){ vec2 r = at(n + vec2(x,y)) - p; if(dot(r - mr, r - mr) > 1e-4) b = min(b, dot(0.5*(mr + r), normalize(r - mr))); }
  float h = h1(id + 5.3); vec3 c = h < 0.30 ? vec3(1.0,0.62,0.20) : h < 0.52 ? vec3(1.0,0.34,0.36) : h < 0.70 ? vec3(0.96,0.36,0.66) : h < 0.84 ? vec3(0.16,0.66,0.66) : vec3(1.0,0.84,0.52);
  float in1 = smoothstep(0.015, 0.075, b)*(0.72 + 0.4*vn(p*3.0)); float k = in1*uA*smoothstep(1.0, 0.42, far); o = vec4(c*k, k*0.12);
}`;
const panesLook = (): Look => kept('dawnpanes', () => makeLook(VERT, PANES, { uS: f(), uA: f(1) }));
const glassLook = (): Look => kept('dawnglass', () => makeLook(VERT, GLASS, { uS: f(2), uN: f(), uFit: vec(2, [1, 1]), uXa: vec(4, [-9, -9, -9, -9]), uXb: vec(4, [-9, -9, -9, -9]) }, Texture.EMPTY));

export class DawnBlow implements BlowElement {
  readonly glow = [1, 0.66, 0.24] as const;
  readonly edge = [1, 0.84, 0.50, 0.2] as const;
  readonly cold = 2;
  private glass: Mesh<Geometry, Shader> | null = null;
  private panes: Mesh<Geometry, Shader>;

  static warm(): Mesh<Geometry, Shader>[] {
    return [mesh(quad(0, 0, 4, 4), glassLook()), mesh(quad(0, 0, 4, 4), panesLook())];
  }

  constructor(private s: BlowStage) {
    // (laid on the ground as the tiles are: its across is the way the light goes, from the far side of the board to ours)
    const { along: a, across: c } = s.lane, n = Math.max(1, s.foes.length);
    const mx = s.foes.reduce((q, fo) => q + fo.at.x, 0) / n, my = s.foes.reduce((q, fo) => q + fo.at.y, 0) / n;
    this.panes = mesh(quad(0, 0, 1, 1), panesLook());
    this.panes.setFromMatrix(new Matrix(-a.x * 2 * REACH, -a.y * 2 * REACH, c.x * 2 * REACH, c.y * 2 * REACH, mx + (a.x - c.x) * REACH, my + (a.y - c.y) * REACH));
    s.field.addChild(this.panes);
    if (!s.last) return;
    const l = glassLook();
    setTex(l, s.last);
    (l.u.uFit as Float32Array).set(s.fit);
    const cols: [number, number][] = [];
    for (const x of s.on.map((p) => p.x / s.W).sort((a, b) => a - b)) {
      const last = cols[cols.length - 1];
      if (last && (x - last[1] < NEAR || cols.length === MOST)) last[1] = x;
      else cols.push([x, x]);
    }
    for (let i = 0; i < MOST; i++) {
      (l.u.uXa as Float32Array)[i] = cols[i]?.[0] ?? -9;
      (l.u.uXb as Float32Array)[i] = cols[i]?.[1] ?? -9;
    }
    this.glass = mesh(quad(0, 0, 1, 1), l);
    this.glass.scale.set(s.W, s.H);
    s.cover.addChild(this.glass);
  }

  /** When a foe begins to burn: from the left to the right of the screen, all but together. */
  private burnt(i: number): number {
    return this.s.spec.beats.SPENT + 130 * Math.max(0, Math.min(1, this.s.on[i].x / this.s.W));
  }
  numberAt(i: number): number {
    return this.burnt(i) + 300;
  }

  /** How strong the light is: risen by the time the glass has gone, a swell as it takes them, and drawn back up as the day returns. */
  private sun(t: number): number {
    const b = this.s.spec.beats;
    return (0.70 + 0.30 * easeOut(seg(t, b.SPENT - 160, b.SPENT + 60))) * (1 - 0.55 * seg(t, b.PASSED - 120, b.PASSED + 200)) * (1 - easeInOut(seg(t, b.BACK - 40, b.LIGHT + 240)));
  }

  frame(m: Moment): void {
    const { s } = this;
    const b = s.spec.beats;
    const { t, T } = m;
    const { O, W, H } = s;
    if (this.glass) {
      const q = seg(t, 0, b.OPEN);
      this.glass.visible = q < 1;
      glassLook().u.uS = q;
    }
    const sun = this.sun(t);
    m.light({ x: W * 0.5, y: s.row + 20 }, W * 0.95, 0.40 * sun);
    // (his window, sliding over the tiles as he goes by above; the last of it still there as the fight takes up)
    const lie = easeOut(seg(t, b.OPEN * 0.35, b.OPEN + 120)) * (1 - easeInOut(seg(t, b.BACK + 60, b.END + 160)));
    this.panes.visible = lie > 0.01;
    panesLook().u.uS = 5.2 * easeInOut(seg(t, 0, b.END + 300)) + t * 0.0004;
    panesLook().u.uA = 0.50 * lie;
    // (and his light down on each hero he has mended, one after another as the camera comes back to them)
    s.mended.forEach((h, i) => {
      const age = t - healedAt(i, s.mended.length, b), k = s.k;
      const left = seg(age, 0, 130) * (1 - easeInOut(seg(age, 330, 760)));
      if (left <= 0) return;
      const { x, y } = h.at;
      s.U.put(2, x, y - 5 * k, 124 * k, 60 * k, i, 0.8, 0.55 * left);
      s.O.put(10, x, y + 4 * k, 62 * k, 300 * k, rnd(i + 5), 0.8, 0.42 * left, true);
      m.light(m.screen({ x, y: y - 24 * k }), 96 * k * m.zoom, 0.9 * left);
      for (let j = 0; j < (s.saver ? 3 : 6); j++) s.O.put(1, x + (rnd(i * 7 + j) - 0.5) * 46 * k, y - (4 + age * 0.075 * (0.5 + rnd(j + i))) * k, 5 * k, 5 * k, j, 0.8, left);
    });
    // (dust hanging in the light, turning slowly downwards; and up, as they burn)
    const up = seg(t, b.SPENT, b.PASSED);
    for (let i = 0; i < (s.saver ? 12 : 30) && m.night > 0; i++) {
      const y = (((rnd(i + 70) + (t / 1000) * (0.03 - 0.16 * easeOut(up)) * (0.5 + rnd(i))) % 1) + 1) % 1;
      const q = m.page((rnd(i + 9) + 0.012 * Math.sin(T * 0.7 + i)) * W, H * (0.08 + 0.62 * y));
      const z = (2.2 + 3 * rnd(i + 31)) / m.zoom;
      O.put(1, q.x, q.y, z, z, i, 0.7, m.night * sun * (0.35 + 0.5 * rnd(i + 3)) * (0.7 + 0.3 * Math.sin(T * 1.7 + i)));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const { U, O } = s;
    const k = s.k;
    const { x, y } = fo.at;
    const sun = this.sun(t) * Math.min(1, seg(t, 60, 360) + (s.last ? 0 : 0.5));
    const at = this.burnt(i);
    const age = t - at;
    const tall = Math.max(54 * k, s.tall[i]);
    // (the shaft, from over the top of the picture to its feet; its pool on the ground; the shadow it throws towards us, longer as the light comes down)
    const foot = y + 7 * k;
    const high = foot - m.page(0, -40).y;
    const wide = Math.max(60 * k, tall * 0.82);
    U.put(2, x, y - 2 * k, wide * 3.1, wide * 1.35, i, 0.7, 0.62 * sun);
    if (!m.over) {
      const long = tall * (1.1 + 1.3 * easeOut(seg(t, 160, b.SPENT)));
      const lean = 1.13 + 0.10 * ((s.on[i].x / s.W) * 2 - 1) * -1;
      if (long > 2) U.put(11, x + (Math.cos(lean) * long) / 2, y + 2 * k + (Math.sin(lean) * long * 0.62) / 2, long, tall * 0.42, i, 1, 0.82 * sun * (fo.felled ? 1 - seg(age, 120, 560) : 1), false, Math.atan2(Math.sin(lean) * 0.62, Math.cos(lean)));
      U.put(10, x, foot, wide * 1.25, high, rnd(i + 5), 0.75, 0.62 * sun, true);
      O.put(10, x + wide * 0.10, foot + 3 * k, wide * 0.62, high, rnd(i + 25), 0.9, 0.20 * sun, true);
    }
    m.light(m.screen({ x, y: y - 10 * k }), wide * 1.5 * m.zoom, 0.80 * sun);
    // (what they were goes up the shaft)
    if (fo.felled && age > -40 && age < 900 && !m.over) for (let j = 0; j < (s.saver ? 7 : 16); j++) {
      const q = seg(age, j * 22, j * 22 + 560);
      if (q <= 0 || q >= 1) continue;
      const r = rnd(i * 17 + j);
      O.put(1, x + (r - 0.5) * tall * 0.75 + 7 * k * Math.sin(q * 5 + j), y - tall * (0.1 + 0.8 * rnd(i * 5 + j)) - 80 * k * easeIn(q) - 14 * k * q, (3 + 3.4 * rnd(j)) * k * (1 - 0.6 * q), (4 + 5 * rnd(j + 3)) * k * (1 - 0.6 * q), j, 1 - 0.4 * q, 1 - q * q);
    }
    const black = seg(t, 0, 90);
    return {
      x: 0, lift: (s.spec.up * easeInOut(seg(t, 200, b.SPENT)) * (fo.felled ? 1 : 1 - easeInOut(seg(age, 200, 620)))) / s.zoom, rot: 0, size: 1.03,
      hot: fo.felled ? black : black * (1 - easeInOut(seg(age, 220, 640))), ice: 0, rim: 0.35 + 0.65 * Math.min(1, sun),
      alpha: fo.felled ? 1 - seg(age, 640, 700) : 1 - seg(age, 700, 820), gone: fo.felled ? seg(age, 0, 680) : 0,
      fall: 0, hid: fo.felled || age < 700,
    };
  }

  drop(): void {
    const q = this.panes.geometry;
    this.panes.destroy();
    q.destroy(true);
    const g = this.glass?.geometry;
    this.glass?.destroy();
    g?.destroy(true);
    setTex(glassLook());
  }
}
