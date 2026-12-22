// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): the stained-glass window an Eidolon comes through, drawn live: panes with leading between
// them (the shadow films' coal glass: `tools/eidolon-shadow/gl.js`), each pane a shape of its own, so the window breaks along its own lead and
// every shard is still glass. One mesh drawn twice: the panes, and over whatever stands behind them (its black shape) the leading alone.
// The panes are laid out in `eidolonRestageRules.ts` (`panesOf`); nothing here is a file.
import { Geometry, Mesh, Shader } from 'pixi.js';
import type { P, Pane } from '../eidolonRestageRules';

const VERT = `#version 300 es
in vec2 aPosition; in vec2 aMid; in vec4 aPane; out vec2 vG; out vec3 vP; out float vA; out float vLift;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
uniform float uBreak; uniform vec2 uAt; uniform float uReach;
void main(){
  vG = aPosition; vP = aPane.xyz;
  // (each shard goes when the break has run out to it: away from where he came through, at us, turning, and down)
  vec2 out2 = aMid - uAt; float far = length(out2)/uReach; float t = max(0.0, uBreak - far*0.16 - 0.03*aPane.z);
  vec2 dir = normalize(out2 + vec2(0.01, -0.02)); float spin = (aPane.y - 0.5)*7.0*t; float c = cos(spin), s = sin(spin);
  float tilt = cos((2.0 + 5.0*aPane.z)*t); float grow = 1.0 + 2.6*t*(0.4 + aPane.w);
  vec2 d = (aPosition - aMid)*vec2(mix(1.0, tilt, min(1.0, t*6.0)), 1.0); d = vec2(c*d.x - s*d.y, s*d.x + c*d.y)*grow;
  vec2 p = aMid + d + dir*uReach*t*(0.95 + 1.5*aPane.w)*(1.35 - 0.6*min(1.0, far)) + vec2(0.0, uReach*1.25*t*t);
  vA = 1.0 - smoothstep(0.34, 0.62, t); vLift = min(1.0, t*7.0)*abs(tilt);
  gl_Position = vec4((uProjectionMatrix*uWorldTransformMatrix*uTransformMatrix*vec3(p, 1.0)).xy, 0.0, 1.0);
}`;
const FRAG = `#version 300 es
precision highp float; in vec2 vG; in vec3 vP; in float vA; in float vLift; out vec4 o;
uniform float uT, uLit, uShow, uMode, uCell, uMolten; uniform vec4 uL1, uL2;
float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
void main(){
  float bd = vP.x, r1 = vP.y, r2 = vP.z;
  float A = vA*uShow;
  // (the leading's own pass has nothing to say in the middle of a pane)
  if(uMode > 0.5 && vP.x > 13.0){ o = vec4(0.0); return; }
  vec3 hue = r1 < 0.36 ? vec3(0.95,0.30,0.07) : r1 < 0.66 ? vec3(0.78,0.13,0.06) : r1 < 0.88 ? vec3(1.0,0.56,0.13) : vec3(0.42,0.07,0.10);
  float d1 = length(vG-uL1.xy)/uL1.z, d2 = length(vG-uL2.xy)/uL2.z;
  float L = 0.10 + uL1.w*(1.0/(1.0+d1*d1*1.6) + 0.55*exp(-d1*d1*5.0)) + uL2.w*(1.0/(1.0+d2*d2*1.6) + 0.5*exp(-d2*d2*5.0)); L *= uLit;
  float smoke = (0.66 + 0.40*vn(vG*0.055 + r1*31.0) + 0.14*vn(vG*0.7))*mix(0.60,1.0,smoothstep(0.0,uCell*0.26,bd));
  vec3 c = hue*(0.45 + 0.75*r2)*smoke*L;
  float flow = 0.60 + 0.80*vn(vG*0.022 + vec2(uT*0.5,-uT*0.7));
  float w = 1.25 + 0.8*vn(vG*0.05 + 9.0); float hot = uMolten*flow*(0.30 + 0.85*L)*uLit;
  float line = smoothstep(w + 0.9, w*0.35, bd); vec3 lead = mix(vec3(0.75,0.10,0.02), vec3(1.0,0.74,0.30), clamp(hot*0.75,0.0,1.0))*hot*1.15;
  vec3 spill = vec3(1.0,0.24,0.04)*exp(-bd/(w*3.0))*hot*0.30;
  if(uMode < 0.5){ c = c*smoothstep(w*0.4,w*1.9,bd) + line*lead + spill; c += vLift*vec3(1.0,0.78,0.5)*(0.10 + 0.5*line); c = c/(1.0+0.22*c); o = vec4(min(c,1.0)*A, A); }
  // (the leading alone, over the shape behind: its lines, their heat, and the least of the panes' own colour)
  else { vec3 k = line*lead + spill*0.8 + hue*0.035*L; float a = line; o = vec4(min(k,1.0)*A, a*A); }
}`;

type U = Record<string, number | Float32Array>;
const f = (value = 0) => ({ value, type: 'f32' });
const v = (n: number) => ({ value: new Float32Array(n), type: `vec${n}<f32>` });
const make = (mode: number): Shader => Shader.from({
  gl: { vertex: VERT, fragment: FRAG },
  resources: { own: { uT: f(), uLit: f(), uShow: f(), uMode: f(mode), uCell: f(60), uMolten: f(1), uBreak: f(), uReach: f(400), uAt: v(2), uL1: v(4), uL2: v(4) } as never },
});
let SHADERS: Shader[] | null = null;
/** Its two shaders, made once (`warmRestage`). */
const shaders = (): Shader[] => (SHADERS ??= [make(0), make(1)]);

export class GlassWindow {
  readonly panes: Mesh<Geometry, Shader>;
  readonly lead: Mesh<Geometry, Shader>;
  private geo: Geometry;
  constructor(panes: readonly Pane[], cell: number) {
    const data: number[] = [];
    for (const p of panes) {
      const n = p.at.length;
      for (let i = 0; i < n; i++) {
        const a = p.at[i], b = p.at[(i + 1) % n];
        const e = Math.hypot(b.x - a.x, b.y - a.y) || 1;
        // (how far a point is from the leading: nothing along the edge, this much at the pane's middle, even between)
        const far = Math.abs((b.x - a.x) * (a.y - p.mid.y) - (a.x - p.mid.x) * (b.y - a.y)) / e;
        for (const [q, d] of [[p.mid, far], [a, 0], [b, 0]] as const) data.push(q.x, q.y, p.mid.x, p.mid.y, d, p.r[0], p.r[1], p.r[2]);
      }
    }
    const arr = new Float32Array(data);
    const at = (format: string, offset: number) => ({ buffer: arr, format: format as 'float32x2', stride: 32, offset });
    this.geo = new Geometry({ attributes: { aPosition: at('float32x2', 0), aMid: at('float32x2', 8), aPane: at('float32x4', 16) } });
    const [a, b] = shaders();
    this.panes = new Mesh<Geometry, Shader>({ geometry: this.geo, shader: a });
    this.lead = new Mesh<Geometry, Shader>({ geometry: this.geo, shader: b });
    for (const s of [a, b]) (s.resources.own as { uniforms: U }).uniforms.uCell = cell;
  }
  /** `lit` how much light is behind it, two lights (x, y, radius, strength), `broken` seconds since it broke from `at`. */
  set(t: number, lit: number, l1: readonly number[], l2: readonly number[], broken: number, at: P, reach: number): void {
    for (const s of shaders()) {
      const u = (s.resources.own as { uniforms: U }).uniforms;
      u.uT = t;
      u.uLit = lit;
      // (the board dims into it; it is all there well before its light is)
      u.uShow = broken > 0 ? 1 : Math.min(1, lit * 2.2);
      u.uBreak = broken;
      u.uReach = reach;
      (u.uAt as Float32Array).set([at.x, at.y]);
      (u.uL1 as Float32Array).set(l1);
      (u.uL2 as Float32Array).set(l2);
    }
  }
  destroy(): void {
    this.panes.destroy();
    this.lead.destroy();
    this.geo.destroy(true);
  }
}
