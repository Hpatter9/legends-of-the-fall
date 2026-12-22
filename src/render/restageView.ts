// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): an Eidolon's restaged call, drawn by the board's own renderer in one layer over the
// board (the HUD has slid away, so nothing needs to lie over it): the dark, with a warm light wherever something burns; the Eidolon's
// painting, moved by a shader (its mane and tail burning, its chest and head moving), so it is as sharp as the painting at any size; the
// fire that leaves its jaws; and one batch of small burning things (flames on the ground and the struck, embers, light, smoke, the ring of
// the blow). Four drawings a frame, no page element, nothing fetched in the call. The times and places are `eidolonRestageRules.ts`'s.
// Looks only: it reads the battle and never changes it.

import { Assets, Buffer, BufferUsage, Container, Geometry, Mesh, MeshGeometry, Rectangle, Shader, Sprite, Texture } from 'pixi.js';
import {
  camAt, camFrame, catchOrder, darkAt, easeInOut, easeOut, onPicture, reachAt, RESTAGE, runFlames, seg, thrownAt,
  GLASS, panesOf, type P, type RestageBeats, type RestageGeo, type RestageSpec,
} from '../eidolonRestageRules';
import { GlassWindow } from './glassWindow';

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

/** The painting, moved. `uT` s, `uLit` how much of its rock shows (0: only what burns in it), `uHeat` its fire's strength, `uBreath` its chest
 *  filled, `uNod` its head turned (radians), `uGone` burnt away from the feet up. Its parts are Askel's, in shares of the painting. */
const HOUND = `
precision highp float; in vec2 vUV; out vec4 o;
uniform sampler2D uTex; uniform float uT, uLit, uHeat, uBreath, uNod, uPaw, uGone, uAlpha;
${NOISE}
vec2 turn(vec2 p, vec2 c, float a, float w){ float s = sin(a*w), k = cos(a*w); vec2 d = p - c; return c + vec2(k*d.x + s*d.y, -s*d.x + k*d.y); }
void main(){
  vec2 p = vUV;
  // (the head turns on its neck; the near and the far foreleg paw; each fades into the body over its joint)
  float head = smoothstep(0.30, 0.16, distance(p, vec2(0.25,0.21)));
  p = turn(p, vec2(0.42,0.33), uNod, head);
  float near = smoothstep(0.17, 0.07, distance(p, vec2(0.375,0.68))); p = turn(p, vec2(0.50,0.58), uPaw, near);
  float far = smoothstep(0.17, 0.07, distance(p, vec2(0.15,0.77))); p = turn(p, vec2(0.31,0.62), -uPaw*0.8, far);
  // (the chest fills)
  vec2 cd = p - vec2(0.42,0.47); float cw = exp(-dot(cd,cd)*22.0); p -= cd * cw * 0.085 * uBreath;
  // (the mane, the tail and the fire at its hocks burn: the picture pulled up through a rising noise, more the further from the root)
  float mane = smoothstep(0.34, 0.05, distance(p, vec2(0.60,0.19))), tail = smoothstep(0.24, 0.05, distance(p, vec2(0.95,0.70))), hock = 0.5*smoothstep(0.24,0.05,distance(p, vec2(0.62,0.72)));
  float w = max(mane, max(tail, hock));
  vec2 n = vec2(fbm(p*vec2(9.0,7.0) + vec2(0.0, uT*1.9)), fbm(p*vec2(8.0,9.0) + vec2(4.0, uT*2.3))) - 0.5;
  p += n * vec2(0.062, 0.085) * w;
  // (kept off the picture's cut foot)
  vec4 t = texture(uTex, clamp(p, 0.002, 0.998));
  float a = t.a * smoothstep(0.965, 0.90, vUV.y);
  vec3 c = t.a > 0.004 ? t.rgb / t.a : vec3(0.0);
  float hot = smoothstep(0.16, 0.55, c.r - c.b*0.85 - 0.08);
  float flick = 0.88 + 0.24*vn(vec2(uT*7.0, vUV.y*3.0));
  // (his fire lights his own rock from the throat)
  float throat = exp(-distance(vUV, vec2(0.33,0.42))*4.2);
  c = c * mix(mix(0.05, 1.0, uLit), 1.0, hot*(0.35+0.65*max(uLit, 0.6)));
  c += vec3(1.0,0.42,0.10) * (hot*(uHeat*0.42*flick + 0.05) + throat*uHeat*0.20*uLit);
  if(uGone > 0.0){ float g = fbm(vUV*9.0)*0.6 + (1.0-vUV.y)*0.7; float e = uGone*1.5; a *= smoothstep(e-0.02, e+0.02, g); c += vec3(1.0,0.5,0.12)*smoothstep(e+0.12, e, g)*step(0.001,uGone); }
  a *= uAlpha; o = vec4(min(c, 1.0)*a, a);
}`;

/** The fire that leaves its jaws: along x from the mouth (0) to its end (1), across y. */
const JET = `
precision highp float; in vec2 vUV; out vec4 o; uniform float uT, uHead, uTail, uAspect, uSeed;
${NOISE}
void main(){
  float x = vUV.x, y = (vUV.y - 0.5)*2.0;
  float body = 0.08 + 0.92*pow(x, 0.80);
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
  d -= 1.1*smoothstep(0.62, 1.0, x + (n-0.5)*0.35);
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

/** Uniforms are plain numbers and arrays, written each frame. */
type U = Record<string, { value: number | Float32Array; type: string; size?: number }>;
const f = (value = 0) => ({ value, type: 'f32' });
const vec = (n: number, v: number[] = [], size?: number) => ({ value: v.length ? new Float32Array(v) : new Float32Array(n * (size ?? 1)), type: `vec${n}<f32>`, ...(size ? { size } : {}) });
type Uniforms = Record<string, number | Float32Array>;
interface Look {
  shader: Shader;
  u: Uniforms;
}
/** Made once and kept: a shader's making is what a slow phone would feel in the call (`warmRestage`). */
const LOOKS = new Map<string, Look>();
function lookOf(name: 'dark' | 'hound' | 'jet' | 'bits', tex?: Texture): Look {
  const had = LOOKS.get(name);
  if (had) return had;
  const uniforms: U = name === 'dark' ? { uScreen: vec(2), uDark: f(), uL: vec(4, [], DARK_N), uGlow: vec(3, [1, 0.4, 0.1]), uFoot: f(1) }
    : name === 'hound' ? { uT: f(), uLit: f(), uHeat: f(), uBreath: f(), uNod: f(), uPaw: f(), uGone: f(), uAlpha: f(1) }
      : name === 'jet' ? { uT: f(), uHead: f(), uTail: f(), uAspect: f(3), uSeed: f(3.7) } : { uT: f() };
  const shader = Shader.from({
    gl: { vertex: ES3 + (name === 'bits' ? BITS_V : name === 'dark' ? DARK_V : VERT), fragment: ES3 + { dark: DARK, hound: HOUND, jet: JET, bits: BITS }[name] },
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

/* ------------------------------------------------------------------ the pictures */

const PICS = new Map<string, Promise<Texture>>();
const pic = (url: string): Promise<Texture> => {
  let p = PICS.get(url);
  if (!p) PICS.set(url, (p = Assets.load<Texture>(url)));
  return p;
};
const GOT = new Map<string, Texture>();

/** Everything the scene draws with made ready while the heroes are placed: the painting and the run's strip on the graphics card and the
 *  shaders made, each drawn once, small and unseen. */
export async function warmRestage(figure: string, runUrl: string, stage: Container): Promise<void> {
  if (GOT.has(figure)) return;
  const [fig, run] = await Promise.all([pic(figure), pic(runUrl)]);
  GOT.set(figure, fig);
  GOT.set(runUrl, run);
  const box = new Container();
  const bits = new Bits(4);
  bits.begin();
  bits.put(0, 2, 2, 4, 4, 1, 1, 0.012);
  bits.end(0);
  box.addChild(mesh(quad(0, 0, 4, 4), lookOf('dark')), mesh(quad(0, 0, 4, 4), lookOf('hound', fig)), mesh(quad(0, 0, 4, 4), lookOf('jet')), bits.mesh, new Sprite({ texture: run, width: 4, height: 4, alpha: 0.01 }));
  const num = numberOf(0);
  num.scale.set(0.05);
  num.alpha = 0.01;
  box.addChild(num);
  box.eventMode = 'none';
  const win = new GlassWindow(panesOf(4, 4, 4), 4);
  box.addChild(win.panes, win.lead);
  // (on the board's own canvas, in its corner, for a few of its frames, and nothing of it to see: a card makes a shader ready for the
  //  picture it is first drawn on, so one warmed elsewhere would be made ready again in the call)
  lookOf('hound').u.uAlpha = 0;
  win.panes.alpha = 1;
  stage.addChild(box);
  setTimeout(() => {
    lookOf('hound').u.uAlpha = 1;
    if (box.destroyed) return;
    win.destroy();
    box.destroy({ children: true });
  }, 400);
}

/* ------------------------------------------------------------------ the scene */

export interface RestageFoe {
  id: number;
  at: P;
}
/** A fighter as the scene poses it (px and radians on the page's own scale); null puts it back. */
export interface Thrown {
  x: number;
  lift: number;
  rot: number;
  /** Its own body is not drawn: the scene shows a copy of it over the fire. */
  hid: boolean;
  /** One felled: how long it has been falling (ms). */
  fall: number;
}
export interface RestageEnv {
  id: string;
  stage: Container;
  figure: string;
  run: string;
  geo: RestageGeo;
  beats: RestageBeats;
  foes: readonly RestageFoe[];
  /** The stained-glass window stands before it first. */
  glass: boolean;
  reduced: boolean;
  saver: boolean;
  /** The board's scale on the page. */
  k: number;
  numbers: boolean;
  pose: (id: number, t: Thrown | null) => void;
  /** A copy of a fighter's body as it stands, in the board's own space, and where that space lay on the page as the scene began. */
  copy: (id: number) => Sprite | null;
  world: { x: number; y: number; k: number };
  board: Container;
  /** Whether the strike felled it. */
  felled: (id: number) => boolean;
  /** Where the board's picture stands now against where it stood as the scene began (the fight runs on under its last flames). */
  drift: () => { x: number; y: number; k: number };
  sound: (name: 'glass' | 'loom' | 'break' | 'run' | 'leap' | 'land' | 'breath' | 'loose' | 'hit' | 'away') => void;
}

const rnd = (n: number): number => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

export class RestageScene {
  private root = new Container();
  private dark: Mesh<Geometry, Shader>;
  private hound: Mesh<Geometry, Shader>;
  private jet: Mesh<Geometry, Shader>;
  private under: Bits;
  private over: Bits;
  private runner: Sprite;
  private glass: GlassWindow | null = null;
  private runFrames: Texture[];
  private words = new Container();
  /** The struck, drawn again over the fire (made as it leaves the jaws), each with its place and size as it stood. */
  private bodies = new Container();
  private copies: ({ sp: Sprite; x: number; y: number; sx: number; sy: number } | null)[] | null = null;
  private nums: { t: Container; at: number; x: number; y: number }[] = [];
  private flames: ReturnType<typeof runFlames>;
  private due: number[];
  private spec: RestageSpec;
  private heard = new Set<string>();
  private posed = new Set<number>();
  done = false;

  constructor(private e: RestageEnv) {
    const s = (this.spec = RESTAGE[e.id]);
    const g = e.geo;
    const fig = GOT.get(e.figure) ?? Texture.EMPTY;
    const run = GOT.get(e.run) ?? Texture.EMPTY;
    this.dark = mesh(grid(22, 44), lookOf('dark'));
    const hl = lookOf('hound', fig);
    hl.shader.resources.uTex = fig.source;
    // (about its feet, mirrored to face them)
    this.hound = mesh(quad(-0.5, -s.foot, 0.5, 1 - s.foot), hl);
    // (from its mouth, along x)
    this.jet = mesh(quad(0, -0.5, 1, 0.5), lookOf('jet'));
    this.under = new Bits(e.saver ? 60 : 110);
    this.over = new Bits(e.saver ? 80 : 170);
    this.runFrames = run === Texture.EMPTY ? [] : Array.from({ length: s.run.n }, (_, i) => new Texture({ source: run.source, frame: new Rectangle(i * s.run.cell, 0, s.run.cell, s.run.cell) }));
    this.runner = new Sprite(this.runFrames[0] ?? Texture.EMPTY);
    this.runner.anchor.set(0.5, s.run.foot);
    this.flames = runFlames(g, e.beats, e.saver ? 12 : 20);
    this.due = catchOrder(g.mouth, e.foes.map((x) => x.at));
    this.root.addChild(this.dark, this.under.mesh, this.runner, this.hound, this.jet, this.bodies, this.over.mesh, this.words);
    this.bodies.position.set(e.world.x, e.world.y);
    this.bodies.scale.set(e.world.k);
    this.root.eventMode = 'none';
    if (e.glass) {
      const cell = Math.max(46, innerWidth / 6.2);
      this.glass = new GlassWindow(panesOf(innerWidth, innerHeight, cell), cell);
      this.root.addChildAt(this.glass.panes, 1);
      this.root.addChild(this.glass.lead);
    }
    e.stage.addChild(this.root);
  }

  /** The numbers of the strike, one a foe, made as the freeze holds. */
  struck(hits: ReadonlyMap<number, number>): void {
    if (!this.e.numbers) return;
    const placed: (P & { w: number })[] = [];
    const g0 = this.e.geo.mid;
    const W0 = innerWidth;
    this.e.foes.forEach((fo, i) => {
      const n = hits.get(fo.id);
      if (!n) return;
      const t = numberOf(n);
      // (none over another: one that would lie on the last is set above it)
      const at = { x: fo.at.x, y: fo.at.y - 62 * this.e.k };
      const wide = String(Math.round(n)).length * 17;
      at.x = Math.max(g0.x - W0 * 0.42 + wide / 2, Math.min(g0.x + W0 * 0.36 - wide / 2, at.x));
      for (let tries = 0; tries < 8 && placed.some((p) => Math.abs(p.x - at.x) < (p.w + wide) / 2 && Math.abs(p.y - at.y) < 25); tries++) at.y -= 26;
      placed.push({ ...at, w: wide });
      t.visible = false;
      this.words.addChild(t);
      this.nums.push({ t, at: this.e.beats.HIT + this.due[i] * 0.6, x: at.x, y: at.y });
    });
  }

  private once(name: Parameters<RestageEnv['sound']>[0], due: boolean): void {
    if (!due || this.heard.has(name)) return;
    this.heard.add(name);
    this.e.sound(name);
  }

  /** The scene at `t` ms (its beats' clock; it stands still through the freeze) and `now` ms (a clock that never stops, for the flames).
   *  `leaving` 0 to 1: the fight is over, and it goes. */
  frame(t: number, now: number, leaving = 0): void {
    const { e, spec: s } = this;
    const g = e.geo;
    const b = e.beats;
    const W = innerWidth, H = innerHeight;
    const T = (now % 600000) / 1000;
    const still = e.reduced;
    const run = b.LEAP > b.RUN;

    // the camera: the whole stage, the board and this layer together
    const cam = still || t >= b.END ? { zoom: 1, tx: 0, ty: 0 } : camFrame(camAt(g, b, t, W, H), W, H);
    e.stage.scale.set(cam.zoom);
    e.stage.position.set(cam.tx, cam.ty);
    const dr = t >= b.END ? e.drift() : { x: 0, y: 0, k: 1 };
    this.root.scale.set(dr.k);
    this.root.position.set(dr.x, dr.y);
    const scr = (p: P): P => ({ x: p.x * cam.zoom + cam.tx, y: p.y * cam.zoom + cam.ty });

    // the window: lit from behind as the horn sounds; something runs past it, its light with it; then it rises, close, as big as the window,
    // its eyes on us; and it comes through
    const behind = this.glass !== null && t < b.LEAP;
    const loom = behind ? easeOut(seg(t, 760, 1240)) : 1;
    if (this.glass) {
      const w = this.glass;
      const broken = Math.max(0, t - b.LEAP) / 1000;
      const on = t > 0 && broken < 0.85 && leaving <= 0;
      // (while the glass is whole and lit it is all there is to see: the board under it is not drawn)
      e.board.renderable = !(t > GLASS.LIT && behind);
      w.panes.visible = on;
      // (the first to break fly from round him; from then on the shards are in front of him)
      const through = broken > 0.085;
      w.lead.visible = on && !through;
      if (on) {
        const pass = seg(t, 200, 800);
        const px = W * (0.5 + g.dir * (0.95 - 1.9 * pass));
        const rise = seg(t, 760, 1300);
        const swell = 1 + 0.10 * Math.sin(T * 5);
        w.set(still ? 1 : T, easeInOut(seg(t, 0, GLASS.LIT)) * (1 - 0.35 * seg(broken, 0.1, 0.5)),
          [px, H * 0.6, W * 0.62, 0.95 * Math.sin(Math.PI * Math.min(1, pass * 1.02))], [W * 0.5, H * 0.42, W * (0.5 + 0.35 * rise), (0.16 + 1.25 * easeInOut(rise)) * swell], broken, { x: W * 0.5, y: H * 0.45 }, H * 0.62);
        // (once it is broken it flies in front of him)
        if (through && this.root.getChildIndex(w.panes) < this.root.children.length - 1) this.root.addChild(w.panes);
      }
    }

    // where it is: springing up out of the dark, standing, then left behind by the camera
    const up = seg(t, b.LEAP, b.STAND);
    const settle = seg(t, b.STAND, b.STAND + 260);
    const gather = easeInOut(seg(t, b.GATHER, b.LOOSE - 160)) * (1 - seg(t, b.LOOSE - 100, b.LOOSE + 60));
    const loose = seg(t, b.LOOSE - 90, b.LOOSE + 60) * (1 - seg(t, b.SPENT, b.SPENT + 200));
    const here = (behind ? t > 740 : t >= b.LEAP) && t < b.AWAY + 260 && leaving < 1;
    const idle = Math.sin(T * 2.1);
    const h = lookOf('hound');
    this.hound.visible = here;
    if (here) {
      const leap = still ? 1 : easeOut(up);
      const size = g.size * (still ? 1 : 0.72 + 0.28 * leap + 0.05 * Math.sin(Math.PI * settle) + 0.02 * gather);
      // (behind the window, and coming through it, it is as close as the glass)
      const near = this.glass && !still ? 1 - leap : 0;
      const sizeOf = size * (1 + near * 0.62);
      const x = (near > 0 ? (W * 0.46 - g.dir * W * 0.05 - g.feet.x) * near : -g.dir * g.size * 0.42 * (1 - leap)) + g.feet.x + g.dir * g.size * (0.035 * loose - 0.045 * gather);
      const y = g.feet.y + (near > 0 ? (H * 0.44 + sizeOf * 0.5 + H * 0.5 * (1 - loom) - g.feet.y) * near : 0) + g.size * ((this.glass ? 0 : 0.34) * (1 - leap) - 0.10 * Math.sin(Math.PI * leap) * (1 - leap)) + (still ? 0 : idle * 1.2);
      const mirror = (g.dir === 1) === s.facesLeft ? -1 : 1;
      this.hound.scale.set(sizeOf * mirror, sizeOf * (still ? 1 : 1 - 0.05 * Math.sin(Math.PI * settle)));
      this.hound.position.set(x, y);
      // (leaning into the leap, back with the breath, out with the fire)
      this.hound.rotation = still ? 0 : g.dir * (0.20 * (1 - leap) - 0.075 * gather + 0.05 * loose + 0.006 * idle);
      h.u.uT = still ? 0 : T;
      h.u.uLit = behind ? 0 : still ? 1 : 0.16 + 0.84 * easeInOut(seg(t, b.LEAP + 40, b.STAND + 160)) - 0.2 * gather;
      h.u.uHeat = (behind ? -0.12 : 0.35) + 0.9 * gather + 1.1 * loose;
      h.u.uBreath = still ? 0 : 0.35 * idle * 0.5 + 1.5 * gather - 0.5 * loose;
      h.u.uNod = still ? 0 : 0.03 * idle - 0.17 * gather + 0.10 * loose + 0.012 * loose * Math.sin(T * 40);
      h.u.uPaw = still ? 0 : 0.35 * (1 - leap) + 0.05 * Math.sin(T * 1.7) + 0.12 * gather - 0.06 * loose;
      h.u.uGone = Math.max(leaving, still ? 0 : seg(t, b.AWAY - 60, b.AWAY + 240));
      h.u.uAlpha = still ? seg(t, b.LEAP, b.LEAP + 300) * (1 - seg(t, b.AWAY, b.AWAY + 250)) : 1;
    }
    const mouth = onPicture(s, { x: this.hound.x, y: this.hound.y }, g.size, g.dir, s.mouth);

    // it runs: in its own fire along the ground to where it springs from; and off again, back the way it came, small, as the light returns
    this.runner.visible = false;
    const legs = (k: number, from: P, to: P, size: number, dir: number, a: number, lit: number, warm = 1) => {
      if (!this.runFrames.length || still) return;
      this.runner.visible = true;
      this.runner.texture = this.runFrames[Math.floor(T * 30) % this.runFrames.length];
      this.runner.position.set(from.x + (to.x - from.x) * k, from.y + (to.y - from.y) * k);
      const sc = size / s.run.cell;
      this.runner.scale.set(sc * dir, sc);
      this.runner.alpha = a;
      const v = Math.round(255 * lit);
      this.runner.tint = (v << 16) | (Math.round(v * warm) << 8) | Math.round(v * warm * warm);
    };
    if (behind && t >= 200 && t < 800) {
      const y = H * 0.66;
      legs(seg(t, 200, 800), { x: W * (0.5 + g.dir * 0.95), y }, { x: W * (0.5 - g.dir * 0.95), y }, g.runSize * 1.5, -g.dir, 1, 0.62, 0.42);
    }
    const inK = seg(t, b.RUN, b.LEAP + 60);
    if (run && t >= b.RUN && t < b.LEAP + 60) legs(inK, g.runFrom, g.runTo, g.runSize, -g.dir, 1 - seg(t, b.LEAP - 40, b.LEAP + 60), 0.62);
    const offAt = b.AWAY + 200;
    const offK = seg(t, offAt, offAt + 900);
    if (offK > 0 && offK < 1 && !leaving) legs(offK, { x: g.runTo.x + g.dir * W * 0.04, y: g.runTo.y }, { x: g.mid.x - g.dir * W * 1.0, y: g.runTo.y - H * 0.03 }, g.runSize * 0.78, -g.dir, seg(offK, 0, 0.12), 1);

    // the fire
    const r = reachAt(b, t);
    const jetOn = t >= b.LOOSE && r.tail < 1 && leaving < 1;
    this.jet.visible = jetOn;
    const aim = { x: g.mid.x, y: g.mid.y - 16 * e.k };
    const ang = Math.atan2(aim.y - mouth.y, aim.x - mouth.x);
    if (jetOn) {
      const len = Math.hypot(aim.x - mouth.x, aim.y - mouth.y) + W * 0.52;
      const girth = Math.max(H * 0.2, Math.min(H * 0.34, W * 0.56));
      this.jet.position.set(mouth.x, mouth.y);
      this.jet.rotation = ang;
      this.jet.scale.set(len, girth);
      const u = lookOf('jet').u;
      u.uT = still ? 1.3 : T;
      u.uHead = still ? 1 : r.head;
      u.uTail = r.tail;
      u.uAspect = len / girth;
      this.jet.alpha = 1;
    }

    // the small burning things
    const U = this.under, O = this.over;
    U.begin();
    O.begin();
    const calm = t >= b.END ? 1 - seg(t, b.END + 1500, b.END + 2600) : 1;
    // (the running track: it catches as he passes, burns through the scene, and dies after it)
    this.flames.forEach((fl, i) => {
      const on = seg(t, fl.at, fl.at + 130) * calm;
      if (on <= 0) return;
      const j = 1 - 0.42 * seg(t, fl.at + 500, fl.at + 1500);
      const tall = (60 + 46 * fl.tall) * j * on;
      U.put(2, fl.x, fl.y - 6, 120, 54, i, 0.3, 0.20 * on * j);
      U.put(5, fl.x, fl.y + 7, 118, tall, rnd(i), 0.92, on, true);
    });
    // (the ground at its feet, once it stands; dust of embers as it lands)
    const stood = seg(t, b.STAND - 60, b.STAND + 120) * (1 - seg(t, b.AWAY - 100, b.AWAY + 200));
    if (stood > 0) for (let i = 0; i < 10; i++) {
      // (behind it and before it, lower at the ends)
      const u = (i % 5) / 4 - 0.5;
      const x = g.feet.x + u * g.size * 1.05 + (i > 4 ? 22 : 0);
      (i > 4 ? O : U).put(5, x, g.feet.y + (i > 4 ? 22 : -4) + 7 * rnd(i + 40), g.size * 0.44, g.size * (i > 4 ? 0.22 : 0.30) * (1.25 - Math.abs(u) * 1.1) * stood, rnd(i + 11), i > 4 ? 0.95 : 0.8, stood, true);
    }
    if (!still && t >= b.STAND - 40 && t < b.STAND + 700) {
      const k = seg(t, b.STAND - 40, b.STAND + 700);
      O.put(4, g.feet.x, g.feet.y, g.size * (0.4 + 1.5 * easeOut(k)), g.size * (0.4 + 1.5 * easeOut(k)) * 0.34, 1, 0.8 * (1 - k), 0.75 * (1 - k));
      for (let i = 0; i < 26; i++) {
        const a = Math.PI * (0.06 + 0.88 * rnd(i));
        const v = g.size * (0.3 + 0.6 * rnd(i + 60)) * easeOut(k);
        O.put(1, g.feet.x + Math.cos(a) * v * 1.15, g.feet.y - Math.sin(a) * v * 0.62 + g.size * 0.35 * k * k, 5 + 5 * rnd(i + 7), 5 + 5 * rnd(i + 7), i, 1 - 0.6 * k, 1 - k);
      }
    }
    // (the breath: sparks drawn in to its throat, which burns brighter)
    if (gather > 0 && !still) {
      const m = mouth;
      for (let i = 0; i < 30; i++) {
        const ph = (T * 1.5 + rnd(i)) % 1;
        const a = i * 2.399 + T * 0.8;
        const d = g.size * (0.10 + 0.62 * (1 - ph) ** 1.6);
        O.put(1, m.x + Math.cos(a) * d + g.dir * 10 * (1 - ph), m.y + Math.sin(a) * d * 0.75, 9 - 4 * ph, 3.2, i, 0.55 + 0.45 * ph, gather * Math.min(1, ph * 4) * 0.95, false, a);
      }
      const p = 0.85 + 0.15 * Math.sin(T * 23);
      O.put(2, m.x - g.dir * 6, m.y, g.size * 0.55 * gather * p, g.size * 0.46 * gather * p, 0, 0.9, 0.55 * gather);
    }
    if (loose > 0) O.put(2, mouth.x, mouth.y, g.size * 0.62, g.size * 0.5, 0, 1, 0.5 * loose);
    // (the foes catch, nearest first: fire climbs each, sparks fly off it on along the fire, and it burns low after)
    const kk = e.k;
    if (!this.copies && t >= b.LOOSE && t < b.AWAY && !still) {
      this.copies = e.foes.map((fo) => {
        const sp = e.copy(fo.id);
        if (sp) this.bodies.addChild(sp);
        return sp && { sp, x: sp.x, y: sp.y, sx: sp.scale.x, sy: sp.scale.y };
      });
    }
    this.bodies.visible = t >= b.LOOSE && t < b.END;
    e.foes.forEach((fo, i) => {
      const ms = t - b.HIT - this.due[i];
      if (ms < 0) return;
      const dead = e.felled(fo.id);
      const thr = still ? { x: 0, lift: 0, rot: 0 } : thrownAt(ms, dead);
      const px = g.dir * 40 * kk * thr.x;
      const at = { x: fo.at.x + px, y: fo.at.y };
      const burn = seg(ms, 0, 90) * (0.42 + 0.58 * (1 - seg(ms, 500, 1500))) * calm;
      // (a blast of flame up behind it as it catches, and fire round its feet)
      const blast = Math.sin(Math.PI * Math.min(1, seg(ms, 0, 620) ** 0.45)) * (still ? 0 : 1);
      U.put(5, at.x, at.y + 3 * kk, 104 * kk, 92 * kk * burn, rnd(i * 3), 1, Math.min(1, burn * 1.6), true);
      if (blast > 0.02) for (let j = 0; j < 2; j++) U.put(0, fo.at.x + (j - 0.5) * 34 * kk, fo.at.y + 6 * kk, 92 * kk, 150 * kk * blast, rnd(i * 3 + j), 1, blast, true, g.dir * (0.16 + 0.2 * j));
      O.put(5, at.x, at.y + 9 * kk, 92 * kk, 42 * kk * burn, rnd(i * 3 + 1), 1, Math.min(1, burn * 1.5), true);
      U.put(2, at.x, at.y - 10 * kk, 150 * kk, 96 * kk, i, 0.6, 0.45 * burn);
      if (!still && ms < 750) {
        const k = ms / 750;
        O.put(4, fo.at.x, fo.at.y, 150 * kk * easeOut(k), 62 * kk * easeOut(k), i, 0.95 * (1 - k), 0.8 * (1 - k));
        for (let j = 0; j < (e.saver ? 5 : 9); j++) {
          const a = ang + (rnd(i * 17 + j) - 0.5) * 2.1;
          const v = (46 + 96 * rnd(i * 5 + j)) * kk * easeOut(k);
          O.put(1, fo.at.x + Math.cos(a) * v, fo.at.y - 18 * kk + Math.sin(a) * v - 30 * kk * Math.sin(Math.PI * k), 7 - 4 * k, 3, j, 1 - 0.5 * k, 1 - k * k, false, a);
        }
      }
      // (smoke off it once the flames are low: dark, and well over its head)
      if (!still && ms > 700) for (let j = 0; j < 2; j++) {
        const ph = ((ms - 700) / 1600 + j * 0.5) % 1;
        U.put(3, at.x + g.dir * 16 * ph * kk, at.y - (30 + 70 * ph) * kk, (34 + 46 * ph) * kk, (34 + 46 * ph) * kk, i + j, 1 - ph, 0.34 * Math.sin(Math.PI * ph) * calm);
      }
      // (its body over the fire: white-hot as it catches, then burning, then charred; one felled crumbles, one left standing is itself again)
      const c = this.copies?.[i];
      const shown = !!c && t < b.END && (dead ? ms < 1650 : ms < 900);
      if (c) {
        c.sp.visible = shown;
        if (shown) {
          const tall = Math.abs(c.sp.height) * 0.5;
          c.sp.position.set(c.x + (px / kk) * 1.25, c.y - thr.lift * 1.35 - tall * 0.25 * Math.min(1, Math.abs(thr.rot)));
          c.sp.rotation = g.dir * thr.rot * 1.5;
          const swell = 1 + 0.16 * (1 - seg(ms, 0, 200));
          c.sp.scale.set(c.sx * swell, c.sy * swell);
          const cool = dead ? seg(ms, 150, 800) : 0;
          const mixc = (a: number, z: number) => Math.round(a + (z - a) * cool);
          c.sp.tint = (mixc(255, 74) << 16) | (mixc(ms < 150 ? 235 : 190, 34) << 8) | mixc(ms < 150 ? 180 : 140, 30);
          c.sp.alpha = dead ? 1 - seg(ms, 1050, 1650) : 1 - seg(ms, 700, 900);
        }
      }
      if (!still) {
        e.pose(fo.id, { x: px / kk, lift: thr.lift, rot: g.dir * thr.rot, fall: ms, hid: shown && (dead || ms < 700) });
        this.posed.add(fo.id);
      }
    });
    // (embers on the air through the dark, in the screen's own frame)
    const night = darkAt(b, t) * (1 - leaving);
    if (!still) for (let i = 0; i < (e.saver ? 10 : 24); i++) {
      const ph = (T * (0.10 + 0.10 * rnd(i)) + rnd(i + 5)) % 1;
      const sx = ((rnd(i + 9) + 0.10 * Math.sin(T * 0.9 + i) + ph * 0.12 * g.dir + 2) % 1) * W, sy = H * (1.04 - 1.1 * ph);
      const z = (2.2 + 3.4 * rnd(i + 31)) / cam.zoom;
      O.put(1, (sx - cam.tx) / cam.zoom, (sy - cam.ty) / cam.zoom, z, z, i, 0.75, night * 0.85 * Math.sin(Math.PI * ph));
    }
    U.end(T);
    O.end(T);

    // the dark, and its lights
    const L = lookOf('dark');
    const lights = L.u.uL as Float32Array;
    lights.fill(0);
    let n = 0;
    const light = (p: P, rad: number, a: number) => {
      if (a <= 0.01 || n >= DARK_N) return;
      const q = scr(p);
      lights.set([q.x, q.y, rad * cam.zoom, a], n++ * 4);
    };
    if (run && t < b.STAND) light({ x: g.runFrom.x + (g.runTo.x - g.runFrom.x) * inK, y: g.runFrom.y - 30 }, W * 0.42, 0.55 * seg(t, b.RUN, b.RUN + 100) * (1 - seg(t, b.LEAP, b.STAND)));
    if (here) light({ x: g.feet.x, y: g.feet.y - g.size * 0.15 }, g.size * 0.85, 0.34 * stood + 0.3 * gather);
    // (the track's own glow, a pool at either end of it)
    const track = behind ? 0 : seg(t, b.LEAP, b.STAND);
    light({ x: (g.runFrom.x + g.mid.x) / 2, y: g.runFrom.y }, W * 0.36, 0.26 * track * (1 - seg(t, b.HIT, b.HIT + 200)));
    if (t >= b.LOOSE) light({ x: mouth.x + (aim.x - mouth.x) * r.head, y: mouth.y + (aim.y - mouth.y) * r.head }, W * 0.6, 0.6 * seg(t, b.LOOSE, b.HIT));
    const near = e.foes.map((fo, i) => ({ fo, ms: t - b.HIT - this.due[i] })).filter((x) => x.ms >= 0).slice(0, DARK_N - n);
    for (const { fo, ms } of near) light({ x: fo.at.x, y: fo.at.y - 14 * kk }, 120 * kk, 0.75 * seg(ms, 0, 100));
    L.u.uDark = night * (still ? 0.86 : 1);
    (L.u.uScreen as Float32Array).set([W, H]);
    L.u.uFoot = 1;
    // (it lies on the screen, whatever the camera does)
    this.dark.position.set(-cam.tx / cam.zoom, -cam.ty / cam.zoom);
    this.dark.scale.set(W / cam.zoom, H / cam.zoom);
    this.dark.visible = night > 0.003 && !(behind && t > GLASS.LIT);

    // the numbers: up with a snap, held to be read, gone before the light is
    const read = Math.min(1500, b.LIGHT - b.HIT - 100);
    for (const q of this.nums) {
      const ms = t - q.at;
      q.t.visible = ms >= 0 && ms < read && leaving < 1;
      if (!q.t.visible) continue;
      const pop = still ? 1 : 1 + 0.55 * (1 - easeOut(seg(ms, 0, 160)));
      q.t.scale.set((0.5 * pop) / Math.sqrt(cam.zoom));
      q.t.position.set(q.x, q.y - 16 * easeOut(seg(ms, 0, 700)));
      q.t.alpha = 1 - seg(ms, read - 300, read);
    }

    if (this.glass) {
      this.once('glass', t >= 200);
      this.once('loom', t >= 760);
      this.once('break', t >= b.LEAP);
    }
    this.once('run', run && t >= b.RUN);
    this.once('leap', t >= b.LEAP);
    this.once('land', t >= b.STAND - 40);
    this.once('breath', t >= b.GATHER);
    this.once('loose', t >= b.LOOSE - 20);
    this.once('hit', t >= b.HIT);
    this.once('away', t >= b.AWAY + 150 && !leaving);
    if (t > b.END + 2700) this.done = true;
  }

  /** Take it all away: the stage and every fighter as they were. */
  drop(): void {
    if (this.root.destroyed) return;
    for (const id of this.posed) this.e.pose(id, null);
    this.e.stage.scale.set(1);
    this.e.stage.position.set(0, 0);
    for (const m of [this.dark, this.hound, this.jet, this.under.mesh, this.over.mesh]) {
      // (the shaders are kept for the next call; the shapes go)
      const geo = m.geometry;
      m.destroy();
      geo.destroy(true);
    }
    this.glass?.destroy();
    this.e.board.renderable = true;
    this.root.destroy({ children: true });
    this.done = true;
  }
}
