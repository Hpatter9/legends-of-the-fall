// EIDOLON-SHADOW: torn cloud, drawn by a shader of its own and laid on the films' planes: its body as black paper, its light as light. Never a circle in it: every edge is
// noise. Four shapes: a `column` that turns (Voltara's body from the waist down), a `bank` or a band of cloud, a `limb` from place to place, and a `whirl` wound round a place.
import { W, H, mid, far, near, glow, block } from './kit.js';
import { COMMON } from './gl.js';
const FS = COMMON + `
uniform vec4 uCam, uA, uB, uS, uFa, uFb, uFc; uniform float uMode, uLit, uRough, uSoft; uniform vec2 uSun; out vec4 o;
float fb(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*vn(p); p = mat2(1.6, 1.2, -1.2, 1.6)*p + 11.3; a *= 0.5; } return s; }
float seg2(vec2 p, vec2 a, vec2 b, out float h){ vec2 d = b - a; h = clamp(dot(p - a, d)/max(dot(d, d), 1.0), 0.0, 1.0); return length(p - a - d*h); }
float form(vec2 g, out vec2 st){
  if(uMode < 1.5){ float d = g.y - uA.y; float w = uA.z + uA.w*1000.0*pow(max(d, 0.0)/1000.0, 1.25); float cx = uA.x + uB.y*sin(d*0.0034 - uTime*1.1)*smoothstep(0.0, 700.0, d); float u = (g.x - cx)/w; st = vec2(asin(clamp(u, -0.98, 0.98))*0.95 + uB.x + d*0.0022, d*0.0034*uB.z - uTime*0.35); return min((1.0 - abs(u))*w*0.9, d + uB.w); }
  if(uMode < 2.5){ float wv = uA.w*(fb(vec2(g.x*0.0032 + uB.y, 3.0 + uB.z)) - 0.48)*2.0; st = vec2(g.x*0.0030 + uB.y + uTime*uB.w, g.y*0.0062 + uB.z); return uB.x > 0.0 ? uB.x - abs(g.y - uA.x - wv) : uA.z*(g.y - uA.x - wv); }
  if(uMode < 3.5){ float h1a, h2a; float d1 = seg2(g, uA.xy, uA.zw, h1a), d2 = seg2(g, uA.zw, uB.xy, h2a); float q = d1 < d2 ? 0.5*h1a : 0.5 + 0.5*h2a; vec2 a = d1 < d2 ? uA.xy : uA.zw, b = d1 < d2 ? uA.zw : uB.xy; vec2 dr = normalize(b - a + 0.001); float side = dot(g - a, vec2(-dr.y, dr.x)); st = vec2(side*0.0065, q*3.4 - uTime*1.3); return mix(uB.z, uB.w, q) - min(d1, d2); }
  vec2 p = (g - uA.xy)*vec2(1.0, 1.0/uB.w); float r = length(p), an = (uA.w*log(max(r, 20.0)/200.0) + uA.z); float ph = atan(p.y, p.x)*uB.z + an*uB.z; mat2 m = mat2(cos(an), -sin(an), sin(an), cos(an)); st = m*p*0.0042; return (0.5 + 0.5*cos(ph) - 0.36)*(90.0 + 0.30*r)*smoothstep(uB.x*0.7, uB.x*1.5, r) - 90.0*(1.0 - smoothstep(uB.x*0.7, uB.x*1.3, r));
}
float puff(vec2 st){ vec2 q = st*2.1; vec2 w = vec2(fb(q + 3.1), fb(q + vec2(8.7, 1.2))) - 0.5; return 0.66*fb(q + 1.9*w + uS.x) + 0.34*fb(q*3.3 + 2.4*w.yx + uS.x*2.0); }
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uRes*vec2(720.0, 1280.0) - vec2(360.0, 640.0); float c = cos(uCam.w), s = sin(uCam.w); vec2 g = mat2(c, -s, s, c)*p/uCam.z + uCam.xy; vec2 st; float f = form(g, st); if(f < -uSoft*uRough){ o = vec4(0.0); return; }
  float n = puff(st); float d = smoothstep(0.0, 1.0, f/uSoft + (n - 0.5)*uRough*1.9 + 0.35); vec2 to = uSun - g; float far1 = length(to); to /= max(far1, 1.0); float n2 = puff(st + to*0.085); float lit = clamp(0.36 + (n - n2)*4.6, 0.0, 1.0)*(0.35 + 0.65/(1.0 + pow(far1/620.0, 2.0))); float edge = smoothstep(1.0, 0.25, d);
  vec3 col = mix(vec3(0.010, 0.020, 0.052), vec3(0.20, 0.35, 0.66), pow(lit, 1.6))*uLit + vec3(0.16, 0.27, 0.50)*edge*lit*uLit;
  float thin = 0.22 + 1.5*pow(clamp(1.05 - n, 0.0, 1.0), 1.6); for(int i=0;i<3;i++){ vec4 q = i == 0 ? uFa : i == 1 ? uFb : uFc; float e = length(g - q.xy)/max(q.z, 1.0); col += vec3(0.34, 0.60, 1.12)*q.w*exp(-e*e)*thin; }
  col = col/(1.0 + 0.35*col); o = vec4(min(col, 1.0)*d*uS.y, d*uS.y);
}`;
let G;
function start() { const cv = new OffscreenCanvas(W / 2, H / 2), gl = cv.getContext('webgl2', { premultipliedAlpha: true, preserveDrawingBuffer: true }), p = gl.createProgram(); for (const [k, src] of [[gl.VERTEX_SHADER, '#version 300 es\nin vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }'], [gl.FRAGMENT_SHADER, FS]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); } gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.viewport(0, 0, W / 2, H / 2); G = { cv, gl, at: (k) => gl.getUniformLocation(p, k) }; }
/** Lay a cloud. `kind`, its shape's numbers `A` and `B` (see `form`), `cam`, and o: t, lit, rough, soft, sun (where its light comes from), flares [[x, y, r, k], ...], seed, alpha, on (its plane). */
export function cloudOn(kind, A, B, cam, o) {
  if (!G) start(); const { gl, at, cv } = G, f = o.flares ?? []; const v4 = (k, v) => gl.uniform4f(at(k), ...v); gl.uniform2f(at('uRes'), W / 2, H / 2); gl.uniform1f(at('uTime'), o.t); gl.uniform1f(at('uMode'), { column: 1, bank: 2, limb: 3, whirl: 4 }[kind]); v4('uCam', [cam[0], cam[1], cam[2], cam[3] ?? 0]); v4('uA', A); v4('uB', B); v4('uS', [o.seed ?? 0, o.alpha ?? 1, 0, 0]); gl.uniform1f(at('uLit'), o.lit ?? 1); gl.uniform1f(at('uRough'), o.rough ?? 1.3); gl.uniform1f(at('uSoft'), o.soft ?? 90); gl.uniform2f(at('uSun'), ...(o.sun ?? [360, 300])); for (const [i, k] of ['uFa', 'uFb', 'uFc'].entries()) v4(k, f[i] ?? [0, 0, 1, 0]);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); const put = (c, op) => { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (op) c.globalCompositeOperation = op; c.drawImage(cv, 0, 0, W, H); c.restore(); }; put(o.on ?? mid); put(glow, 'destination-out'); put(glow, 'lighter');
}
const spare = [0, 1].map(() => new OffscreenCanvas(W, H).getContext('2d'));
/** Look up at it: what is drawn so far bent so that the top goes away from us (`top`: how wide the top is, `foot`: the bottom; 1 is as it was), about the line x = `cx`. */
export function lookUp(top, foot, cx = 360, squash = 1) { for (const c of [far, mid, glow]) { const s = spare[0]; s.setTransform(1, 0, 0, 1, 0, 0); s.clearRect(0, 0, W, H); s.drawImage(c.canvas, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; c.clearRect(0, 0, W, H); for (let y = 0; y < H; y += 2) { const q = y / H, k = 1 / (1 / top + (1 / foot - 1 / top) * q), v = Math.min(H - 2, Math.pow(q, squash) * H); c.drawImage(s.canvas, 0, v, W, 2, cx - cx * k, y, W * k, 2.5); } c.restore(); } }
