// EIDOLON-CALLS 3: Gorm himself, for his three attacks (docs/notes/eidolon-calls-3.md). Not a cut figure: a skeleton hung with great rocks, each one a solid with real
// faces, lit from behind by the window, with fire in the joints between them and moss, pines and ruins where the sky falls on him. It is drawn with its own depth and
// laid into the paper world as one more sheet of paper that has a little light on it (`Stage.lay`), so the camera can go round him, under him and up to his eyes.
// Nothing reads a clock. Lengths: he stands about ten high, his feet on y = 0, facing +z; a man is 0.06.
import { W, H, PI, rnd, lerp, sat } from './kit.js';

// ---- sums ----------------------------------------------------------------------------------------------------------------------------------
export const v = { add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len: (a) => Math.hypot(...a), norm: (a) => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mix: (a, b, k) => a.map((x, i) => lerp(x, b[i], k)) };
/** Matrices are 16 numbers, column by column. */
export const mul = (a, b) => { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
export const I = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const T = (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], S = (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1];
export const RX = (a) => { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; }, RY = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; }, RZ = (a) => { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; };
export const chain = (...m) => m.reduce(mul), pt = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
export const R3 = ([x, y, z]) => chain(RY(y), RX(x), RZ(z));
/** A frame at `at` whose -y goes along `down` and whose +z is as near `fwd` as it can be. */
export const along = (at, down, fwd) => { const y = v.norm(v.mul(down, -1)); let x = v.cross(y, fwd); if (v.len(x) < 1e-4) x = v.cross(y, [0.01, 0.3, 1]); x = v.norm(x); const z = v.cross(x, y); return [...x, 0, ...y, 0, ...z, 0, ...at, 1]; };
/** Two bones from `a` to `b`, of `l1` and `l2`, the joint between bent towards `pole`. Hands back the joint and where the end truly comes to. */
export function bones(a, b, l1, l2, pole) { let d = v.sub(b, a); const far = Math.min(v.len(d), (l1 + l2) * 0.999), n = v.norm(d); d = far; const c = (l1 * l1 + d * d - l2 * l2) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - c * c)); let p = v.sub(pole, v.mul(n, v.dot(pole, n))); p = v.norm(p); return [v.add(a, v.add(v.mul(n, c), v.mul(p, h))), v.add(a, v.mul(n, far))]; }

// ---- rocks ---------------------------------------------------------------------------------------------------------------------------------
/** A rock: what is left of a box when it has been struck by a good many planes. Its faces, each a fan about its middle, each point knowing how far it is from the
 *  face's edge (so the edges can be chipped and take the light). Within -1..1. */
function rock(seed, cuts, rough) {
  const planes = [[1, 0, 0, 1], [-1, 0, 0, 1], [0, 1, 0, 1], [0, -1, 0, 1], [0, 0, 1, 1], [0, 0, -1, 1]].map((p, i) => { const n = v.norm([p[0] + (rnd(seed * 9 + i) - 0.5) * rough, p[1] + (rnd(seed * 9 + i + 20) - 0.5) * rough, p[2] + (rnd(seed * 9 + i + 40) - 0.5) * rough]); return [...n, 0.86 + 0.12 * rnd(seed * 9 + i + 60)]; });
  for (let i = 0; i < cuts; i++) { const y = 1 - 2 * (i + 0.5) / cuts, r = Math.sqrt(1 - y * y), a = i * 2.399 + rnd(seed) * 6; const n = v.norm([r * Math.cos(a) + (rnd(seed * 7 + i) - 0.5) * 0.7, y + (rnd(seed * 7 + i + 31) - 0.5) * 0.7, r * Math.sin(a) + (rnd(seed * 7 + i + 62) - 0.5) * 0.7]); planes.push([...n, 0.98 + 0.24 * rnd(seed * 7 + i + 93)]); }
  const out = [];
  planes.forEach((p, i) => { const n = [p[0], p[1], p[2]], u = v.norm(v.cross(n, Math.abs(n[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), w = v.cross(n, u), o = v.mul(n, p[3]); let f = [[-4, -4], [4, -4], [4, 4], [-4, 4]].map(([a, b]) => v.add(o, v.add(v.mul(u, a), v.mul(w, b))));
    planes.forEach((q, j) => { if (i === j || !f.length) return; const g = [], side = (x) => v.dot(x, q) - q[3]; f.forEach((a, k) => { const b = f[(k + 1) % f.length], sa = side(a), sb = side(b); if (sa <= 0) g.push(a); if (sa * sb < 0) g.push(v.mix(a, b, sa / (sa - sb))); }); f = g; });
    if (f.length < 3) return; const c = v.mul(f.reduce(v.add), 1 / f.length); f.forEach((a, k) => { const b = f[(k + 1) % f.length], e = v.sub(b, a), l = v.len(e); if (l < 1e-5) return; const d = v.len(v.cross(e, v.sub(c, a))) / l; out.push(...c, ...n, d, ...a, ...n, 0, ...b, ...n, 0); }); });
  return new Float32Array(out);
}
const KINDS = 14;

const VERT = `#version 300 es
precision highp float; in vec3 aP; in vec3 aN; in float aE; in mat4 iM; in vec4 iK; uniform mat4 uVP; out vec3 vW, vN, vL; out float vE; flat out vec4 vK; flat out vec3 vS;
void main(){ vec3 s = vec3(length(iM[0].xyz), length(iM[1].xyz), length(iM[2].xyz)); vec4 w = iM*vec4(aP, 1.0); vW = w.xyz; vN = mat3(iM)*(aN/(s*s)); vL = aP*s; vE = aE*min(s.x, min(s.y, s.z)); vK = iK; vS = s; gl_Position = uVP*w; }`;
const FRAG = `#version 300 es
precision highp float; in vec3 vW, vN, vL; in float vE; flat in vec4 vK; flat in vec3 vS; out vec4 o;
uniform vec3 uEye, uSun, uSunCol, uKey, uKeyCol, uAmb, uFogCol, uEyeCol; uniform vec4 uFog; uniform float uFire, uTime, uMoss, uEyes, uGrain; uniform vec4 uLamp, uFireAt; uniform vec3 uLampCol;
float h(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7)))*43758.5453); }
float n3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(mix(h(i), h(i+vec3(1,0,0)), f.x), mix(h(i+vec3(0,1,0)), h(i+vec3(1,1,0)), f.x), f.y), mix(mix(h(i+vec3(0,0,1)), h(i+vec3(1,0,1)), f.x), mix(h(i+vec3(0,1,1)), h(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fb(vec3 p){ return 0.5*n3(p) + 0.27*n3(p*2.1 + 9.0) + 0.15*n3(p*4.3 + 3.0) + 0.08*n3(p*8.9 + 5.0); }
vec3 ember(float k){ return k > 0.80 ? mix(vec3(1.10, 0.40, 0.05), vec3(1.45, 0.95, 0.30), (k - 0.80)/0.20) : k > 0.42 ? mix(vec3(0.50, 0.075, 0.008), vec3(1.10, 0.40, 0.05), (k - 0.42)/0.38) : mix(vec3(0.012, 0.002, 0.0), vec3(0.50, 0.075, 0.008), max(k, 0.0)/0.42); }
void main(){
  vec3 V = normalize(uEye - vW); float dist = length(uEye - vW); vec3 N = normalize(vN); if(dot(N, V) < 0.0) N = -N; float seed = vK.x*37.0; vec3 p = vL + seed;
  float fog = clamp((dist - uFog.x)/uFog.y, 0.0, 1.0); fog = max(fog*fog*(3.0 - 2.0*fog), uFog.w*smoothstep(uFog.z + 1.0 + 1.3*n3(vW*0.6), uFog.z - 1.6, vW.y));
  if(vK.w > 1.5){ // (an eye: fire, white at its heart, its lid of stone the rocks round it)
    vec3 c = uEyeCol*uEyes*(0.75 + 0.35*n3(vec3(vL.xy*9.0, uTime*1.6))); o = vec4(mix(c, uFogCol, fog), 0.9); return; }
  if(vK.w > 0.5){ // (the fire inside him, that is seen only where two rocks do not meet)
    float f = fb(vK.x + vW*uFireAt.w*0.9 - uFireAt.xyz + vec3(0.0, -uTime*0.25, 0.0)), f2 = n3(vW*uFireAt.w*3.4 + vec3(0.0, -uTime*0.9, 0.0)); float k = uFire*vK.z*(smoothstep(0.32, 0.72, f)*0.95 + 0.30*(f2 - 0.4)); o = vec4(mix(ember(clamp(k, 0.0, 1.0)), uFogCol, fog), 0.9); return; }
  float g = uGrain; float a = fb(p*2.3*g), b = fb(p*8.0*g + 4.0), c1 = fb(p*1.15*g + 20.0);
  // (broken along its grain: small faces on the great one, and pits)
  vec3 q = p*5.0*g; vec3 grad = vec3(n3(q + vec3(0.18, 0, 0)), n3(q + vec3(0, 0.18, 0)), n3(q + vec3(0, 0, 0.18))) - n3(q); vec3 q2 = p*17.0*g; grad += 0.5*(vec3(n3(q2 + vec3(0.2, 0, 0)), n3(q2 + vec3(0, 0.2, 0)), n3(q2 + vec3(0, 0, 0.2))) - n3(q2)); vec3 q3 = p*46.0*g; float f3 = n3(q3); grad += 0.30*(vec3(n3(q3 + vec3(0.25, 0, 0)), n3(q3 + vec3(0, 0.25, 0)), n3(q3 + vec3(0, 0, 0.25))) - f3); N = normalize(N - 1.35*grad);
  float e = vE + 0.05/g*(b - 0.5) + 0.05/g*(a - 0.5); float chip = smoothstep(0.075/g, 0.0, e);
  float crack = smoothstep(0.030, 0.0, abs(c1 - 0.5))*smoothstep(0.42, 0.62, a) + 0.7*smoothstep(0.014, 0.0, abs(a - 0.47));
  vec3 alb = mix(vec3(0.20, 0.19, 0.18), vec3(0.52, 0.48, 0.41), a*0.9 + 0.35*(b - 0.5) + 0.25*(h(vec3(seed)) - 0.5)); alb = mix(alb, vec3(0.42, 0.31, 0.20), 0.45*smoothstep(0.5, 0.75, c1)); alb *= (0.80 + 0.40*f3)*(0.84 + 0.32*n3(vec3(p.x*1.4, p.y*13.0, p.z*1.4)*g)); alb *= 1.0 - 0.80*min(crack, 1.0); alb *= 1.0 + 0.55*chip;
  float up = N.y + 0.55*(fb(vW*2.6*g) - 0.45) + 0.12*(b - 0.5); float moss = uMoss*vK.y*smoothstep(0.42, 0.70, up); alb = mix(alb, mix(vec3(0.10, 0.16, 0.04), vec3(0.36, 0.44, 0.12), b), moss);
  vec3 L = normalize(uSun), K = normalize(uKey); float k1 = max(dot(N, L), 0.0), k2 = max(dot(N, K)*0.8 + 0.2, 0.0); float rim = pow(1.0 - max(dot(N, V), 0.0), 2.6)*(0.35 + 0.65*max(dot(N, L)*0.5 + 0.5, 0.0));
  vec3 c = alb*(uAmb*(0.55 + 0.45*N.y) + uSunCol*k1 + uKeyCol*k2*k2) + uSunCol*rim*(0.26 + 0.6*alb); c += uSunCol*chip*k1*0.18;
  vec3 lv = uLamp.xyz - vW; float ld = length(lv)/uLamp.w; c += alb*uLampCol*max(dot(N, normalize(lv)), 0.0)/(1.0 + ld*ld*4.0)*step(ld, 6.0);
  // (the fire's light on the edges beside it, stronger underneath)
  float near = smoothstep(0.10/g, 0.0, e + 0.03); float lick = smoothstep(0.35, 0.7, fb(vW*1.5 + vec3(0.0, -uTime*0.32, 0.0)) + 0.08); c += vec3(1.0, 0.34, 0.05)*near*lick*uFire*vK.z*max(0.10, 0.42 - 0.42*N.y)*0.50;
  o = vec4(mix(c, uFogCol, fog), 1.0);
}`;
const CVERT = `#version 300 es
precision highp float; in vec2 aQ; in vec4 iP; in vec4 iT; in vec4 iX; uniform mat4 uVP; uniform vec3 uRight, uUp; out vec2 vT; out vec3 vW; flat out float vD;
void main(){ vec3 r = uRight*cos(iX.x) + uUp*sin(iX.x), u = uUp*cos(iX.x) - uRight*sin(iX.x); vec3 w = iP.xyz + r*(aQ.x - 0.5)*iP.w*iX.y + u*(aQ.y - iX.w)*iP.w*iX.z; vW = w; vT = vec2(mix(iT.x, iT.z, aQ.x), mix(iT.w, iT.y, aQ.y)); gl_Position = uVP*vec4(w, 1.0); }`;
const CFRAG = `#version 300 es
precision highp float; in vec2 vT; in vec3 vW; out vec4 o; uniform sampler2D uTex; uniform vec3 uEye, uFogCol, uSunCol; uniform vec4 uFog;
void main(){ vec4 t = texture(uTex, vT); if(t.a < 0.45) discard; float dist = length(uEye - vW); float f = clamp((dist - uFog.x)/uFog.y, 0.0, 1.0); f = f*f*(3.0 - 2.0*f); float edge = 1.0 - smoothstep(0.55, 1.0, textureLod(uTex, vT, 2.5).a); o = vec4(mix(t.rgb/t.a*0.5*(0.4 + uSunCol) + uSunCol*edge*0.10, uFogCol, f), 1.0); }`;

const PVERT = `#version 300 es
in vec2 aQ; void main(){ gl_Position = vec4(aQ*2.0 - 1.0, 0.0, 1.0); }`;
/** The last touch: rocks darken where they lie against each other (the depth round each point), and the picture brought down to its size. */
const PFRAG = `#version 300 es
precision highp float; uniform sampler2D uCol, uDep; uniform vec2 uRes; uniform vec4 uNF; uniform float uAO; out vec4 o;
float z(vec2 u){ float d = textureLod(uDep, u, 0.0).r; return d > 0.99999 ? 1e5 : uNF.x*uNF.y/(uNF.y - d*(uNF.y - uNF.x)); }
float h(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233)))*43758.5453); }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes, px = 1.0/vec2(textureSize(uCol, 0)); vec4 c = vec4(0.0); for(int i=0;i<4;i++){ c += textureLod(uCol, uv + px*(vec2(i & 1, i >> 1) - 0.5)*0.75, 0.0); } c *= 0.25; if(c.a < 0.01){ o = vec4(0.0); return; }
  float d = z(uv), occ = 0.0; float rad = uAO*uNF.z/d; float a0 = h(gl_FragCoord.xy)*6.283; 
  for(int i=0;i<18;i++){ float r = (float(i) + 0.5)/18.0, a = a0 + float(i)*2.399; vec2 s = vec2(cos(a), sin(a))*rad*sqrt(r); float e = d - z(uv + vec2(s.x*uRes.y/uRes.x, s.y)); float lim = uAO*1.6; occ += smoothstep(0.05*uAO, 0.55*uAO, e)*(1.0 - smoothstep(lim, lim*2.6, e)); }
  float ao = 1.0 - 0.86*smoothstep(0.05, 0.75, occ/18.0*1.5); float em = c.a < 0.955 && textureLod(uCol, uv, 0.0).a < 0.95 ? 1.0 : 0.0; float cov = min(1.0, c.a*1.12); o = vec4(c.rgb*mix(ao, 1.0, em), cov);
}`;

/** What grows and stands on him: black, a little of its own colour on it. Each [x, y, w, h] in the sheet, its foot at the bottom. */
const SHEET = 1024, CARDS = {};
function cards() {
  const cv = new OffscreenCanvas(SHEET, SHEET), c = cv.getContext('2d'); let n = 0; c.lineCap = 'round';
  const cell = (name, draw) => { const x = (n % 4) * 256, y = Math.floor(n / 4) * 256; n++; CARDS[name] = [(x + 2) / SHEET, (y + 2) / SHEET, (x + 254) / SHEET, (y + 254) / SHEET]; c.save(); c.beginPath(); c.rect(x + 2, y + 2, 252, 252); c.clip(); c.translate(x + 128, y + 252); draw(c); c.restore(); };
  const pine = (sd) => (g) => { g.fillStyle = '#1a1712'; g.fillRect(-4, -240, 8, 240); for (let i = 0; i < 26; i++) { const q = i / 26, y = -28 - q * 214, w = (1 - q) * (62 + 26 * rnd(sd + i)) + 5; for (const s of [-1, 1]) { const ww = w * (0.7 + 0.5 * rnd(sd * 3 + i * 2 + s)); g.fillStyle = rnd(sd + i * 5 + s) > 0.7 ? '#141b0d' : '#0b0f08'; g.beginPath(); g.moveTo(0, y - 16); g.lineTo(s * ww * 0.6, y + 2); g.lineTo(s * ww, y + 13 + 6 * rnd(i)); g.lineTo(s * ww * 0.55, y + 11); g.lineTo(s * ww * 0.35, y + 18); g.lineTo(0, y + 10); g.fill(); } } };
  const dead = (sd) => (g) => { g.strokeStyle = '#17130e'; const br = (x, y, a, l, w, d) => { const x2 = x + Math.cos(a) * l, y2 = y + Math.sin(a) * l; g.lineWidth = w; g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y2); g.stroke(); if (d) for (let i = 0; i < 3; i++) br(lerp(x, x2, 0.5 + 0.25 * i), lerp(y, y2, 0.5 + 0.25 * i), a + (rnd(sd + d * 7 + i + x) - 0.5) * 2, l * 0.62, w * 0.6, d - 1); }; br(0, 0, -PI / 2 + 0.1, 96, 13, 4); };
  const oak = (sd) => (g) => { dead(sd)(g); for (let i = 0; i < 70; i++) { const a = rnd(sd + i) * 6.3, r = Math.sqrt(rnd(sd + i + 80)); g.fillStyle = ['#141b0d', '#1e2811', '#2a3416'][i % 3]; g.beginPath(); g.ellipse(Math.cos(a) * r * 88, -160 + Math.sin(a) * r * 62, 15, 11, rnd(i) * 3, 0, 7); g.fill(); } };
  const tuft = (sd, col) => (g) => { for (let i = 0; i < 90; i++) { const x = (rnd(sd + i) - 0.5) * 220, h0 = (1 - Math.abs(x) / 120) * (60 + 90 * rnd(sd + i + 100)); g.strokeStyle = col[i % col.length]; g.lineWidth = 5; g.beginPath(); g.moveTo(x, 6); g.quadraticCurveTo(x + 4, -h0 * 0.6, x + (rnd(i) - 0.5) * 60, -h0); g.stroke(); } };
  const vine = (sd) => (g) => { for (let i = 0; i < 26; i++) { const x = (rnd(sd + i) - 0.5) * 200, l = (0.35 + 0.65 * rnd(sd + i + 50)) * (1 - 0.5 * Math.abs(x) / 100) * 245; g.strokeStyle = ['#121a0b', '#1e2a10', '#2b3814'][i % 3]; g.lineWidth = 7; g.beginPath(); g.moveTo(x, -254); g.bezierCurveTo(x + 8, -254 + l * 0.4, x - 8, -254 + l * 0.7, x + 3, -254 + l); g.stroke(); for (let j = 0; j < l / 13; j++) { g.fillStyle = g.strokeStyle; g.beginPath(); g.ellipse(x + (rnd(i * 9 + j) - 0.5) * 18, -254 + j * 13, 7, 5, j, 0, 7); g.fill(); } } };
  const tower = (g) => { g.fillStyle = '#1b1813'; g.beginPath(); g.moveTo(-46, 4); g.lineTo(-40, -190); g.lineTo(-52, -196); g.lineTo(-52, -226); g.lineTo(-36, -226); g.lineTo(-36, -212); g.lineTo(-20, -212); g.lineTo(-20, -230); g.lineTo(-4, -230); g.lineTo(-2, -200); g.lineTo(12, -188); g.lineTo(18, -150); g.lineTo(34, -140); g.lineTo(42, 4); g.fill(); g.globalCompositeOperation = 'destination-out'; for (const [x, y] of [[-14, -170], [-6, -110], [6, -60]]) { g.beginPath(); g.rect(x - 6, y - 12, 12, 24); g.arc(x, y - 12, 6, 0, 7); g.fill(); } g.globalCompositeOperation = 'source-over'; };
  const arch = (g) => { g.fillStyle = '#1b1813'; g.beginPath(); g.moveTo(-110, 4); g.lineTo(-106, -150); g.lineTo(-84, -206); g.lineTo(-30, -224); g.lineTo(24, -216); g.lineTo(50, -196); g.lineTo(58, -120); g.lineTo(104, -96); g.lineTo(112, 4); g.fill(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.moveTo(-68, 6); g.lineTo(-68, -110); g.arc(-22, -110, 46, PI, 0); g.lineTo(24, 6); g.fill(); g.beginPath(); g.rect(60, -60, 24, 70); g.fill(); g.globalCompositeOperation = 'source-over'; };
  for (const [k, d] of Object.entries({ pine1: pine(1), pine2: pine(7), pine3: pine(13), dead1: dead(3), oak1: oak(5), oak2: oak(11), moss1: tuft(1, ['#27330f', '#36441a', '#1a230b']), moss2: tuft(9, ['#2c3a12', '#435122', '#1c260c']), vine1: vine(2), vine2: vine(8), tower, arch, dead2: dead(17) })) cell(k, d);
  return cv;
}

/** Where he and his rocks are drawn: a canvas of its own, with depth. */
export class Stage {
  constructor() {
    this.cv = new OffscreenCanvas(W, H); const gl = (this.gl = this.cv.getContext('webgl2', { antialias: false, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: true })); const prog = (a, b) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, a], [gl.FRAGMENT_SHADER, b]]) { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(x)); gl.attachShader(p, x); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
    gl.getExtension('EXT_color_buffer_float'); this.pp = prog(PVERT, PFRAG); this.SW = W * 1.5; this.SH = H * 1.5; const t2 = (i, f, ty) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, i, this.SW, this.SH); const fl = i === gl.RGBA16F ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, fl); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; }; this.tc = t2(gl.RGBA16F); this.td = t2(gl.DEPTH_COMPONENT24); this.fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.tc, 0); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.td, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    this.pr = prog(VERT, FRAG); this.pc = prog(CVERT, CFRAG); this.rocks = Array.from({ length: KINDS }, (_, i) => { const d = rock(i + 1, i < 8 ? 11 : 20, i < 8 ? 0.42 : 0.9), vb = gl.createBuffer(), ib = gl.createBuffer(), va = gl.createVertexArray(); gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
      for (const [n, s, o] of [['aP', 3, 0], ['aN', 3, 12], ['aE', 1, 24]]) { const l = gl.getAttribLocation(this.pr, n); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, s, gl.FLOAT, false, 28, o); }
      gl.bindBuffer(gl.ARRAY_BUFFER, ib); const m = gl.getAttribLocation(this.pr, 'iM'); for (let c = 0; c < 4; c++) { gl.enableVertexAttribArray(m + c); gl.vertexAttribPointer(m + c, 4, gl.FLOAT, false, 80, c * 16); gl.vertexAttribDivisor(m + c, 1); } const k = gl.getAttribLocation(this.pr, 'iK'); gl.enableVertexAttribArray(k); gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 80, 64); gl.vertexAttribDivisor(k, 1); return { va, ib, n: d.length / 7 }; });
    this.tx = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cards()); gl.generateMipmap(gl.TEXTURE_2D); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    this.cva = gl.createVertexArray(); gl.bindVertexArray(this.cva); const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const l = gl.getAttribLocation(this.pc, 'aQ'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); this.cib = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.cib); ['iP', 'iT', 'iX'].forEach((n, i) => { const a = gl.getAttribLocation(this.pc, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(a, 1); }); gl.bindVertexArray(null); this.qb = q; this.pva = gl.createVertexArray(); gl.bindVertexArray(this.pva); gl.bindBuffer(gl.ARRAY_BUFFER, q); const ql = gl.getAttribLocation(this.pp, 'aQ'); gl.enableVertexAttribArray(ql); gl.vertexAttribPointer(ql, 2, gl.FLOAT, false, 0, 0); gl.bindVertexArray(null);
  }
  /** Begin a picture. `cam`: { eye, at, fov (degrees, up the picture), roll }. */
  begin(cam) {
    this.list = this.rocks.map(() => []); this.cards = []; const f = v.norm(v.sub(cam.at, cam.eye)), r0 = v.norm(v.cross(f, [0, 1, 0])), u0 = v.cross(r0, f), a = cam.roll ?? 0; const r = v.add(v.mul(r0, Math.cos(a)), v.mul(u0, Math.sin(a))), u = v.add(v.mul(u0, Math.cos(a)), v.mul(r0, -Math.sin(a)));
    const view = [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -v.dot(r, cam.eye), -v.dot(u, cam.eye), v.dot(f, cam.eye), 1]; const s = 1 / Math.tan((cam.fov * PI) / 360), n = cam.near ?? 0.2, z = cam.far ?? 400; this.vp = mul([s * H / W, 0, 0, 0, 0, s, 0, 0, 0, 0, (z + n) / (n - z), -1, 0, 0, 2 * z * n / (n - z), 0], view); this.cam = cam; this.right = r; this.up = u; this.f = f; this.s = s;
  }
  /** One rock: its place, turn and size as a matrix. `o`: seed, moss, fire (how much of the fire beside it is on it), kind (1 the fire itself, 2 an eye). */
  put(m, o = {}) { const sd = o.seed ?? 0; this.list[(o.shape ?? Math.floor(rnd(sd + 0.37) * 8)) % KINDS].push(...m, rnd(sd + 0.11), o.moss ?? 1, o.fire ?? 0, o.kind ?? 0); }
  /** A tree or a ruin standing at `p`, `h` high. */
  card(name, p, h, o = {}) { this.cards.push(...p, h, ...CARDS[name], o.rot ?? 0, (o.flip ? -1 : 1) * (o.wide ?? 1), 1, o.hang ? 1 : 0.01); }
  /** Where a place comes to in the picture, and how many px a length of one is there (behind us: null). */
  px(p) { const q = this.vp, w = q[3] * p[0] + q[7] * p[1] + q[11] * p[2] + q[15]; if (w < 0.05) return null; return [(0.5 + 0.5 * (q[0] * p[0] + q[4] * p[1] + q[8] * p[2] + q[12]) / w) * W, (0.5 - 0.5 * (q[1] * p[0] + q[5] * p[1] + q[9] * p[2] + q[13]) / w) * H, this.s * H * 0.5 / w, w]; }
  /** Draw it all. `L`: the light (see the shader's names). */
  end(t, L) {
    const gl = this.gl; gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.SW, this.SH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.enable(gl.DEPTH_TEST);
    const u = { uVP: this.vp, uEye: this.cam.eye, uTime: t, uSun: [0.2, 0.6, -1], uSunCol: [0.9, 0.7, 0.4], uKey: [-0.4, 0.7, 0.7], uKeyCol: [0.12, 0.13, 0.14], uAmb: [0.03, 0.03, 0.035], uFogCol: [0, 0, 0], uFog: [60, 200, -99, 0], uFire: 1, uMoss: 1, uEyes: 1, uEyeCol: [1.7, 0.95, 0.30], uGrain: 1, uLamp: [0, 0, 0, 1], uLampCol: [0, 0, 0], uFireAt: [0, 0, 0, 1], uAO: 0.9, uRight: this.right, uUp: this.up, ...L };
    const set = (p) => { for (const [k, x] of Object.entries(u)) { const l = gl.getUniformLocation(p, k); if (!l) continue; if (k === 'uVP') gl.uniformMatrix4fv(l, false, x); else if (typeof x === 'number') gl.uniform1f(l, x); else gl['uniform' + x.length + 'fv'](l, x); } };
    gl.useProgram(this.pr); set(this.pr); this.list.forEach((l, i) => { if (!l.length) return; const k = this.rocks[i]; gl.bindVertexArray(k.va); gl.bindBuffer(gl.ARRAY_BUFFER, k.ib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(l), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLES, 0, k.n, l.length / 20); });
    if (this.cards.length) { gl.useProgram(this.pc); set(this.pc); gl.bindTexture(gl.TEXTURE_2D, this.tx); gl.bindVertexArray(this.cva); gl.bindBuffer(gl.ARRAY_BUFFER, this.cib); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.cards), gl.DYNAMIC_DRAW); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.cards.length / 12); }
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, W, H); gl.disable(gl.DEPTH_TEST); gl.clear(gl.COLOR_BUFFER_BIT); gl.useProgram(this.pp); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.tc); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.td); const at = (n) => gl.getUniformLocation(this.pp, n); gl.uniform1i(at('uCol'), 0); gl.uniform1i(at('uDep'), 1); gl.uniform2f(at('uRes'), W, H); gl.uniform4f(at('uNF'), this.cam.near ?? 0.2, this.cam.far ?? 400, this.s * 0.5, 0); gl.uniform1f(at('uAO'), u.uAO); gl.bindBuffer(gl.ARRAY_BUFFER, this.qb); gl.bindVertexArray(this.pva); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); gl.activeTexture(gl.TEXTURE0); gl.bindVertexArray(null);
  }
  /** Lay it into the paper world on plane `c`: black paper where it stands, and its light. */
  lay(c, glow, a = 1) { for (const [x, op, k] of [[c, 'source-over', a], [glow, 'destination-out', a], [glow, 'lighter', a]]) { x.save(); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = op; x.globalAlpha = k; x.drawImage(this.cv, 0, 0); x.restore(); } }
}

// ---- the titan -----------------------------------------------------------------------------------------------------------------------------
/** A limb's rocks, as a wall is built, in courses round a heart of fire: from the frame `m` down its -y, `l` long, `r0` thick at the top and `r1` at the end. */
function limb(s, m, l, r0, r1, courses, round, seed, o = {}) {
  const flat = o.flat ?? 0.9; s.put(chain(m, T(0, -l / 2, 0), S((r0 + r1) * 0.36, l * 0.47, (r0 + r1) * 0.36 * flat)), { seed, shape: 9, kind: 1, fire: o.fire ?? 1 });
  for (let i = 0; i < courses; i++) { const q = (i + 0.5) / courses, r = lerp(r0, r1, q) * (0.93 + 0.14 * rnd(seed + i)), y = -l * q, a0 = i * 0.9 + rnd(seed + i * 3); for (let j = 0; j < round; j++) { const sd = seed + i * 17 + j * 5.3, a = a0 + (j + 0.28 * (rnd(sd) - 0.5)) / round * 2 * PI, w = 2 * r * Math.sin(PI / round), k = 0.94 + 0.16 * rnd(sd + 1);
    s.put(chain(m, T(Math.sin(a) * r * 0.60, y + (rnd(sd + 2) - 0.5) * 0.10 * l / courses, Math.cos(a) * r * 0.60 * flat), RY(a + (rnd(sd + 3) - 0.5) * 0.3), RX((rnd(sd + 4) - 0.5) * 0.24), RZ((rnd(sd + 6) - 0.5) * 0.2), S(w * 0.56 * k, l / courses * 0.515 * k, r * 0.46 * k)), { seed: sd, fire: o.fire ?? 1, moss: o.moss ?? 1 }); } }
}
/** A hand from the wrist down -y, its palm to +z: `curl` 0 open to 1 a fist; `side` 1 his left (thumb towards -x), -1 his right; `spread` the fingers apart. */
export function hand(s, m, side, curl, seed, o = {}) {
  const k = o.size ?? 1, f = o.fire ?? 1, P = (a, b, sd, mo = 1) => s.put(chain(m, a, b), { seed: seed + sd, fire: f, moss: mo }); const sp = o.spread ?? 0.1;
  s.put(chain(m, T(0, -0.62 * k, 0), S(0.62 * k, 0.55 * k, 0.24 * k)), { seed, shape: 9, kind: 1, fire: f }); P(T(-0.36 * k, -0.42 * k, -0.02), S(0.40 * k, 0.46 * k, 0.36 * k), 1); P(T(0.36 * k, -0.46 * k, -0.04), S(0.40 * k, 0.48 * k, 0.34 * k), 2); P(T(-0.30 * k, -0.98 * k, -0.02), S(0.42 * k, 0.24 * k, 0.33 * k), 3); P(T(0.40 * k, -0.98 * k, -0.02), S(0.36 * k, 0.24 * k, 0.31 * k), 4);
  const ends = []; for (let i = 0; i < 4; i++) { const x = (-0.60 + 0.40 * i) * k, l = [0.50, 0.56, 0.53, 0.44][i] * k, w = 0.205 * k; let q = chain(m, T(x, -1.16 * k, 0), RZ(-(i - 1.5) * sp)); for (let j = 0; j < 3; j++) { const b = curl * [1.35, 1.75, 1.1][j] + 0.05; q = chain(q, RX(b)); const ll = l * [1, 0.82, 0.68][j]; s.put(chain(q, T(0, -ll * 0.5, 0), RY((rnd(seed + i * 9 + j) - 0.5) * 0.2), S(w * (1.02 - 0.07 * j), ll * 0.56, w * (1.10 - 0.08 * j))), { seed: seed + 20 + i * 7 + j, fire: f * 0.8, moss: j ? 0.3 : 0.8 }); q = chain(q, T(0, -ll, 0)); } ends.push(pt(q, [0, 0, 0])); }
  let q = chain(m, T(-side * 0.72 * k, -0.46 * k, 0.10 * k), RZ(-side * lerp(0.95, 0.30, curl)), RY(side * curl * 1.0), RX(curl * 0.75)); for (let j = 0; j < 2; j++) { const ll = [0.56, 0.48][j] * k; s.put(chain(q, T(0, -ll * 0.5, 0), S(0.25 * k * (1 - 0.1 * j), ll * 0.60, 0.25 * k)), { seed: seed + 60 + j, fire: f * 0.8 }); q = chain(q, T(0, -ll, 0), RX(curl * 0.9), RZ(side * curl * 0.5)); }
  return { ends, thumb: pt(q, [0, 0, 0]) };
}
/** His head, its middle at the frame's own, looking down +z. `jaw` 0 to 1 how far it is open; `lids` 0 open to 1 shut. */
export function head(s, m, o = {}) {
  const f = o.fire ?? 1, P = (x, y, z, sx, sy, sz, r, sd, e = {}) => s.put(chain(m, T(x, y, z), R3(r), S(sx, sy, sz)), { seed: 400 + sd, fire: f, ...e }); const jaw = o.jaw ?? 0, lids = o.lids ?? 0;
  s.put(chain(m, T(0, 0.02, -0.12), S(0.50, 0.55, 0.40)), { seed: 400, shape: 9, kind: 1, fire: f * (0.75 + 0.6 * jaw) });
  P(-0.34, 0.56, -0.12, 0.40, 0.36, 0.56, [0, 0.1, 0.10], 1); P(0.34, 0.60, -0.14, 0.38, 0.38, 0.56, [0.05, -0.1, -0.08], 2); P(0.02, 0.84, -0.20, 0.42, 0.24, 0.44, [0, 0.3, 0], 3); P(-0.72, 0.10, -0.24, 0.22, 0.56, 0.42, [0, 0.1, 0.05], 4); P(0.72, 0.08, -0.24, 0.22, 0.58, 0.42, [0, -0.1, -0.06], 5);
  // (the brow: one long lintel broken in two, low over the eyes)
  P(-0.36, 0.30 - 0.10 * lids, 0.40, 0.41, 0.155, 0.27, [0.16, 0.10, -0.15], 6); P(0.36, 0.31 - 0.10 * lids, 0.40, 0.40, 0.16, 0.27, [0.16, -0.12, 0.17], 7);
  for (const q of [-1, 1]) { s.put(chain(m, T(q * 0.335, 0.075, 0.40), RZ(-q * 0.13), S(0.165, 0.082 * (1 - 0.92 * lids), 0.09)), { seed: 5, shape: 12, kind: 2 }); }
  P(0, 0.02, 0.50, 0.125, 0.30, 0.20, [-0.20, 0, 0.03], 8, { moss: 0 }); P(-0.43, -0.20, 0.35, 0.29, 0.19, 0.27, [0.05, 0.28, 0.10], 9); P(0.43, -0.21, 0.35, 0.28, 0.20, 0.27, [0.05, -0.28, -0.12], 10); P(0, -0.36, 0.42, 0.34, 0.085, 0.22, [0.1, 0, 0], 11, { moss: 0 });
  const j = chain(m, T(0, -0.22, -0.10), RX(jaw * 0.50), T(0, 0.22, 0.10)); const J = (x, y, z, sx, sy, sz, r, sd) => s.put(chain(j, T(x, y, z), R3(r), S(sx, sy, sz)), { seed: 430 + sd, fire: f }); J(0, -0.66, 0.30, 0.37, 0.21, 0.32, [0.08, 0, 0.03], 1); J(-0.44, -0.55, 0.14, 0.22, 0.27, 0.36, [0, 0.2, -0.14], 2); J(0.44, -0.55, 0.14, 0.22, 0.27, 0.36, [0, -0.2, 0.14], 3); for (const [x, h] of [[-0.21, 0.07], [-0.07, 0.08], [0.08, 0.075], [0.22, 0.07]]) J(x, -0.455, 0.50, 0.062, h, 0.075, [0, x, 0], 5 + x * 9);
  for (const [n, x, y, z, h, r] of [['vine1', -0.30, -0.62, 0.56, 0.85, 0.05], ['vine2', 0.26, -0.66, 0.57, 1.0, -0.04], ['vine1', 0.0, -0.76, 0.60, 1.15, 0]]) s.card(n, pt(j, [x, y, z]), h, { hang: true, wide: 0.62, rot: r }); for (const [n, x, y, z, h] of [['vine2', -0.62, 0.42, 0.36, 0.5], ['vine1', 0.66, 0.46, 0.32, 0.55]]) s.card(n, pt(m, [x, y, z]), h, { hang: true, wide: 0.7 });
  if (o.bare) return; const up = (n, x, y, z, h, e) => s.card(n, pt(m, [x, y, z]), h, e); up('pine1', -0.42, 0.84, -0.2, 0.62); up('pine2', -0.14, 0.98, -0.34, 0.85); up('pine3', 0.30, 0.94, -0.22, 0.7); up('dead1', 0.58, 0.84, -0.2, 0.5); up('moss1', -0.32, 0.86, 0.08, 0.26); up('moss2', 0.16, 0.98, 0.04, 0.3); up('moss1', 0.44, 0.88, 0.06, 0.24);
}
export const STAND = { root: [0, 4.75, 0], turn: 0, lean: [0.10, 0, 0], chest: [0.16, 0, 0], head: [0, 0, 0], jaw: 0, lids: 0, L: [3.05, 2.75, 1.5], R: [-3.05, 2.75, 1.5], Lh: [0.1, 0.5, 0], Rh: [0.1, -0.5, 0], curlL: 0.75, curlR: 0.75, footL: [1.45, 0, 0.45], footR: [-1.45, 0, 0.45], elbow: [0.85, 0, -0.55], fire: 1, grown: 1 };
/** Him, in a pose (`STAND` with what is said over it). `m` where he stands and how large. The hands and feet go to where they are told (his own lengths, the hips' turn not in them);
 *  a hand's turn `Lh`, `Rh` is [x, y, z] about the end of its arm, or `LhM` a whole frame. Hands back the places a film needs: the hands, the head, the shoulders. */
export function titan(s, m, pose = {}) {
  const p = { ...STAND, ...pose }, f = p.fire, hip = chain(m, T(...p.root), RY(p.turn), R3(p.lean)), P = (q, x, y, z, sx, sy, sz, r, sd, e) => s.put(chain(q, T(x, y, z), R3(r), S(sx, sy, sz)), { seed: sd, fire: f, ...e }); const at = {};
  // (hips and belly)
  s.put(chain(hip, T(0, 0.2, 0), S(1.35, 1.1, 0.95)), { seed: 1, shape: 9, kind: 1, fire: f }); P(hip, 0, -0.10, 0.62, 0.62, 0.72, 0.48, [0.08, 0, 0.03], 2); P(hip, -0.98, 0.08, 0.35, 0.56, 0.56, 0.66, [0, 0.3, 0.12], 3); P(hip, 0.98, 0.06, 0.35, 0.56, 0.58, 0.66, [0, -0.3, -0.1], 4); P(hip, 0, 0.1, -0.7, 1.3, 0.7, 0.5, [0, 0, 0], 5);
  const mid = chain(hip, T(0, 0.75, 0), R3(v.mul(p.chest, 0.5))); s.put(chain(mid, T(0, 0.55, 0.05), S(1.52, 1.0, 1.0)), { seed: 6, shape: 9, kind: 1, fire: f }); [[-1.12, 0.22, 0.52, 0.56, 0.40, 0.55, 0.35], [-0.38, 0.14, 0.86, 0.42, 0.38, 0.36, 0.08], [0.42, 0.18, 0.86, 0.44, 0.40, 0.36, -0.08], [1.18, 0.24, 0.50, 0.55, 0.42, 0.55, -0.35], [-1.42, 0.92, 0.42, 0.58, 0.42, 0.66, 0.4], [-0.55, 0.86, 0.94, 0.52, 0.36, 0.40, 0.12], [0.50, 0.90, 0.95, 0.56, 0.38, 0.40, -0.1], [1.46, 0.95, 0.42, 0.56, 0.44, 0.66, -0.4], [0, 0.5, -0.85, 1.5, 0.9, 0.5, 0]].forEach(([x, y, z, a, b, c, r], i) => P(mid, x, y, z, a, b, c, [0, r, (rnd(i) - 0.5) * 0.12], 10 + i));
  // (the chest: two great slabs, a keystone; the shoulders a ridge of hills; the back a mountain)
  const ch = chain(mid, T(0, 1.35, 0), R3(v.mul(p.chest, 0.5))); s.put(chain(ch, T(0, 0.9, 0), S(2.0, 1.35, 1.12)), { seed: 20, shape: 9, kind: 1, fire: f });
  [[-0.98, 0.62, 0.92, 0.98, 0.74, 0.52, 0.16, 0.05], [0.98, 0.64, 0.92, 0.96, 0.76, 0.52, -0.16, -0.05], [0, 1.30, 0.86, 0.50, 0.44, 0.40, 0, 0], [-1.95, 0.55, 0.42, 0.52, 0.80, 0.80, 0.5, 0.1], [1.95, 0.56, 0.42, 0.52, 0.80, 0.80, -0.5, -0.1], [0, 0.9, -1.0, 1.9, 1.3, 0.6, 0, 0]].forEach(([x, y, z, a, b, c, ry, rz], i) => P(ch, x, y, z, a, b, c, [-0.06, ry, rz], 30 + i));
  [[-1.25, 1.78, 0.10, 0.95, 0.56, 0.86, 0.22, 0.22], [1.25, 1.80, 0.08, 0.95, 0.56, 0.86, -0.2, -0.22], [-2.35, 1.62, 0.02, 0.92, 0.78, 0.98, 0.3, 0.32], [2.38, 1.66, 0.0, 0.94, 0.82, 0.98, -0.3, -0.34], [0, 2.02, -0.62, 1.25, 0.76, 0.74, 0.1, 0], [-1.35, 2.18, -0.78, 0.95, 0.66, 0.74, 0.4, 0.2], [1.30, 2.26, -0.80, 1.0, 0.74, 0.74, -0.3, -0.16], [0.15, 2.60, -1.00, 0.92, 0.66, 0.66, 0.5, 0.1], [-2.30, 2.12, -0.55, 0.66, 0.44, 0.60, 0.7, 0.4], [2.40, 2.24, -0.55, 0.62, 0.50, 0.60, 0.2, -0.4]].forEach(([x, y, z, a, b, c, ry, rz], i) => P(ch, x, y, z, a, b, c, [0, ry, rz], 50 + i, { fire: f * (i < 4 ? 0.8 : 0.25) }));
  if (p.grown > 0) { const g = p.grown, G = (n, x, y, z, h, e) => rnd(x * 7 + z) <= g + 0.001 && s.card(n, pt(ch, [x, y, z]), h, e);
    for (let i = 0; i < 46; i++) { const x = (rnd(i + 700) - 0.5) * 5.9, z = -0.05 - 1.3 * rnd(i + 760), y = 2.18 + 0.75 * Math.exp(-((x - 0.1) ** 2) / 2.2) - 0.030 * x * x - 0.35 * (z + 0.6); G(['pine1', 'pine2', 'pine3', 'oak1', 'pine2', 'pine1', 'dead2'][i % 7], x, y, z, 0.42 + 0.62 * rnd(i + 800), { rot: (rnd(i + 5) - 0.5) * 0.12, flip: i % 2 }); }
    G('tower', 1.62, 2.72, -0.55, 1.35, { rot: -0.05 }); G('arch', -1.52, 2.55, -0.35, 0.95, { rot: 0.04 }); G('tower', -2.55, 2.30, -0.4, 0.75, { rot: 0.12, flip: true }); for (let i = 0; i < 22; i++) { const x = (rnd(i + 900) - 0.5) * 5.6; G(i % 2 ? 'moss1' : 'moss2', x, 2.14 - 0.05 * Math.abs(x) + 0.2 * rnd(i), 0.72 * rnd(i + 950) + 0.15, 0.26 + 0.2 * rnd(i)); } for (let i = 0; i < 9; i++) { const x = -2.7 + i * 0.68; G(i % 2 ? 'vine1' : 'vine2', x, 1.62 - 0.03 * x * x, 0.98 - 0.10 * Math.abs(x), 0.5 + 0.6 * rnd(i + 40), { hang: true, wide: 0.9 }); } }
  // (his neck is the hill's; the head is set low and forward)
  const hd = chain(ch, T(0, 2.10, 0.82), R3(v.sub(p.head, [p.chest[0] + p.lean[0], 0, 0])), S(1.0)); P(ch, 0, 1.75, 0.35, 0.80, 0.62, 0.72, [0, 0.2, 0], 70, { moss: 0.3 }); for (const q of [-1, 1]) { P(ch, q * 0.92, 1.72, 0.66, 0.56, 0.52, 0.50, [0.2, q * 0.4, -q * 0.5], 72 + q); P(ch, q * 1.55, 1.42, 0.86, 0.56, 0.34, 0.40, [0.1, q * 0.3, -q * 0.12], 75 + q); } head(s, hd, { jaw: p.jaw, lids: p.lids, fire: f, bare: p.grown <= 0 }); at.head = pt(hd, [0, 0, 0.4]); at.headM = hd; at.chestM = ch;
  for (const q of [1, -1]) { const N = q > 0 ? 'L' : 'R', sh = pt(ch, [q * 2.55, 1.15, 0.05]), to = pt(m, p[N]), sc = v.len([m[0], m[1], m[2]]); const pole = v.sub(pt(m, [p.elbow[0] * q, p.elbow[1], p.elbow[2]]), pt(m, [0, 0, 0])); const [el, wr] = bones(sh, to, 2.55 * sc, 2.65 * sc, pole); const fw = v.norm(v.sub(pt(m, [0, 0, 1]), pt(m, [0, 0, 0])));
    const A = chain(along(sh, v.sub(el, sh), fw), S(sc)), B = chain(along(el, v.sub(wr, el), fw), S(sc)); P(A, 0, 0.1, 0, 0.98, 0.88, 0.98, [0.2, q * 0.4, q * 0.2], 80 + q * 3); limb(s, A, 2.55, 0.80, 0.62, 3, 5, 100 + q * 40, { fire: f }); P(B, 0, 0.02, -0.12, 0.62, 0.54, 0.62, [0, 0.5, 0], 90 + q * 3); limb(s, B, 2.65, 0.74, 1.00, 3, 5, 300 + q * 40, { fire: f });
    const HM = p[N + 'hM'] ? chain(m, T(...p[N]), p[N + 'hM']) : chain(B, T(0, -2.65, 0), R3(p[N + 'h'])); at['hand' + N] = hand(s, HM, q, p['curl' + N], 500 + q * 50, { size: p.handSize ?? 1.30, fire: f, spread: p.spread }); at['hand' + N + 'M'] = HM; at['wrist' + N] = wr; at['elbow' + N] = el;
    const hp = pt(hip, [q * 1.05, -0.35, 0.05]), an = pt(m, v.add(p['foot' + N], [0, 0.62, -0.1])); const kp = v.sub(pt(m, [q * 0.35, 0.1, 1]), pt(m, [0, 0, 0])); const [kn, ak] = bones(hp, an, 2.10 * sc, 2.05 * sc, kp); const C = chain(along(hp, v.sub(kn, hp), fw), S(sc)), D = chain(along(kn, v.sub(ak, kn), fw), S(sc)); limb(s, C, 2.10, 0.86, 0.72, 3, 5, 600 + q * 40, { fire: f }); P(D, 0, 0.05, 0.30, 0.58, 0.50, 0.52, [0.1, 0, 0], 95 + q); limb(s, D, 2.05, 0.74, 0.98, 3, 5, 700 + q * 40, { fire: f });
    const F = chain(m, T(...v.add(p['foot' + N], [0, 0, 0])), RY(q * 0.18)); P(F, 0, 0.40, 0.05, 0.92, 0.42, 0.95, [0, 0.1, 0], 97 + q); for (let i = 0; i < 3; i++) P(F, (i - 1) * 0.60, 0.27, 1.05, 0.31, 0.29, 0.44, [0, (i - 1) * 0.12, 0], 110 + i + q * 4); }
  return at;
}
