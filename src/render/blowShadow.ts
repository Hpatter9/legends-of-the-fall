// EIDOLON-RESTAGE: the shadow of a blow (`blowView.ts` the scene, `blowKit.ts` what it is drawn with). The film's last picture is his two wings shut like
// doors: they part on the board, dark, close on the foes struck. Each foe's own shadow stretches over the ground to the middle of them; where they
// meet they get up as his head and his wings over the foes. A held breath. He closes on them. Then he comes apart into the shadows he was made of, and each
// goes back to its owner; the shadow of one who fell finds nobody, and sinks into the ground.
import { Assets, Container, Matrix, Mesh, Rectangle, Sprite, Texture, type Geometry, type Shader } from 'pixi.js';
import { easeIn, easeInOut, easeOut, meeting, outliers, riseFrame, seg, SHADOW, type P } from '../eidolonBlowRules';
import { f, kept, makeLook, mesh, NOISE, quad, setTex, vec, VERT, type Look } from './blowKit';
import { rnd, type BlowElement, type BlowStage, type FoePose, type Moment } from './blowView';
import { keepReady } from './texReady';

/** The wings, parting down the middle: each half drawn aside and narrowed as it swings, a violet light along its edge, ragged as leather is. */
const DOORS = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform float uS; uniform vec2 uFit;
${NOISE}
void main(){
  float side = vUV.x < 0.5 ? -1.0 : 1.0; float q = abs(vUV.x - 0.5)*2.0; float scal = 0.05*abs(sin(vUV.y*13.0 + side))*uS + 0.02*(vn(vec2(vUV.y*40.0, side)) - 0.5);
  float g = uS*1.16 - (0.16 - 0.30*(vUV.y - 0.45)*(vUV.y - 0.45))*uS + scal; float a = smoothstep(g - 0.004, g + 0.012, q);
  float s = clamp((q - g)/max(0.05, 1.0 - 0.52*uS), 0.0, 1.0); vec2 p = vec2(0.5 + side*0.5*s, 0.5 + (vUV.y - 0.5)*(1.0 - 0.10*uS*(1.0 - q)));
  vec3 c = texture(uTex, 0.5 + (p - 0.5)*uFit).rgb*(1.0 - 0.72*uS); c += vec3(0.50,0.20,0.95)*exp(-max(0.0, q - g)*26.0)*0.55*(1.0 - uS); o = vec4(min(c, 1.0)*a, a);
}`;
const doorsLook = (): Look => kept('shadowdoors', () => makeLook(VERT, DOORS, { uS: f(2), uFit: vec(2, [1, 1]) }, Texture.EMPTY));
/** A fighter's own frame as a shadow on the ground: flat, a little soft, thinner towards its far end (`uFar`). */
export const SHADE = `
precision mediump float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform vec4 uBox; uniform float uA, uFar;
float al(vec2 d){ vec2 p = vUV + d*uPx; if(p.x < uBox.x || p.y < uBox.y || p.x > uBox.z || p.y > uBox.w) return 0.0; return texture(uTex, p).a; }
void main(){ float a = 0.4*al(vec2(0.0)) + 0.15*(al(vec2(1.0,0.0)) + al(vec2(-1.0,0.0)) + al(vec2(0.0,1.0)) + al(vec2(0.0,-1.0))); float up = (uBox.w - vUV.y)/max(1e-5, uBox.w - uBox.y); a *= uA*(1.0 - uFar*up); o = vec4(vec3(0.020,0.004,0.045)*a, a); }`;

/** An arm of shadow reaching along x from under his wing, and the claw at the end of it: `uK` how far it has come (1: there), `uGrip` its talons shut, `uA` how much of it. Black,
 *  with a thin violet edge. */
const CLAW = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uK, uGrip, uA, uT, uLong;
${NOISE}
float seg2(vec2 p, vec2 a, vec2 b, float r0, float r1){ vec2 d = b - a; float h = clamp(dot(p - a, d)/dot(d, d), 0.0, 1.0); return length(p - a - d*h) - mix(r0, r1, h); }
void main(){
  // (x in units of the quad's height, so the hand keeps its shape however long the arm)
  vec2 p = vec2(vUV.x*uLong, vUV.y - 0.5); float at = uK*(uLong - 0.62); float x = p.x/max(0.2, at); float bend = 0.13*sin(clamp(x, 0.0, 1.0)*3.14159) + 0.035*(vn(vec2(p.x*2.6 - uT*3.0, 2.0)) - 0.5);
  float arm = p.x < at ? abs(p.y + bend) - mix(0.100, 0.034, clamp(x, 0.0, 1.0)) - 0.022*(vn(vec2(p.x*7.0, uT*2.0)) - 0.5) : 9.0; float d = arm;
  vec2 w = vec2(at, 0.0); d = min(d, seg2(p, w - vec2(0.05, 0.0), w + vec2(0.07, 0.0), 0.055, 0.075));
  for(int i = 0; i < 4; i++){ float f = float(i) - 1.5; float a = f*mix(0.74, 0.46, uGrip); vec2 k = w + vec2(0.06 + 0.22*cos(a), 0.24*sin(a)*1.25); vec2 e = k + mix(vec2(0.23, f*0.010), vec2(0.12, -f*0.130), uGrip); d = min(d, seg2(p, w + vec2(0.05, f*0.035), k, 0.036, 0.024)); d = min(d, seg2(p, k, e, 0.024, 0.002)); }
  float a = smoothstep(0.010, -0.010, d)*uA*smoothstep(0.0, 0.18, p.x); float edge = smoothstep(-0.034, -0.004, d); vec3 c = mix(vec3(0.018, 0.004, 0.040), vec3(0.72, 0.42, 1.0), edge*0.85); float glow = 0.40*exp(-max(d, 0.0)*20.0)*uA*(1.0 - a)*smoothstep(0.0, 0.3, p.x);
  o = vec4(c*a + vec3(0.32, 0.10, 0.72)*glow, a);
}`;
const clawUniforms = () => ({ uK: f(), uGrip: f(), uA: f(), uT: f(), uLong: f(3) });

/** His head and wings, sixteen frames, drawn once from the film's own beast (`tools/shadow-play/dragon/strike.py`). Asked for as the fight is armed. */
let RISE: Texture[] | null = null;
let asked = false;
function askRise(): void {
  if (asked) return;
  asked = true;
  Assets.load<Texture>('eidolons/fx/vaelkhar-rise.webp')
    .then((base) => {
      keepReady('eidolon-blow-vaelkhar', base.source);
      const { COLS, FW, FH, N } = SHADOW.SHEET;
      RISE = Array.from({ length: N }, (_, i) => new Texture({ source: base.source, frame: new Rectangle((i % COLS) * FW, Math.floor(i / COLS) * FH, FW, FH) }));
    })
    .catch(() => (asked = false));
}

export class ShadowBlow implements BlowElement {
  readonly glow = [0.42, 0.16, 0.95] as const;
  readonly edge = [0.66, 0.38, 1, 0.22] as const;
  readonly cold = 5;
  private doors: Mesh<Geometry, Shader> | null = null;
  private shades: ({ mesh: Mesh<Geometry, Shader>; look: Look; up: number; wide: number } | null)[];
  private box = new Container();
  private him: Sprite | null = null;
  /** The claws that go out to those his wings do not cover. */
  private claws: { of: number; mesh: Mesh<Geometry, Shader>; look: Look }[] = [];
  /** The middle of them, and how wide he stands (page px). */
  private mid: P;
  private wide: number;

  static warm(): Mesh<Geometry, Shader>[] {
    askRise();
    return [mesh(quad(0, 0, 4, 4), doorsLook()), mesh(quad(0, 0, 4, 4), kept('shadowshade', () => makeLook(VERT, SHADE, { uPx: vec(2), uBox: vec(4, [0, 0, 1, 1]), uA: f(0.02), uFar: f() }, Texture.WHITE))), mesh(quad(0, 0, 4, 4), kept('shadowclaw', () => makeLook(VERT, CLAW, clawUniforms())))];
  }

  constructor(private s: BlowStage) {
    askRise();
    if (s.last) {
      const l = doorsLook();
      setTex(l, s.last);
      (l.u.uFit as Float32Array).set(s.fit);
      this.doors = mesh(quad(0, 0, 1, 1), l);
      this.doors.scale.set(s.W, s.H);
      s.cover.addChild(this.doors);
    }
    const m = meeting(s.foes.map((x) => x.at), s.on, s.k, s.W, s.zoom);
    this.mid = m.at;
    this.wide = m.wide;
    this.shades = s.foes.map((_, i) => s.shade(i));
    for (const x of this.shades) if (x) this.box.addChild(x.mesh);
    s.field.addChild(this.box);
    for (const of of outliers(s.foes.map((x) => x.at), s.on, this.mid, this.wide, s.W)) {
      const look = makeLook(VERT, CLAW, clawUniforms());
      const m1 = mesh(quad(0, -0.5, 1, 0.5), look);
      m1.visible = false;
      this.claws.push({ of, mesh: m1, look });
      s.front.addChild(m1);
    }
    if (RISE) {
      this.him = new Sprite(RISE[0]);
      this.him.anchor.set(0.5, 0.95);
      this.him.visible = false;
      s.front.addChild(this.him);
    }
  }

  numberAt(): number {
    return this.s.spec.beats.SPENT + 40;
  }

  frame(m: Moment): void {
    const { s, mid } = this;
    const b = s.spec.beats;
    const { t } = m;
    const { O, U, k } = s;
    if (this.doors) {
      const q = seg(t, 0, b.OPEN);
      this.doors.visible = q < 1;
      doorsLook().u.uS = easeInOut(q);
    }
    // (what light there is: a cold violet about them, and his own as he stands over them)
    const stand = easeOut(seg(t, SHADOW.RISE, b.HOLD)) * (1 - easeInOut(seg(t, SHADOW.APART, SHADOW.HOME)));
    const calm = (1 - easeInOut(seg(t, b.BACK, b.LIGHT + 200))) * (0.6 + 0.4 * easeOut(seg(t, 0, b.OPEN)));
    m.light({ x: s.W * 0.5, y: s.row + 24 }, s.W * 0.92, 0.42 * calm);
    m.light(m.screen({ x: mid.x, y: mid.y - this.wide * 0.3 }), this.wide * 0.62 * m.zoom, 0.34 * stand);
    if (!m.over) U.put(2, mid.x, mid.y - this.wide * 0.34, this.wide * 1.25, this.wide * 1.05, 3, 0.6, 0.55 * stand);
    if (!m.over) U.put(2, mid.x, mid.y, this.wide * 0.9, this.wide * 0.34, 5, 0.5, 0.34 * easeOut(seg(t, SHADOW.STRETCH, SHADOW.RISE)) * (1 - seg(t, SHADOW.APART, SHADOW.HOME)));

    // (each one's shadow: out from its feet to the middle, held there while he stands, and home again)
    s.foes.forEach((fo, i) => {
      const x = this.shades[i];
      if (!x) return;
      const late = SHADOW.STRETCH + 70 * rnd(i * 3 + 1);
      const out = easeInOut(seg(t, late, SHADOW.RISE + 30)), home = easeInOut(seg(t, SHADOW.APART + 30 + 60 * rnd(i), SHADOW.HOME));
      const dx = mid.x - fo.at.x, dy = mid.y - fo.at.y, far = Math.hypot(dx, dy);
      // (one standing in the middle, or alone: its shadow comes towards us, and he gets up from that)
      const near = far < 26 * k;
      const ux = near ? 0.35 : dx / far, uy = near ? 0.94 : dy / far;
      const full = (near ? 44 * k : far) + 14 * k;
      const lost = fo.felled ? home : 0;
      const len = Math.max(10 * k, (12 * k + (full - 12 * k) * out) * (1 - (fo.felled ? 0.25 : 0.86) * home));
      const ripple = 1 + 0.05 * Math.sin(m.T * 17 + i * 2) * out;
      // (along the ground, its feet at its owner's: the ground is seen from above, so what lies across it is half as deep)
      const l = (len / x.up) * ripple, w = (s.tall[i] / x.up) * (0.92 + 0.3 * out);
      const px = -uy, py = ux * 0.5, pl = Math.max(0.55, Math.hypot(px, py));
      x.mesh.setFromMatrix(new Matrix((px / pl) * w, (py / pl) * w, -ux * l, -uy * l, fo.at.x, fo.at.y + 3 * k + 8 * k * lost));
      x.look.u.uA = m.over ? 0 : 0.94 * seg(t, late - 60, late + 60) * (1 - lost) * (1 - 0.9 * seg(t, b.LIGHT, b.END));
      x.look.u.uFar = 0.45 * (1 - out);
      x.mesh.visible = (x.look.u.uA as number) > 0.01;
    });

    // (he gets up; he hangs there; he closes)
    if (this.him && RISE) {
      const n = riseFrame(b, t);
      const gone = seg(t, SHADOW.APART, SHADOW.APART + 210);
      this.him.visible = n >= 0 && gone < 1 && !m.over;
      if (n >= 0) {
        this.him.texture = RISE[n];
        const push = easeIn(seg(t, b.HOLD + b.HOLD_MS, b.SPENT));
        const scale = (this.wide / SHADOW.SHEET.FW) * (1 + 0.16 * push);
        this.him.scale.set(scale * (1 + 0.05 * gone), scale * (1 - 0.3 * easeIn(gone)));
        this.him.position.set(mid.x, mid.y + 16 * k + 10 * k * push);
        this.him.alpha = 1 - easeInOut(gone);
      }
    }
    // (and to those who stand out past them, a claw each: out from under his wing as it falls, shut on them as the hit lands, and drawn back into him)
    const from = b.HOLD + b.HOLD_MS - 150;
    this.claws.forEach((c, n) => {
      const fo = s.foes[c.of];
      const side = Math.sign(fo.at.x - mid.x) || 1;
      const x0 = mid.x + side * this.wide * 0.10, y0 = mid.y - 16 * k;
      const x1 = fo.at.x, y1 = fo.at.y - s.tall[c.of] * 0.34;
      const high = Math.max(74 * k, s.tall[c.of] * 1.3);
      const span = Math.hypot(x1 - x0, y1 - y0) + high * 0.36;
      const out = easeOut(seg(t, from + 18 * n, b.SPENT - 25)), back = easeIn(seg(t, SHADOW.APART - 30, SHADOW.APART + 190));
      const u = c.look.u;
      u.uLong = span / high;
      u.uK = out * (1 - 0.9 * back);
      u.uGrip = easeInOut(seg(t, b.SPENT - 60, b.SPENT + 20));
      u.uA = seg(t, from, from + 50) * (1 - seg(back, 0.6, 1));
      u.uT = m.T;
      c.mesh.visible = !m.over && (u.uA as number) > 0.01;
      c.mesh.position.set(x0, y0);
      c.mesh.rotation = Math.atan2(y1 - y0, x1 - x0);
      c.mesh.scale.set(span, high * (side < 0 ? -1 : 1));
    });
    // (dark smoke where he came out of the ground, and where he comes apart; sparks of his light)
    const boil = seg(t, SHADOW.RISE - 120, SHADOW.RISE + 40) * (1 - seg(t, SHADOW.APART, SHADOW.HOME));
    const parts = s.saver ? 12 : 26;
    for (let i = 0; i < parts && !m.over; i++) {
      const u = (rnd(i) + m.T * (0.9 + 0.5 * rnd(i + 4))) % 1;
      O.put(3, mid.x + (rnd(i * 5) - 0.5) * this.wide * (i % 2 ? 0.4 : 0.86), mid.y + 18 * k - 24 * k * u, 46 * k * (0.6 + 0.7 * u), 30 * k * (0.6 + 0.7 * u), i, 0.35, 0.92 * boil * Math.sin(u * Math.PI));
    }
    const break1 = seg(t, SHADOW.APART - 20, SHADOW.HOME + 60);
    if (break1 > 0 && break1 < 1) for (let i = 0; i < (s.saver ? 14 : 30); i++) {
      const fo = s.foes[i % Math.max(1, s.foes.length)];
      const q = easeInOut(seg(break1, 0.25 * rnd(i + 2), 0.75 + 0.25 * rnd(i + 2)));
      const x0 = mid.x + (rnd(i * 3) - 0.5) * this.wide * 0.8, y0 = mid.y - this.wide * (0.08 + 0.42 * rnd(i * 7));
      const x = x0 + (fo.at.x - x0) * q, y = y0 + (fo.at.y - y0) * q * q, z = (44 - 26 * q) * k;
      O.put(3, x, y, z, z * 0.8, i, 0.5, 0.9 * Math.sin(Math.PI * Math.min(1, q * 0.92 + 0.08)));
      if (i % 3 === 0) O.put(1, x, y - 6 * k, 5 * k, 5 * k, i, 0.8, 0.9 * (1 - q));
    }
  }

  foe(i: number, m: Moment): FoePose {
    const { s } = this;
    const b = s.spec.beats;
    const fo = s.foes[i];
    const { t } = m;
    const age = t - b.SPENT;
    const { x, y } = fo.at;
    // (they shrink from it; black under him for a beat; then themselves, or gone)
    const dread = easeOut(seg(t, SHADOW.RISE, b.HOLD)) * (1 - seg(age, 0, 60));
    const black = Math.max(0.72 * seg(t, 0, 120) * (1 - 0.35 * seg(t, b.OPEN, SHADOW.RISE)), seg(t, b.HOLD + b.HOLD_MS, b.SPENT));
    const jolt = age > 0 && age < 300 ? Math.sin(age * 0.09) * 3 * s.k * (1 - age / 300) : 0;
    m.light(m.screen({ x, y: y - 12 * s.k }), 46 * s.k * m.zoom, 0.5 * (1 - seg(t, b.BACK, b.LIGHT)));
    return {
      x: jolt, lift: fo.felled ? -5 * s.k * easeIn(seg(age, 80, 460)) : 0, rot: 0, size: 1 - 0.05 * dread - (fo.felled ? 0.12 * seg(age, 80, 460) : 0),
      hot: fo.felled ? black : black * (1 - easeInOut(seg(age, 130, 520))), ice: 0, rim: 0.55 + 0.45 * dread,
      alpha: fo.felled ? 1 - seg(age, 430, 480) : 1 - seg(age, 560, 660), gone: fo.felled ? seg(age, 60, 460) : 0,
      fall: 0, hid: fo.felled || age < 560,
    };
  }

  drop(): void {
    const g = this.doors?.geometry;
    this.doors?.destroy();
    g?.destroy(true);
    setTex(doorsLook());
    // (the shape and the picture are the body's and the sheet's: only what was made here goes)
    for (const x of this.shades) {
      x?.mesh.destroy();
      x?.look.shader.destroy();
    }
    for (const c of this.claws) {
      const shape = c.mesh.geometry;
      c.mesh.destroy();
      shape.destroy(true);
      c.look.shader.destroy();
    }
    this.him?.destroy();
    this.box.destroy();
  }
}
