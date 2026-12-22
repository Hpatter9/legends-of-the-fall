// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the blow a call's film comes back to, drawn by the board's own renderer in one layer over the
// board, the HUD away: the film's own last picture, torn open; the dark, with a warm light wherever something burns; the river of fire still
// pouring over the foes; the struck, drawn again over it, black against it and thrown; one batch of small burning things (flames on the
// ground, embers, light, smoke); and the numbers. No page element, nothing fetched. The camera is the whole stage's, the fight's own standing
// still under it. The times and places are `eidolonBlowRules.ts`'s. Looks only: it reads the battle and never changes it.

import { Buffer, BufferUsage, Container, Geometry, Mesh, MeshGeometry, Rectangle, Shader, Sprite, Texture } from 'pixi.js';
import { BLOWS, camAt, camFrame, camOn, darkAt, easeInOut, easeOut, flown, heldAt, layNumbers, passedAt, seg, takenAt, thrownAt, type BlowSpec, type Cam, type P } from '../eidolonBlowRules';

const ES3 = '#version 300 es\n';
const VERT = `
in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main(){ vUV = aUV; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;
const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return 0.54*vn(p) + 0.29*vn(p*2.03+17.1) + 0.17*vn(p*4.1+5.7); }
vec3 fire(float h){ // black, deep red, orange, amber, near white
  vec3 c = mix(vec3(0.10,0.01,0.0), vec3(0.72,0.09,0.01), smoothstep(0.02,0.28,h));
  c = mix(c, vec3(1.0,0.36,0.04), smoothstep(0.24,0.52,h));
  c = mix(c, vec3(1.0,0.72,0.22), smoothstep(0.48,0.76,h));
  return mix(c, vec3(1.0,0.96,0.78), smoothstep(0.76,1.0,h)); }`;

/** The dark over the whole screen, its lights cut out of it and warmed (`uL`: x, y, radius, strength, in screen px). */
const DARK_N = 12;
const DARK_V = `
in vec2 aPosition; in vec2 aUV; out vec4 vC;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
uniform vec2 uScreen; uniform float uDark; uniform vec4 uL[${DARK_N}]; uniform vec3 uGlow; uniform float uFoot;
void main(){
  // (worked out at the corners of a fine grid, not at every pixel: its lights are soft, and it covers the whole screen every frame)
  vec2 p = aUV * uScreen; float lit = 0.0, warm = 0.0;
  for(int i=0;i<${DARK_N};i++){ vec4 l = uL[i]; if(l.w <= 0.0) break; vec2 d = (p - l.xy) / l.z; d.y *= 1.35; float k = max(0.0, 1.0 - dot(d,d)); lit += k*l.w; warm += k*k*l.w; }
  // (coals under it all: a breath of ember light from the ground up)
  float a = uDark * (0.955 - 0.05*aUV.y) * (1.0 - min(0.93, lit));
  vC = vec4(vec3(0.020,0.008,0.010) * a + uGlow * (min(1.0, warm) * 0.15 * uDark + uFoot * uDark * 0.05 * aUV.y * aUV.y), a);
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`;
const DARK = `
precision mediump float; in vec4 vC; out vec4 o; void main(){ o = vC; }`;

/** The river of fire: along x from where it enters (0) to its end (1), across y. `uMouth` 1: from a pair of jaws, thin there and widening. */
const JET = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uT, uHead, uTail, uAspect, uSeed, uMouth;
${NOISE}
void main(){
  float x = vUV.x, y = (vUV.y - 0.5)*2.0;
  float body = mix(0.80 + 0.12*x, 0.08 + 0.92*pow(x, 0.80), uMouth);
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
  d -= 1.1*smoothstep(0.62, 1.0, x + (n-0.5)*0.35)*uMouth;
  d -= 1.4*smoothstep(0.66, 1.0, abs(vUV.y - 0.5)*2.0);
  float h = clamp(d*0.80 + (1.0-x)*0.30*smoothstep(0.55,0.0,edge), 0.0, 1.0);
  // (tongues, not haze: the heat stepped a little, as paint is laid)
  h = mix(h, floor(h*7.0+0.5)/7.0, 0.55);
  float a = smoothstep(0.10, 0.26, d);
  vec3 c = fire(h);
  o = vec4(c*a, a*(0.62 + 0.3*(1.0-h)));
}`;

/** The batch: `aP` kind, seed, heat, strength. 0 a flame standing on its foot; 1 an ember; 2 a soft light; 3 smoke; 4 the blow's ring; 5 a stretch of a wall of
 *  fire on its foot. */
const BITS_V = `
in vec2 aPosition; in vec2 aUV; in vec4 aP; out vec2 vUV; out vec4 vP;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main(){ vUV = aUV; vP = aP; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;
const BITS = `
precision highp float; in vec2 vUV; in vec4 vP; out vec4 o; uniform float uT;
${NOISE}
void main(){
  float k = vP.x, a = 0.0; vec3 c = vec3(0.0); vec2 q = vUV*2.0-1.0; float add = 0.0;
  if(k < 0.5){
    float up = 1.0 - vUV.y; float n = fbm(vec2(q.x*1.7 + vP.y*7.0, vUV.y*2.6 + uT*2.7 + vP.y*31.0)); float n2 = vn(vec2(q.x*5.0+vP.y*3.0, vUV.y*6.0 + uT*5.0));
    float x = q.x + (n-0.5)*1.25*up; float wide = 0.62*(1.0-up*0.86)*smoothstep(0.0,0.14,up+0.06);
    float d = 1.0 - abs(x)/max(0.02,wide) - up*0.35 + (n-0.45)*1.1 + (n2-0.5)*0.35; d *= smoothstep(1.0,0.72,up);
    a = smoothstep(0.06,0.24,d)*vP.w; float h = clamp(d*0.75 + 0.30*(1.0-up) , 0.0, 1.0)*vP.z; h = mix(h, floor(h*6.0+0.5)/6.0, 0.5); c = fire(h); add = 0.35;
  } else if(k < 1.5){ float r = length(q); a = smoothstep(1.0,0.15,r)*vP.w; c = fire(clamp(vP.z*(1.25-r*0.7),0.0,1.0)); add = 0.7; }
  else if(k < 2.5){ float r = max(0.0, 1.0-length(q)); a = r*r*vP.w; c = mix(vec3(1.0,0.30,0.05), vec3(1.0,0.74,0.36), vP.z*r); add = 1.0; }
  else if(k < 3.5){ float n = fbm(q*1.6 + vec2(vP.y*9.0, uT*0.5)); float r = 1.0-length(q)+(n-0.5)*0.9; a = smoothstep(0.1,0.7,r)*vP.w; c = mix(vec3(0.05,0.03,0.03), vec3(0.42,0.13,0.05), vP.z*n); add = 0.0; }
  else if(k > 4.5){
    float up = 1.0 - vUV.y, x = vUV.x*3.2 + vP.y*37.0; float tall = 0.16 + 0.95*vn(vec2(x*0.9, uT*0.9 + vP.y*5.0))*(0.55+0.65*vn(vec2(x*2.7 + 3.0, uT*1.7)));
    float lean = (vn(vec2(x*0.7, uT*0.8 - up*1.4)) - 0.5)*1.1*up; float n = fbm(vec2((x+lean)*2.1, vUV.y*3.0 + uT*3.1)); float n2 = vn(vec2((x+lean)*6.0, vUV.y*7.0 + uT*5.4));
    float d = (tall - up)*1.25 + (n-0.5)*1.05 + (n2-0.5)*0.40; d = min(d, 0.55 + up*3.0) * smoothstep(0.02, 0.20 + 0.16*n2, up); d *= smoothstep(0.0,0.30,vUV.x)*smoothstep(1.0,0.70,vUV.x);
    a = smoothstep(0.10,0.27,d)*vP.w; float h = clamp(d*0.95 + 0.10 - up*0.22, 0.0, 1.0)*vP.z; h = mix(h, floor(h*7.0+0.5)/7.0, 0.5); c = fire(h); add = 0.35; }
  else { float r = length(q); float n = vn(vec2(atan(q.y,q.x)*5.0, uT*3.0+vP.y)); float b = smoothstep(0.16,0.0,abs(r-0.82+(n-0.5)*0.10)); a = b*vP.w; c = fire(vP.z*(0.55+0.45*b)); add = 0.6; }
  o = vec4(c*a, a*(1.0-add));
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


/** Uniforms are plain numbers and arrays, written each frame. */
type U = Record<string, { value: number | Float32Array; type: string; size?: number }>;
const f = (value = 0) => ({ value, type: 'f32' });
const vec = (n: number, v: number[] = [], size?: number) => ({ value: v.length ? new Float32Array(v) : new Float32Array(n * (size ?? 1)), type: `vec${n}<f32>`, ...(size ? { size } : {}) });
type Uniforms = Record<string, number | Float32Array>;
interface Look {
  shader: Shader;
  u: Uniforms;
}
/** Made once and kept: a shader's making is what a slow phone would feel in the call (`warmBlow`). */
const LOOKS = new Map<string, Look>();
function lookOf(name: 'dark' | 'jet' | 'tear' | 'bits', tex?: Texture): Look {
  const had = LOOKS.get(name);
  if (had) return had;
  const uniforms: U = name === 'dark' ? { uScreen: vec(2), uDark: f(), uL: vec(4, [], DARK_N), uGlow: vec(3, [1, 0.4, 0.1]), uFoot: f(1) }
    : name === 'jet' ? { uT: f(), uHead: f(), uTail: f(), uAspect: f(3), uSeed: f(3.7), uMouth: f() }
        : name === 'tear' ? { uT: f(), uTorn: f(), uRow: f(0.4), uFit: vec(2, [1, 1]), uScreen: vec(2, [1, 2]) } : { uT: f() };
  const shader = Shader.from({
    gl: { vertex: ES3 + (name === 'bits' ? BITS_V : name === 'dark' ? DARK_V : VERT), fragment: ES3 + { dark: DARK, jet: JET, tear: TEAR, bits: BITS }[name] },
    resources: { own: uniforms as never, ...(tex ? { uTex: tex.source, uSampler: tex.source.style } : {}) },
  });
  const l = { shader, u: (shader.resources.own as { uniforms: Uniforms }).uniforms };
  LOOKS.set(name, l);
  return l;
}

const quad = (x0: number, y0: number, x1: number, y1: number) => new MeshGeometry({ positions: new Float32Array([x0, y0, x1, y0, x1, y1, x0, y1]), uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
/** A square of `nx` by `ny` cells. */
function grid(nx: number, ny: number): MeshGeometry {
  const at: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(i / nx, j / ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
    }
  return new MeshGeometry({ positions: new Float32Array(at), uvs: new Float32Array(at), indices: new Uint32Array(idx) });
}
const mesh = (g: Geometry, l: Look): Mesh<Geometry, Shader> => new Mesh<Geometry, Shader>({ geometry: g, shader: l.shader });

/** The batch of small burning things: quads written afresh each frame into one buffer. */
class Bits {
  readonly mesh: Mesh<Geometry, Shader>;
  private data: Float32Array;
  private buf: Buffer;
  private n = 0;
  constructor(private most: number) {
    this.data = new Float32Array(most * 4 * 8);
    this.buf = new Buffer({ data: this.data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const idx = new Uint32Array(most * 6);
    for (let i = 0; i < most; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    const at = (format: string, offset: number) => ({ buffer: this.buf, format: format as 'float32x2', stride: 32, offset });
    this.mesh = mesh(new Geometry({ attributes: { aPosition: at('float32x2', 0), aUV: at('float32x2', 8), aP: at('float32x4', 16) }, indexBuffer: idx }), lookOf('bits'));
  }
  begin(): void {
    this.n = 0;
  }
  /** A quad `w` by `h` about (x, y) (its foot there when `foot`), turned by `rot`. */
  put(kind: number, x: number, y: number, w: number, h: number, seed: number, heat: number, a: number, foot = false, rot = 0): void {
    if (this.n >= this.most || a <= 0.01) return;
    const d = this.data;
    let o = this.n++ * 32;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const px = (u - 0.5) * w, py = (foot ? v - 1 : v - 0.5) * h;
      d[o] = x + px * c - py * s;
      d[o + 1] = y + px * s + py * c;
      d[o + 2] = u;
      d[o + 3] = v;
      d[o + 4] = kind;
      d[o + 5] = seed;
      d[o + 6] = heat;
      d[o + 7] = a;
      o += 8;
    }
  }
  end(t: number): void {
    // (what is over is folded away: the count drawn is the buffer's own)
    this.data.fill(0, this.n * 32);
    this.buf.update();
    lookOf('bits').u.uT = t;
  }
}

/* ------------------------------------------------------------------ the numbers */

/** The ten figures the strike's numbers are set from, drawn once ahead (a number written out at the blow would be a picture made and handed
 *  to the graphics card on its very frame). */
const FIG = { w: 44, h: 72, size: 60, step: 33 };
let FIGS: Texture[] | null = null;
function figures(): Texture[] {
  if (FIGS) return FIGS;
  const c = document.createElement('canvas');
  c.width = FIG.w * 10;
  c.height = FIG.h;
  const g = c.getContext('2d')!;
  g.font = `900 ${FIG.size}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) * FIG.w;
    g.lineWidth = 11;
    g.strokeStyle = '#2a0a02';
    g.strokeText(String(i), x, FIG.h / 2);
    g.fillStyle = '#fff0c4';
    g.fillText(String(i), x, FIG.h / 2);
  }
  const base = Texture.from(c);
  return (FIGS = Array.from({ length: 10 }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * FIG.w, 0, FIG.w, FIG.h) })));
}
/** A number, its foot at the origin. */
function numberOf(n: number): Container {
  const box = new Container();
  const s = String(Math.max(0, Math.round(n)));
  [...s].forEach((d, i) => {
    const sp = new Sprite(figures()[Number(d)]);
    sp.anchor.set(0.5, 1);
    sp.x = (i - (s.length - 1) / 2) * FIG.step;
    box.addChild(sp);
  });
  return box;
}


/* ------------------------------------------------------------------ made ready */

let WARM = false;
/** The shaders made and the figures drawn while the heroes are placed: each drawn on the board's own canvas for a few of its frames, in its corner and with
 *  nothing of it to see (a card makes a shader ready for the picture it is first drawn on, so one warmed elsewhere would be made ready again
 *  in the call). */
export function warmBlow(stage: Container): void {
  if (WARM) return;
  WARM = true;
  const box = new Container();
  const bits = new Bits(4);
  bits.begin();
  bits.put(0, 2, 2, 4, 4, 1, 1, 0.012);
  bits.end(0);
  const num = numberOf(0);
  num.scale.set(0.05);
  num.alpha = 0.01;
  const tear = lookOf('tear', Texture.EMPTY);
  tear.u.uTorn = 2;
  box.addChild(mesh(quad(0, 0, 4, 4), lookOf('dark')), mesh(quad(0, 0, 4, 4), tear), mesh(quad(0, 0, 4, 4), lookOf('jet')), bits.mesh, num);
  box.eventMode = 'none';
  stage.addChild(box);
  setTimeout(() => !box.destroyed && box.destroy({ children: true }), 400);
}

/* ------------------------------------------------------------------ the scene */

export interface BlowFoe {
  id: number;
  /** Its feet on the page, the board unframed. */
  at: P;
  /** What the strike took, and whether it fell. */
  dmg: number;
  felled: boolean;
}
/** A fighter as the scene poses it (its own px, radians). */
export interface Thrown {
  x: number;
  lift: number;
  rot: number;
  /** Its own body is not drawn: the scene shows a copy of it over the fire. */
  hid: boolean;
  /** One felled: how long it has been falling (ms). */
  fall: number;
}
export interface BlowEnv {
  id: string;
  stage: Container;
  /** The board's world on the stage. */
  world: Container;
  foes: readonly BlowFoe[];
  /** The film's last picture (null: the film was skipped, or never shown: the blow begins with the river already there). */
  last: HTMLCanvasElement | null;
  /** 1 in full; the short call's is quicker. */
  pace: number;
  saver: boolean;
  /** The board's scale on the page. */
  k: number;
  numbers: boolean;
  pose: (id: number, t: Thrown | null) => void;
  /** A copy of a fighter's body as it stands, in the board's own space. */
  copy: (id: number) => Sprite | null;
}

const rnd = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const mixc = (a: number, z: number, k: number) => Math.round(a + (z - a) * k);

export class BlowScene {
  private root = new Container();
  /** What stands on the screen and not on the board: the tear, the river, the numbers. */
  private glass = new Container();
  private dark: Mesh<Geometry, Shader>;
  private tear: Mesh<Geometry, Shader> | null = null;
  private last: Texture | null = null;
  private river: Mesh<Geometry, Shader>;
  private under: Bits;
  private over: Bits;
  private bodies = new Container();
  private copies: ({ sp: Sprite; x: number; y: number; sx: number; sy: number; tall: number } | null)[];
  private nums: { box: Container; at: number; x: number; y: number }[] = [];
  private spec: BlowSpec;
  private cam: Cam;
  /** Each foe on the screen as the camera first holds it, when the river takes it and when it has passed. */
  private on: (P & { taken: number; passed: number })[];
  private row: number;
  private from: { x: number; y: number; k: number };
  done = false;

  constructor(private e: BlowEnv) {
    const s = (this.spec = BLOWS[e.id] ?? BLOWS.askel);
    const b = s.beats;
    const W = innerWidth, H = innerHeight;
    this.from = { x: e.world.x, y: e.world.y, k: e.world.scale.x };
    this.cam = camOn(e.foes.map((f) => f.at), e.k, W, H);
    const c0 = camFrame(this.cam, W, H);
    this.on = e.foes.map((f) => {
      const x = f.at.x * c0.zoom + c0.tx, y = f.at.y * c0.zoom + c0.ty;
      return { x, y, taken: e.last ? takenAt(b, x, W) : 30 + 0.4 * takenAt(b, x, W), passed: passedAt(b, x, W) };
    });
    const ys = this.on.map((p) => p.y);
    this.row = (ys.length ? (Math.min(...ys) + Math.max(...ys)) / 2 : H * 0.44) - 20 * e.k * c0.zoom * s.over;
    this.dark = mesh(grid(22, 44), lookOf('dark'));
    this.river = mesh(quad(0, -0.5, 1, 0.5), lookOf('jet'));
    this.under = new Bits(e.saver ? 60 : 110);
    this.over = new Bits(e.saver ? 70 : 150);
    this.bodies.position.set(this.from.x, this.from.y);
    this.bodies.scale.set(this.from.k);
    this.copies = e.foes.map((f) => {
      const sp = e.copy(f.id);
      if (sp) this.bodies.addChild(sp);
      return sp && { sp, x: sp.x, y: sp.y, sx: sp.scale.x, sy: sp.scale.y, tall: Math.abs(sp.height) };
    });
    this.root.addChild(this.dark, this.under.mesh, this.river, this.bodies, this.over.mesh, this.glass);
    if (e.last) {
      this.last = Texture.from(e.last);
      const l = lookOf('tear', this.last);
      l.shader.resources.uTex = this.last.source;
      l.shader.resources.uSampler = this.last.source.style;
      (l.u.uScreen as Float32Array).set([W, H]);
      const cover = Math.max(W / e.last.width, H / e.last.height);
      (l.u.uFit as Float32Array).set([W / (e.last.width * cover), H / (e.last.height * cover)]);
      this.tear = mesh(quad(0, 0, 1, 1), l);
    }
    if (e.numbers) {
      const size = 0.84;
      const shown = e.foes.map((f, i) => ({ f, i })).filter((x) => x.f.dmg > 0);
      const at = layNumbers(shown.map(({ f, i }) => ({ x: this.on[i].x + s.out * 0.4, y: this.on[i].y - 46 * e.k * c0.zoom, w: (String(Math.round(f.dmg)).length * FIG.step + 12) * size })), 52 * size, W, H * 0.1);
      shown.forEach(({ f, i }, n) => {
        const box = numberOf(f.dmg);
        box.visible = false;
        this.glass.addChild(box);
        this.nums.push({ box, at: this.on[i].passed - 60 + n * 25, ...at[n] });
      });
      this.numSize = size;
    }
    // (over it all, the film's own last picture)
    if (this.tear) this.glass.addChild(this.tear);
    this.root.eventMode = 'none';
    e.stage.addChild(this.root);
  }
  private numSize = 0.84;

  /** The scene `ms` after the strike; `now` a clock that never stops (the flames burn through the held beat). `leaving` 0 to 1: the fight's result
   *  is due, and what is left goes. */
  frame(ms: number, now: number, leaving = 0): void {
    if (this.root.destroyed) return;
    const { e, spec: s } = this;
    const b = s.beats;
    const t = heldAt(b, ms / e.pace);
    const W = innerWidth, H = innerHeight;
    const T = (now % 600000) / 1000;
    const kk = e.k;
    const over = t >= b.END;

    const cam = over ? { zoom: 1, tx: 0, ty: 0 } : camFrame(camAt(this.cam, b, t, W, H), W, H);
    e.stage.scale.set(cam.zoom);
    e.stage.position.set(cam.tx, cam.ty);
    // (the fight runs on under the last flames: they keep to its board)
    const w = e.world, dk = over ? w.scale.x / this.from.k : 1;
    this.root.scale.set(dk);
    this.root.position.set(over ? w.x - this.from.x * dk : 0, over ? w.y - this.from.y * dk : 0);
    // (what is the screen's own stands still on it)
    this.glass.scale.set(1 / cam.zoom);
    this.glass.position.set(-cam.tx / cam.zoom, -cam.ty / cam.zoom);
    this.glass.visible = !over;
    const page = (x: number, y: number): P => ({ x: (x - cam.tx) / cam.zoom, y: (y - cam.ty) / cam.zoom });

    // the film's last picture, torn open
    if (this.tear) {
      const torn = seg(t, 0, b.TORN);
      this.tear.visible = torn < 1;
      this.tear.scale.set(W, H);
      const u = lookOf('tear').u;
      u.uT = T;
      u.uTorn = torn;
      u.uRow = this.row / H;
    }

    // the river, over them from edge to edge, thinning as it is spent, its root and then its end going off to the right
    const tail = seg(t, b.SPENT, b.PASSED);
    this.river.visible = tail < 1 && leaving <= 0;
    if (this.river.visible) {
      const at = page(-W * 0.12, this.row);
      const u = lookOf('jet').u;
      this.river.position.set(at.x, at.y);
      this.river.scale.set((W * 1.42) / cam.zoom, (H * s.tall * (1 + 0.5 * (1 - seg(t, 0, b.SPENT)))) / cam.zoom);
      u.uT = T;
      u.uHead = 1.2;
      u.uTail = tail * 0.98;
      u.uAspect = (W * 1.42) / (H * s.tall);
    }
    const flow = 1 - tail;

    const U = this.under, O = this.over;
    U.begin();
    O.begin();
    const calm = (over ? 1 - seg(t, b.END + 900, b.END + 2100) : 1) * (1 - leaving);
    const lights: [P, number, number][] = [];
    e.foes.forEach((fo, i) => {
      const o = this.on[i];
      const from = o.taken;
      const age = flown(b, t, from);
      const thr = thrownAt(age, fo.felled);
      // (the throw is the screen's: as far on a board held close as on one held back)
      const z = this.cam.zoom;
      const px = (s.out * thr.x) / z, lift = (s.up * thr.lift) / z;
      const x = fo.at.x + px, y = fo.at.y;
      const gone = seg(t, o.passed, o.passed + 140);
      // (its ground: high while the river feeds it, low and glowing after)
      const burn = seg(age, 0, 90) * (1 - 0.22 * gone) * (1 - 0.3 * seg(t, b.BACK, b.END)) * calm;
      if (burn > 0) {
        U.put(2, fo.at.x + px * 0.5, y - 4 * kk, 170 * kk, 84 * kk, i, 0.5, 0.5 * burn);
        U.put(5, fo.at.x + px * 0.4, y + 7 * kk, 112 * kk, 64 * kk * burn, rnd(i * 3), 0.95, burn, true);
        O.put(5, fo.at.x + px * 0.4 + 6 * kk, y + 13 * kk, 84 * kk, 30 * kk * burn, rnd(i * 3 + 1), 0.95, burn, true);
      }
      lights.push([{ x: x * cam.zoom + cam.tx, y: (y - 12 * kk) * cam.zoom + cam.ty }, 105 * kk * cam.zoom, (0.62 + 0.25 * flow) * Math.min(1, burn * 1.6)]);
      // (sparks torn off it along the river, and off what is left of it)
      if (age > 0 && age < 900 && !over) for (let j = 0; j < (e.saver ? 5 : 10); j++) {
        const k = seg(age, j * 26, j * 26 + 520);
        if (k <= 0 || k >= 1) continue;
        const r = rnd(i * 17 + j);
        O.put(1, x + (20 + 130 * r) * k * kk, y - (12 + 26 * rnd(i * 5 + j)) * kk - lift - 24 * kk * Math.sin(Math.PI * k) * (r - 0.3), (9 - 6 * k) * kk * 0.7, 2.6 * kk * 0.7, j, 1 - 0.5 * k, 1 - k * k, false, -0.2 + 0.4 * r);
      }
      // its body: black against the fire, burnt after it; one left standing is itself again
      const c = this.copies[i];
      const showing = !!c && !over && (fo.felled ? age < 1500 : age < 1150);
      if (c) {
        c.sp.visible = showing;
        if (showing) {
          c.sp.position.set(c.x + px / this.from.k, c.y - (lift + c.tall * this.from.k * 0.32 * Math.min(1, Math.abs(thr.rot))) / this.from.k);
          c.sp.rotation = thr.rot;
          // (thrown up at us, so nearer and larger in the air)
          const near = 1 + 0.5 * seg(age, 0, 120) * (fo.felled ? 1 - 0.35 * seg(age, 420, 760) : 1 - seg(age, 420, 900));
          c.sp.scale.set(c.sx * near, c.sy * near);
          const hot = seg(age, 0, 70) * (fo.felled ? 1 : 1 - seg(t, o.passed + 60, o.passed + 420));
          c.sp.tint = (mixc(255, 26, hot) << 16) | (mixc(255, 9, hot) << 8) | mixc(255, 6, hot);
          c.sp.alpha = fo.felled ? 1 - seg(age, 1050, 1450) : 1 - seg(age, 1000, 1150);
        }
      }
      e.pose(fo.id, over ? null : { x: px / this.from.k, lift: lift / this.from.k, rot: thr.rot, fall: Math.max(0, age), hid: showing && (fo.felled || age < 1000) });
      if (over && fo.felled) e.pose(fo.id, null);
    });
    // (the ground between them, where the river ran)
    const bed = seg(t, 60, 260) * (1 - 0.12 * seg(t, b.PASSED, b.BACK)) * (1 - 0.3 * seg(t, b.BACK, b.END)) * calm;
    if (bed > 0 && e.foes.length) for (let i = 0; i < (e.saver ? 5 : 9); i++) {
      const f = e.foes[i % e.foes.length].at;
      U.put(5, f.x + (rnd(i + 3) - 0.35) * 120 * kk, f.y + (rnd(i + 23) - 0.4) * 46 * kk, 96 * kk, (30 + 34 * rnd(i + 9)) * kk * bed, rnd(i + 51), 0.85, bed, true);
    }
    // (embers going over with it, then rising)
    const night = darkAt(b, t) * (1 - leaving);
    for (let i = 0; i < (e.saver ? 12 : 30) && night > 0; i++) {
      const fast = flow * 1.5 + 0.12;
      const ph = (T * (0.16 + 0.2 * rnd(i)) + rnd(i + 5)) % 1;
      const q = page(((rnd(i + 9) + (t / 1000) * fast * (0.6 + rnd(i + 2)) + 0.05 * Math.sin(T + i)) % 1.1) * W, H * (0.95 - 0.9 * ph));
      const z = (2.4 + 3.6 * rnd(i + 31)) / cam.zoom;
      O.put(1, q.x, q.y, z * (1 + 3 * flow), z, i, 0.8, night * 0.9 * Math.sin(Math.PI * ph));
    }
    U.end(T);
    O.end(T);

    const L = lookOf('dark');
    const lit = L.u.uL as Float32Array;
    lit.fill(0);
    let n = 0;
    if (flow > 0) lit.set([W * (0.5 + 0.7 * tail), this.row, W * 0.85, 0.55 * flow], n++ * 4);
    for (const [p, r, a] of lights) if (n < DARK_N && a > 0.01) lit.set([p.x, p.y, r, a], n++ * 4);
    L.u.uDark = night;
    (L.u.uScreen as Float32Array).set([W, H]);
    L.u.uFoot = 1;
    this.dark.position.set(-cam.tx / cam.zoom, -cam.ty / cam.zoom);
    this.dark.scale.set(W / cam.zoom, H / cam.zoom);
    this.dark.visible = night > 0.003;

    // the numbers: slammed down once the river has passed, held to be read, gone as the light comes
    for (const q of this.nums) {
      const at = t - q.at;
      q.box.visible = at >= 0 && t < b.END;
      if (!q.box.visible) continue;
      q.box.scale.set(this.numSize * (1 + 0.9 * (1 - easeOut(seg(at, 0, 130)))));
      q.box.position.set(q.x, q.y);
      q.box.alpha = seg(at, 0, 50) * (1 - easeInOut(seg(t, b.BACK + 60, b.BACK + 280)));
    }
    if (t > b.END + 2200 || leaving >= 1) this.done = true;
  }

  /** Take it all away: the stage and every fighter as they were. */
  drop(): void {
    if (this.root.destroyed) return;
    for (const f of this.e.foes) this.e.pose(f.id, null);
    this.e.stage.scale.set(1);
    this.e.stage.position.set(0, 0);
    for (const m of [this.dark, this.river, this.under.mesh, this.over.mesh, this.tear]) {
      if (!m) continue;
      // (the shaders are kept for the next call; the shapes go)
      const geo = m.geometry;
      m.destroy();
      geo.destroy(true);
    }
    this.root.destroy({ children: true });
    if (this.last) {
      lookOf('tear').shader.resources.uTex = Texture.EMPTY.source;
      lookOf('tear').shader.resources.uSampler = Texture.EMPTY.source.style;
      this.last.destroy(true);
      this.last = null;
    }
    this.done = true;
  }
}
