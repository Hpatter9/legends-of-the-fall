// SHADOW-SCENES (docs/notes/shadow-scenes.md): what draws the live shadow play, on a small WebGL canvas of its own. After the films' own shaders
// (docs/notes/shadow-play.md), made cheap enough for a phone: a window's leading and its panes' colours are worked out ONCE a land and kept as two
// pictures (`bake`), and each frame only lights them; a figure's outline is made ONCE from its sheet or painting, as a soft field cut
// to a hard edge as it is drawn (`paper`), so it is sharp at any size and one frame of a walk melts into the next. Everything is
// measured in scene px: 720 across, y down.

import type { LandLook } from './shadowRules';

export const SCENE_W = 720;

const VERT = `#version 300 es
void main(){ vec2 p = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1)); gl_Position = vec4(p*2.0 - 1.0, 0.0, 1.0); }`;
/** The per-frame shaders' noise, read from a small picture made once rather than worked out at every point. */
const NOISE = `uniform sampler2D uNoise; float nz(vec2 p){ return texture(uNoise, p/64.0).r; }`;
const HEAD = `#version 300 es
precision highp float;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
`;

/** The window, worked out once: each pane's colour (the land's painting at its middle) times its grain, and the lead round it; and each pane's
 *  own middle and two numbers of its own. */
const BAKE = `${HEAD}
uniform sampler2D uLand; uniform vec2 uSize; uniform float uPx, uPat, uCell, uLead, uWarp, uMix; uniform vec2 uK, uMid; uniform vec3 uP0, uP1, uP2;
layout(location=0) out vec4 o1; layout(location=1) out vec4 o2;
vec3 voro(vec2 x, out vec2 id){
  vec2 n = floor(x), f = fract(x); vec2 mg, mr; float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 r = g + 0.5 + 0.43*(h2(n+g)*2.0-1.0) - f; float d = dot(r,r); if(d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j); vec2 r = g + 0.5 + 0.43*(h2(n+g)*2.0-1.0) - f; if(dot(mr-r, mr-r) > 0.00001) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  id = n + mg; return vec3(x + mr, md); }
void panes(vec2 g, out vec2 id, out vec2 cw, out float bd){
  int pat = int(uPat + 0.5);
  if(pat == 1){ vec2 q = vec2(g.x*uK.x + g.y*uK.y, g.x*uK.x - g.y*uK.y)*0.7071/uCell; id = floor(q); vec2 f = fract(q) - 0.5; bd = (0.5 - max(abs(f.x), abs(f.y)))*uCell; vec2 c = (id + 0.5)*uCell/0.7071*0.5; cw = vec2(c.x + c.y, c.x - c.y)/uK; }
  else if(pat == 2){ vec2 s = uCell/uK; float row = floor(g.y/s.y); float w = s.x*(0.75 + 0.5*h1(vec2(row, 3.0))); float x = g.x/w + 0.5*mod(row, 2.0) + h1(vec2(row, 9.0)); id = vec2(floor(x), row); vec2 f = vec2(fract(x), fract(g.y/s.y)); bd = min(min(f.x, 1.0-f.x)*w, min(f.y, 1.0-f.y)*s.y); cw = g + vec2((0.5 - f.x)*w, (0.5 - f.y)*s.y); }
  else if(pat == 3){ float r = uCell, hh = r*0.5, rw = floor(g.y/hh); id = vec2(0.0); cw = g; bd = 0.0;
    for(int j=2;j>=-1;j--){ float row = rw - float(j) + 1.0; float off = mod(row, 2.0)*r; float cx = (floor((g.x - off)/(2.0*r)) + 0.5)*2.0*r + off; vec2 c = vec2(cx, row*hh); float d = length(g - c); if(d < r && g.y > c.y - r){ id = vec2(floor(cx/r), row); cw = c + vec2(0.0, r*0.7); bd = r - d; break; } } }
  else if(pat == 4){ vec2 s = vec2(1.0, 1.7320508); vec2 q = g*uK/uCell; vec4 hc = floor(vec4(q, q - vec2(0.5, 1.0))/s.xyxy) + 0.5; vec4 h = vec4(q - hc.xy*s, q - (hc.zw + 0.5)*s); vec2 f; if(dot(h.xy,h.xy) < dot(h.zw,h.zw)){ f = h.xy; id = hc.xy; } else { f = h.zw; id = hc.zw + 0.5; } vec2 a = abs(f); bd = (0.5 - max(dot(a, s*0.5), a.x))*uCell; cw = (q - f)*uCell/uK; }
  else if(pat == 5){ vec2 q = g - uMid; float r = length(q), a = atan(q.y, q.x)/6.28318 + 0.5; float ring = floor(r/uCell); float n = max(6.0, 6.0*pow(2.0, floor(log2(max(ring, 1.0)) + 0.5))); float x = a*n + 0.5*mod(ring, 2.0); id = vec2(floor(x), ring); float fx = fract(x), fr = fract(r/uCell); bd = min(min(fx, 1.0-fx)/n*6.28318*r, min(fr, 1.0-fr)*uCell); float am = ((floor(x) + 0.5 - 0.5*mod(ring, 2.0))/n - 0.5)*6.28318; cw = uMid + (ring + 0.5)*uCell*vec2(cos(am), sin(am)); }
  else if(pat == 6){ vec2 q = g/uCell; id = floor(q); vec2 f = fract(q); float e = min(min(f.x + 0.35*step(0.52, h1(id*1.7)), 1.0 - f.x + 0.35*step(0.52, h1((id + vec2(1,0))*1.7))), min(f.y + 0.35*step(0.48, h1(id*2.3 + 5.0)), 1.0 - f.y + 0.35*step(0.48, h1((id + vec2(0,1))*2.3 + 5.0)))); bd = e*uCell; cw = (id + 0.5)*uCell; }
  else { vec3 v = voro(g*uK/uCell, id); cw = v.xy*uCell/uK; bd = v.z*uCell; } }
void main(){
  vec2 g = gl_FragCoord.xy*uPx, gw = g; if(uWarp > 0.0) gw += uWarp*(vec2(fbm(g*vec2(0.006, 0.003)), fbm(g*0.005 + 9.0)) - 0.5)*vec2(1.6, 0.6);
  vec2 id, cw; float bd; panes(gw, id, cw, bd); float r1 = h1(id+3.7), r2 = h1(id+11.3), r3 = h1(id+29.1);
  vec2 uv = clamp(cw/uSize, 0.01, 0.99); vec3 col = textureLod(uLand, uv, 0.0).rgb;
  float l = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(l), col, 1.7); col = max(col, 0.0)/max(max(col.r, max(col.g, col.b)), 0.17); col = pow(col, vec3(1.3))*mix(0.4, 1.0, smoothstep(0.02, 0.52, l));
  vec3 pal = r3 < 0.45 ? uP0 : r3 < 0.78 ? uP1 : uP2; col = mix(col, pal*pal, uMix)*(0.62 + 0.62*r1);
  float an = r2*6.283; vec2 sd = vec2(cos(an), sin(an)); float streak = vn(vec2(dot(g, sd)*0.05, dot(g, vec2(-sd.y, sd.x))*0.9) + id*7.0);
  float tex = 0.82 + 0.3*streak + 0.12*vn(g*0.6) - 0.25*smoothstep(0.74, 0.8, vn(g*0.35+id)); tex *= mix(0.6, 1.0, smoothstep(0.0, uCell*0.2, bd));
  o1 = vec4(col*tex*0.7, smoothstep(uLead, uLead + 1.5*uPx, bd)); o2 = vec4(clamp(cw/uSize*0.8 + 0.1, 0.0, 1.0), r1, r2); }`;

/** The window as it is lit now. */
const GLASS = `#version 300 es
precision highp float; ${NOISE}
uniform sampler2D uA, uB; uniform vec2 uView, uSize, uOff, uLight; uniform float uTime, uPx, uZoom, uReach, uPower, uGain, uReveal, uDead, uRing, uWhite, uDisc, uRays, uStill; uniform vec3 uCol, uFlash;
out vec4 o;
void main(){
  vec2 s = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y)*uPx; vec2 V = uView*uPx; vec2 p = (s - 0.5*V)/uZoom + 0.5*V + uOff; vec2 uv = p/uSize;
  vec4 a = texture(uA, uv), b = texture(uB, uv); vec2 cw = (b.xy - 0.1)/0.8*uSize; vec2 L = uLight; float r1 = b.z, r2 = b.w; vec3 pane = a.rgb/0.7;
  float d = length(p - L)/uReach, dc = length(cw - L); float alive = 1.0 - smoothstep(-30.0, 30.0, dc + (r2 - 0.5)*170.0 - uReveal);
  float dead = step(r1, uDead); float lit = alive*(1.0 - 0.93*dead); vec3 lamp = uCol*uPower*uGain;
  float sway = 1.0 + 0.10*sin(uTime*0.7 + r1*40.0)*(1.0 - uStill);
  vec3 c = pane*(vec3(0.13) + lamp/(1.0 + d*d*1.6))*lit*sway + pane*lamp*0.5*exp(-d*d*8.0)*lit + uCol*lamp*0.16*exp(-d*d*9.0)*lit;
  if(uRing >= 0.0){ float q = (dc - uRing)/90.0; c *= 1.0 + 2.4*exp(-q*q); }
  if(uDisc > 0.0){ float dd = uDisc - length(p - L); float lt = smoothstep(uDisc*0.4, uDisc*2.2, uReveal); c = mix(c, uCol*uCol*(0.95 + 0.25*r2)*(0.8 + 0.2*nz(p*0.05))*uGain*lt*1.25, smoothstep(-1.0, 1.0, dd)); a.a = mix(a.a, 1.0, smoothstep(5.0, 7.0, dd)); a.a *= smoothstep(3.0, 5.0, abs(dd)); }
  c *= mix(0.05, 1.0, a.a);
  // (the light spilling past the leads, and long rays from where it stands)
  vec3 bloom = textureLod(uA, uv, 5.0).rgb/0.7; vec2 an = (p - L)/max(length(p - L), 1.0); float ray = nz(an*7.0 + vec2(20.0, uTime*0.12))*nz(an*17.0 + vec2(60.0 - uTime*0.17, 7.0));
  float far = smoothstep(uReveal + 160.0, uReveal - 160.0, length(p - L)); c += bloom*lamp*(0.13 + uRays*ray*1.3)*far/(1.0 + d*d*0.9)*(1.0 - 0.6*uDead);
  c += uFlash*uWhite*(0.4 + 0.9*exp(-d*d));
  c = c/(1.0 + 0.22*c); c = pow(max(c, 0.0), vec3(0.92)); vec2 vq = s/V - 0.5; c *= 1.0 - 0.95*dot(vq, vq);
  c += (texture(uNoise, gl_FragCoord.xy/64.0 + fract(uTime*7.0)).r - 0.5)*0.016; o = vec4(c, 1.0); }`;

/** A sheet or a painting made into paper: how deep inside its outline each point is (softly), and where the paper is pierced. */
const PAPER = `${HEAD}
uniform sampler2D uT; uniform vec2 uStep, uOut, uMean, uTorn; uniform float uPierce, uOver, uBias; out vec4 o;
void main(){ vec2 uv = gl_FragCoord.xy/uOut; float s = 0.0, w = 0.0, l = 0.0;
  for(int j=-2;j<=2;j++) for(int i=-2;i<=2;i++){ vec4 t = texture(uT, uv + vec2(i,j)*uStep); float k = exp(-float(i*i + j*j)*0.42); s += k*smoothstep(0.25, 0.5, t.a); l += k*dot(t.rgb, vec3(0.3, 0.59, 0.11)); w += k; }
  s /= w; l /= w; float g = 0.0;
  if(uTorn.x + uTorn.y > 0.0){ float rag = (vn(uv*vec2(9.0, 26.0)) - 0.5)*0.07 + (vn(uv*vec2(30.0, 90.0)) - 0.5)*0.02; if(uTorn.x > 0.0) s *= smoothstep(-0.004, 0.004, uv.x - uTorn.x - rag); if(uTorn.y > 0.0) s *= smoothstep(-0.004, 0.004, uTorn.y - uv.x - rag); }
  if(uPierce > 0.0){ vec4 m = textureLod(uT, uv, uMean.x)*0.5 + textureLod(uT, uv, uMean.y)*0.5; float mean = dot(m.rgb, vec3(0.3, 0.59, 0.11))/max(m.a, 0.2); g = clamp(0.5 + (l - mean*uOver - uBias)*uPierce, 0.0, 1.0)*smoothstep(0.86, 1.0, s); }
  o = vec4(s, g, 0.0, 1.0); }`;
/** How a sheet or a painting is made into paper. */
export interface Cut {
  /** The size it is made at (px), and the softening, in the picture's own px. */
  w: number;
  h: number;
  blur: number;
  /** Where the paper is cut through: how sharply (0 not at all), at what is lighter than its surroundings by `over` and `bias`, the surroundings
   *  being as wide as `near` and `far` (px of the picture). */
  pierce: number;
  near?: number;
  far?: number;
  over?: number;
  bias?: number;
  /** Where its left and right sides are torn, for a painting cut off straight there (shares across; 0 not). */
  torn?: readonly [number, number];
}

const FIG_VERT = `#version 300 es
uniform vec2 uV; uniform vec4 uBox, uBend; uniform float uFlip; out vec2 q; out vec2 sp;
void main(){ float v = float(gl_VertexID >> 1)/16.0; float u = float(gl_VertexID & 1); q = vec2(u, v); float up = 1.0 - v;
  vec2 p = vec2((u - 0.5)*uBox.z*uFlip, -up*uBox.w); p.x += uBend.x*uBox.w*up*up; float c = cos(uBend.y*up), s = sin(uBend.y*up); p = vec2(c*p.x - s*p.y, s*p.x + c*p.y);
  p += uBox.xy; sp = p; gl_Position = vec4(p.x/uV.x*2.0 - 1.0, 1.0 - p.y/uV.y*2.0, 0.0, 1.0); }`;
/** A figure: black paper, one frame melting into the next, its edge lit on the side the light is. */
const FIG = `#version 300 es
precision highp float; uniform sampler2D uT, uGlass; uniform vec2 uSize; uniform vec4 uA, uB; uniform float uU, uReach, uGain, uPierce, uFlip; uniform vec3 uInk, uCol; uniform vec2 uLight; in vec2 q; in vec2 sp; out vec4 o;
void main(){ vec4 a = texture(uT, uA.xy + q*uA.zw), b = texture(uT, uB.xy + q*uB.zw); vec2 m = mix(a, b, uU).rg; float w = max(fwidth(m.r), max(0.004, uU*(1.0 - uU)*0.9)); float al = smoothstep(0.5 - w, 0.5 + w, m.r); if(al < 0.004) discard;
  vec2 L = uLight - sp; float d = length(L)/uReach; vec2 gr = vec2(dFdx(m.r), -dFdy(m.r)); float edge = mix(smoothstep(0.97, 0.6, a.r)*step(0.3, a.r), smoothstep(0.97, 0.6, b.r)*step(0.3, b.r), uU); float side = clamp(dot(normalize(gr + 1e-5), -normalize(L))*0.8 + 0.35, 0.0, 1.0);
  vec3 lamp = uCol*uGain/(1.0 + d*d*1.4); vec3 c = uInk + lamp*edge*side*0.55;
  if(uPierce > 0.0){ float cut = smoothstep(0.58, 0.72, m.g)*uPierce; vec3 g = textureLod(uGlass, (sp + 60.0)/uSize, 4.0).rgb; c += (g*1.15 + uCol*0.10)*lamp*cut*(0.7 + 0.3*clamp(uGain, 0.0, 1.0)); }
  o = vec4(c*al, al); }`;

const LAYER = `#version 300 es
precision highp float; uniform sampler2D uT; uniform vec2 uView, uSize, uOff; uniform float uPx, uZoom, uFade, uReach, uGain; uniform vec3 uInk, uCol; uniform vec2 uLight; out vec4 o;
void main(){ vec2 s = vec2(gl_FragCoord.x, uView.y - gl_FragCoord.y)*uPx; vec2 V = uView*uPx; vec2 p = (s - 0.5*V)/uZoom + 0.5*V + uOff; float a = texture(uT, p/uSize).a; float d = length(s - uLight)/uReach;
  float down = smoothstep(uFade, uFade + 170.0, s.y); o = vec4((uInk + uCol*uGain/(1.0 + d*d*2.0))*(1.0 - down)*a, a); }`;

const SPECK_VERT = `#version 300 es
precision highp float; uniform vec2 uV; uniform float uTime, uKind, uDot; out float a; out float k;
float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float i = float(gl_VertexID) + 1.0; float r1 = h(i), r2 = h(i+70.3), r3 = h(i+140.7), r4 = h(i+211.1), near = pow(r4, 3.0); vec2 v; float sz = 3.0 + 6.0*near; a = 0.4 + 0.5*r3; k = uKind;
  if(uKind < 0.5){ v = vec2(20.0 + 30.0*r3, -(60.0 + 120.0*r2)); a *= 0.55 + 0.45*sin(uTime*7.0 + i*3.0); }
  else if(uKind < 1.5){ v = vec2(-26.0 - 40.0*r3, 60.0 + 90.0*r2 + 90.0*near); sz *= 1.25; }
  else if(uKind < 2.5){ v = vec2(-60.0, 1300.0 + 500.0*r2); sz = 46.0 + 30.0*near; a *= 0.45; }
  else if(uKind < 3.5){ v = vec2(8.0*(r3 - 0.5), -8.0*r2); a *= pow(0.5 + 0.5*sin(uTime*(0.8 + r3) + i), 2.0); }
  else if(uKind < 4.5){ v = vec2(-70.0 - 50.0*r3, 70.0 + 60.0*r2); sz *= 2.0; }
  else { v = vec2(-160.0 - 200.0*r3, 14.0); a *= 0.5; }
  vec2 m = uV + 80.0; vec2 p = mod(vec2(r1, r2)*m + v*uTime + vec2(26.0*sin(uTime*(0.6 + r3) + i), 0.0), m) - 40.0; gl_Position = vec4(p.x/uV.x*2.0 - 1.0, 1.0 - p.y/uV.y*2.0, 0.0, 1.0); gl_PointSize = sz*uDot; }`;
const SPECK = `#version 300 es
precision highp float; uniform vec3 uCol; uniform float uSolid; in float a; in float k; out vec4 o;
void main(){ vec2 d = gl_PointCoord - 0.5; float m; if(k > 1.5 && k < 2.5) m = smoothstep(0.035, 0.0, abs(d.x + d.y*0.05))*smoothstep(0.5, 0.1, abs(d.y)); else if(k > 3.5 && k < 4.5) m = smoothstep(0.42, 0.34, length(d*vec2(1.0, 2.3) + 0.12*d.yx)); else m = smoothstep(0.5, 0.06, length(d)); m *= a; o = vec4(uCol*m, m*uSolid); }`;

const GLOW_VERT = `#version 300 es
uniform vec2 uV; uniform vec4 uAt; out vec2 q; void main(){ vec2 u = vec2(float(gl_VertexID & 1), float(gl_VertexID >> 1))*2.0 - 1.0; q = u; vec2 p = uAt.xy + u*uAt.zw; gl_Position = vec4(p.x/uV.x*2.0 - 1.0, 1.0 - p.y/uV.y*2.0, 0.0, 1.0); }`;
/** An eye (a slit, burning), or a plain light. */
const GLOW = `#version 300 es
precision highp float; uniform vec3 uCol; uniform float uSlit; in vec2 q; out vec4 o; void main(){ float d = length(q); float g = exp(-d*d*5.0) - 0.0067; float core = uSlit > 0.5 ? smoothstep(0.30, 0.16, length(q*vec2(1.0, 2.4))) : 0.0; o = vec4(uCol*(g*0.75 + core*1.2) + core*0.5, 0.0); }`;

/** How much of a figure is cut in one go (px). */
const BAND = 130_000;

type Val = number | readonly number[] | WebGLTexture;
/** A window's kept pictures. */
export interface Window {
  a: WebGLTexture;
  b: WebGLTexture;
  w: number;
  h: number;
}
/** The glass is a little larger than the picture all round, for the camera to slide over it. */
export const MARGIN = 60;

export class ShadowGl {
  private readonly gl: WebGL2RenderingContext;
  private readonly begun = new Map<string, WebGLProgram>();
  private soon: { COMPLETION_STATUS_KHR: number } | null = null;
  private readonly progs = new Map<string, { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> }>();
  private cur: { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> } | null = null;
  /** The canvas's px, the scene's height, and scene px to a canvas px. */
  w = 0;
  h = 0;
  sh = 0;
  px = 1;
  /** Where the figures end: none is drawn below it. */
  private foot = 0;
  private noise: WebGLTexture | null = null;
  /** Bytes held in textures now, and the most there have been. */
  bytes = 0;
  most = 0;
  private readonly sizes = new Map<WebGLTexture, number>();
  private readonly tops = new Map<WebGLTexture, number>();

  private constructor(readonly canvas: HTMLCanvasElement, gl: WebGL2RenderingContext) {
    this.gl = gl;
    gl.bindVertexArray(gl.createVertexArray());
    gl.disable(gl.DEPTH_TEST);
  }

  /** The renderer on a canvas, or null where the phone has no WebGL 2. */
  static on(canvas: HTMLCanvasElement): ShadowGl | null {
    const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: 'low-power' });
    return gl ? new ShadowGl(canvas, gl) : null;
  }

  size(w: number, h: number): void {
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
    this.w = w;
    this.h = h;
    this.px = SCENE_W / w;
    // (the scene keeps the height it was made for, whatever size it is drawn at)
    this.sh ||= h * this.px;
  }

  /** Every shader set compiling at once, on the phone's own time (`KHR_parallel_shader_compile`), before the first is asked for. */
  compile(): void {
    this.soon = this.gl.getExtension('KHR_parallel_shader_compile');
    for (const name of Object.keys(PROGRAMS) as (keyof typeof PROGRAMS)[]) this.begun.set(name, this.link(name));
  }
  /** Whether a shader is done (where the phone cannot say, it is waited for as it is first used): what is drawn with it waits, not the page. */
  can(name: keyof typeof PROGRAMS): boolean {
    if (this.progs.has(name) || !this.soon) return true;
    return this.gl.isContextLost() || this.gl.getProgramParameter(this.begun.get(name)!, this.soon.COMPLETION_STATUS_KHR) === true;
  }

  private prog(name: keyof typeof PROGRAMS): { p: WebGLProgram; at: Map<string, WebGLUniformLocation | null> } {
    let it = this.progs.get(name);
    if (it) return it;
    const gl = this.gl;
    const p = this.begun.get(name) ?? this.link(name);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(`shadow ${name}: ${gl.getAttachedShaders(p)?.map((s) => gl.getShaderInfoLog(s)).join(' ')}`);
    it = { p, at: new Map() };
    this.progs.set(name, it);
    return it;
  }

  private link(name: keyof typeof PROGRAMS): WebGLProgram {
    const gl = this.gl;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, PROGRAMS[name][0]], [gl.FRAGMENT_SHADER, PROGRAMS[name][1]]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      gl.deleteShader(s);
    }
    gl.linkProgram(p);
    return p;
  }

  private use(name: keyof typeof PROGRAMS, u: Record<string, Val>): void {
    const gl = this.gl;
    const it = this.prog(name);
    if (this.cur !== it) gl.useProgram(it.p);
    this.cur = it;
    let unit = 0;
    for (const k in u) {
      if (!it.at.has(k)) it.at.set(k, gl.getUniformLocation(it.p, k));
      const at = it.at.get(k) ?? null;
      const v = u[k];
      if (typeof v === 'number') gl.uniform1f(at, v);
      else if (Array.isArray(v)) {
        if (v.length === 2) gl.uniform2f(at, v[0], v[1]);
        else if (v.length === 3) gl.uniform3f(at, v[0], v[1], v[2]);
        else gl.uniform4f(at, v[0], v[1], v[2], v[3]);
      } else {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, v as WebGLTexture);
        gl.uniform1i(at, unit++);
      }
    }
  }

  private texture(min: number, mag: number): WebGLTexture {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, min);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, mag);
    return t;
  }
  private note(t: WebGLTexture, bytes: number): WebGLTexture {
    this.sizes.set(t, bytes);
    this.bytes += bytes;
    this.most = Math.max(this.most, this.bytes);
    return t;
  }
  free(t: WebGLTexture | undefined): void {
    if (!t) return;
    this.bytes -= this.sizes.get(t) ?? 0;
    this.sizes.delete(t);
    this.gl.deleteTexture(t);
  }

  /** A drawn layer (only its shape is kept: a byte a pixel). */
  shape(cv: HTMLCanvasElement): WebGLTexture {
    const gl = this.gl;
    // (where it starts, from the top: nothing above is drawn)
    const tiny = document.createElement('canvas');
    tiny.width = 16;
    tiny.height = 64;
    const g = tiny.getContext('2d', { willReadFrequently: true })!;
    g.drawImage(cv, 0, 0, 16, 64);
    const d = g.getImageData(0, 0, 16, 64).data;
    let first = 0;
    while (first < d.length && d[first + 3] < 2) first += 4;
    const t = this.texture(gl.LINEAR, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.ALPHA, gl.ALPHA, gl.UNSIGNED_BYTE, cv);
    this.tops.set(t, Math.max(0, Math.floor(first / 64) - 2) / 64);
    return this.note(t, cv.width * cv.height);
  }

  private into(texs: WebGLTexture[], w: number, h: number, draw: () => void): void {
    const gl = this.gl;
    const f = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    texs.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0));
    gl.drawBuffers(texs.map((_, i) => gl.COLOR_ATTACHMENT0 + i));
    gl.viewport(0, 0, w, h);
    gl.disable(gl.BLEND);
    draw();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(f);
  }

  /** A sheet's or a painting's paper outlines, drawn up to size by the graphics card, and where the light comes through them: a band of it at a
   *  time, `rest` waited for between two, so that no frame of the film waits for a whole figure. */
  async paper(pic: HTMLCanvasElement | ImageBitmap, c: Cut, rest: () => Promise<void>): Promise<WebGLTexture> {
    const gl = this.gl;
    const src = this.texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, pic);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (c.pierce) gl.generateMipmap(gl.TEXTURE_2D);
    else gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    this.note(src, pic.width * pic.height * 5.3);
    const step = [c.blur / pic.width, c.blur / pic.height];
    const [w, h] = [Math.round(c.w), Math.round(c.h)];
    const t = this.texture(gl.LINEAR, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 1, c.pierce ? gl.RG8 : gl.R8, w, h);
    this.note(t, w * h * (c.pierce ? 2 : 1));
    const rows = Math.max(16, Math.ceil(BAND / w));
    for (let y = 0; y < h; y += rows) {
      await rest();
      if (gl.isContextLost() || !this.sizes.has(t)) return t;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(0, y, w, rows);
      this.into([t], w, h, () => {
        this.use('paper', { uT: src, uOut: [w, h], uStep: step, uPierce: c.pierce, uMean: [Math.log2(Math.max(1, c.near ?? 1)), Math.log2(Math.max(1, c.far ?? 1))], uOver: c.over ?? 1.1, uBias: c.bias ?? 0.04, uTorn: c.torn ?? [0, 0] });
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      });
      gl.disable(gl.SCISSOR_TEST);
    }
    this.free(src);
    return t;
  }

  /** A land's window, from its painting (small) and its look. */
  bake(land: HTMLCanvasElement | ImageBitmap, look: LandLook): Window {
    const gl = this.gl;
    const src = this.texture(gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, land);
    gl.generateMipmap(gl.TEXTURE_2D);
    const W = SCENE_W + MARGIN * 2;
    const H = this.sh + MARGIN * 2;
    const w = Math.round(W / this.px);
    const h = Math.round(H / this.px);
    const a = this.texture(gl.LINEAR_MIPMAP_NEAREST, gl.LINEAR);
    gl.texStorage2D(gl.TEXTURE_2D, 7, gl.RGBA8, w, h);
    const b = this.texture(gl.NEAREST, gl.NEAREST);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA8, w, h);
    this.into([a, b], w, h, () => {
      this.use('bake', {
        uLand: src, uSize: [W, H], uPx: this.px, uPat: look.pat, uCell: look.cell, uLead: look.lead, uWarp: look.warp ?? 0, uMix: look.mix, uK: look.k,
        uMid: [look.light[0] * SCENE_W + MARGIN, look.light[1] * this.sh + MARGIN], uP0: look.pal[0], uP1: look.pal[1], uP2: look.pal[2],
      });
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    });
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, a);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.deleteTexture(src);
    this.note(a, w * h * 4 * 1.33);
    this.note(b, w * h * 4);
    return { a, b, w: W, h: H };
  }

  private speckle(): WebGLTexture {
    const gl = this.gl;
    const d = new Uint8Array(64 * 64);
    let s = 7;
    for (let i = 0; i < d.length; i++) d[i] = (s = (s * 16807) % 2147483647) >> 8;
    gl.activeTexture(gl.TEXTURE3);
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 64, 64, 0, gl.RED, gl.UNSIGNED_BYTE, d);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    return this.note(t, d.length);
  }

  begin(): void {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
  }
  black(): void {
    this.gl.clearColor(0, 0, 0, 1);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }
  /** `down`: how far down the picture it is seen (scene px); below is the ground, which is black. */
  glass(win: Window, down: number, u: Record<string, Val>): void {
    const gl = this.gl;
    this.foot = down;
    this.band(0, down);
    gl.disable(gl.BLEND);
    this.use('glass', { uA: win.a, uB: win.b, uNoise: (this.noise ??= this.speckle()), uView: [this.w, this.h], uSize: [win.w, win.h], uPx: this.px, ...u });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST);
    gl.enable(gl.BLEND);
  }
  /** Only this much of the picture drawn, from `top` to `foot` (scene px down it). */
  private band(top: number, foot: number): void {
    const gl = this.gl;
    const a = Math.max(0, Math.floor(this.h - foot / this.px));
    gl.enable(gl.SCISSOR_TEST);
    gl.scissor(0, a, this.w, Math.max(0, Math.ceil(this.h - Math.max(0, top) / this.px) - a));
  }
  layer(t: WebGLTexture, foot: number, u: Record<string, Val>): void {
    if (!this.can('layer')) return;
    const gl = this.gl;
    this.band((this.tops.get(t) ?? 0) * (this.sh + MARGIN * 2) - MARGIN * 2.4, foot);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.use('layer', { uT: t, uView: [this.w, this.h], uSize: [SCENE_W + MARGIN * 2, this.sh + MARGIN * 2], uPx: this.px, ...u });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    gl.disable(gl.SCISSOR_TEST);
  }
  figure(t: WebGLTexture, win: Window, u: Record<string, Val>): void {
    if (!this.can('fig')) return;
    const gl = this.gl;
    this.band(0, this.foot);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.use('fig', { uT: t, uGlass: win.a, uSize: [win.w, win.h], uV: [SCENE_W, this.sh], ...u });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 34);
    gl.disable(gl.SCISSOR_TEST);
  }
  /** Specks in the air: embers 0, snow 1, rain 2, motes 3, leaves and ash 4, dust 5. */
  specks(n: number, kind: number, time: number, col: readonly number[], solid: number): void {
    if (!this.can('speck')) return;
    const gl = this.gl;
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    this.use('speck', { uV: [SCENE_W, this.sh], uTime: time, uKind: kind, uDot: 1 / this.px, uCol: col, uSolid: solid });
    gl.drawArrays(gl.POINTS, 0, n);
  }
  glow(x: number, y: number, rx: number, ry: number, col: readonly number[], slit: boolean): void {
    if (!this.can('glow')) return;
    const gl = this.gl;
    gl.blendFunc(gl.ONE, gl.ONE);
    this.use('glow', { uV: [SCENE_W, this.sh], uAt: [x, y, rx, ry], uCol: col, uSlit: slit ? 1 : 0 });
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }

  /** Everything let go, the graphics memory with it. */
  drop(): void {
    for (const t of [...this.sizes.keys()]) this.free(t);
    for (const p of [...this.begun.values(), ...[...this.progs.values()].map((it) => it.p)]) this.gl.deleteProgram(p);
    this.progs.clear();
    this.begun.clear();
    this.gl.getExtension('WEBGL_lose_context')?.loseContext();
    this.canvas.width = this.canvas.height = 1;
  }
}

const PROGRAMS = {
  bake: [VERT, BAKE],
  glass: [VERT, GLASS],
  paper: [VERT, PAPER],
  layer: [VERT, LAYER],
  fig: [FIG_VERT, FIG],
  speck: [SPECK_VERT, SPECK],
  glow: [GLOW_VERT, GLOW],
} as const;
