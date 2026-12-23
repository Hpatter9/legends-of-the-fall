// CALL-VAELKHAR-WINDOW: the window. A wall of stained glass made of true panes, each a leaded piece with its own place in depth, so that it can be lit from behind, bulge, crack, burst, turn in the air and be drawn
// back; and what is composed with it: the light behind it, him, the host, the violet fire; then the picture's own light (bloom, grain, the dark at its edges). WebGL 2, drawn a frame at a time.
export const W = 720, H = 1280, D = 1400;
const rnd = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

/** The panes: cells round points laid in rings about `C` (where he will come through), the colours of a great rose window: gold rays and rings, the rest violet, plum and night. */
export function panes(C, half = [560, 900]) {
  const pts = []; let id = 0;
  for (let r = 0, i = 0; r < 1250; i++, r += 40 + Math.min(34, i * 4)) { const n = Math.max(1, Math.round((6.283 * r) / (46 + Math.min(38, i * 5)))); for (let j = 0; j < n; j++) { const a = (j + (i % 2) * 0.5 + (rnd(id) - 0.5) * 0.42) / n * 6.283, q = r + (rnd(id + 0.5) - 0.5) * 34; const x = C[0] + Math.cos(a) * q, y = C[1] + Math.sin(a) * q; id++; if (Math.abs(x) < half[0] && Math.abs(y) < half[1]) pts.push({ x, y, r: q, a, i, j }); } }
  return pts.map((p, n) => {
    let poly = [[-half[0] - 60, -half[1] - 60], [half[0] + 60, -half[1] - 60], [half[0] + 60, half[1] + 60], [-half[0] - 60, half[1] + 60]];
    for (const q of pts) { if (q === p) continue; const dx = q.x - p.x, dy = q.y - p.y, d2 = dx * dx + dy * dy; if (d2 > 90000) continue; const m = (q.x * q.x + q.y * q.y - p.x * p.x - p.y * p.y) / 2, out = []; for (let k = 0; k < poly.length; k++) { const A = poly[k], B = poly[(k + 1) % poly.length], a = A[0] * dx + A[1] * dy - m, b = B[0] * dx + B[1] * dy - m; if (a <= 0) out.push(A); if ((a < 0) !== (b < 0) && a !== b) { const t = a / (a - b); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t]); } } poly = out; if (poly.length < 3) break; }
    const cx = poly.reduce((s, v) => s + v[0], 0) / poly.length, cy = poly.reduce((s, v) => s + v[1], 0) / poly.length; const v = rnd(n + 7), ray = Math.cos(p.a * 6 + 0.4) > 0.86 && p.r > 150, ring = (p.i === 3 || p.i === 8 || p.i === 13) && v < 0.8;
    const col = ray ? (v < 0.5 ? [1, 0.56, 0.12] : [1, 0.34, 0.07]) : ring ? [1, 0.6 + 0.08 * v, 0.17] : p.i < 2 ? [1, 0.72, 0.36] : v < 0.34 ? [0.42, 0.1, 0.92] : v < 0.6 ? [0.62, 0.12, 0.74] : v < 0.78 ? [0.24, 0.1, 0.72] : v < 0.92 ? [0.16, 0.05, 0.36] : [0.86, 0.2, 0.34];
    return { n, poly, cx, cy, r: Math.hypot(cx - C[0], cy - C[1]), a: Math.atan2(cy - C[1], cx - C[0]), col, s: rnd(n + 3) };
  }).filter((p) => p.poly.length > 2);
}

/** A camera: looks at `at` turned by yaw and pitch, `zoom`, `off` on the screen. A place in the wall's space (x right, y down, z to us) comes to [x, y, size]. */
export const camera = ({ at = [0, 0, 0], yaw = 0, pitch = 0, zoom = 1, off = [0, 0], roll = 0 }) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), cr = Math.cos(roll), sr = Math.sin(roll);
  return (x, y, z = 0) => { x -= at[0]; y -= at[1]; z -= at[2]; const x1 = x * cy + z * sy, z1 = -x * sy + z * cy, y2 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, s = (zoom * D) / Math.max(60, D - z2), X = x1 * s, Y = y2 * s; return [W / 2 + X * cr - Y * sr + off[0], H / 2 + X * sr + Y * cr + off[1], s, z2]; };
};

const NOISE = `float h1(vec2 p){ p = fract(p*vec2(123.34,456.21)); p += dot(p,p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h1(i),h1(i+vec2(1,0)),f.x), mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }`;
const PANE_V = `#version 300 es
in vec2 aP; in vec2 aO; in vec2 aE; in vec4 aC; in vec4 aL; out vec2 vO, vE, vS; out vec4 vC, vL; void main(){ vO = aO; vE = aE; vC = aC; vL = aL; vS = aP/vec2(${W}.0,${H}.0); gl_Position = vec4(vS.x*2.0-1.0, 1.0-vS.y*2.0, 0, 1); }`;
// aE: how far out to the edge (0 to 1), and that edge's distance; aC: colour, seed; aL: gold in the lead, how loose it is, its face to the light, how bright
const PANE_F = `#version 300 es
precision highp float; in vec2 vO, vE, vS; in vec4 vC, vL; out vec4 o; uniform sampler2D uB; uniform float uT, uPierce;
${NOISE}
void main(){
  float d = (1.0 - vE.x)*vE.y, loose = vL.y; vec2 q = vO*0.018 + vC.a*37.0; float streak = fbm(vec2(q.x*2.6 + fbm(q*1.4)*1.6, q.y*0.9)), grain = vn(vO*0.35 + vC.a*9.0), seedy = smoothstep(0.80,0.95,vn(vO*0.16 + vC.a*51.0));
  vec2 bend = (vec2(streak, vn(q*3.0+4.0)) - 0.5)*0.011 + (vC.a - 0.5)*0.009; vec3 B = texture(uB, clamp(vS + bend, 0.001, 0.999)).rgb; float l = dot(B, vec3(0.40,0.42,0.18));
  vec3 L = mix(vec3(l), B, 0.42)*2.5; vec3 g = vC.rgb; g = mix(g, g*g, 0.25 + 0.5*streak);
  vec3 c = g*L*(0.50 + 0.95*streak + 0.20*(grain - 0.5) + 0.5*seedy); c += g*g*0.045;
  vec3 E = texture(uB, clamp(vS + bend*0.35, 0.001, 0.999)).rgb; float own = smoothstep(0.66,0.80,E.g)*(1.0 - smoothstep(0.40,0.52,E.b))*uPierce; c = mix(c, vec3(2.5,1.75,0.34)*(0.75 + 0.4*streak), own); // (his eyes come through in their own colour)
  float pool = smoothstep(0.0, 26.0, d); c *= 0.62 + 0.50*pool; c *= vL.w;
  // (loose in the air: its face takes the light, its cut edge burns)
  c += loose*(vec3(1.0,0.78,0.46)*pow(max(0.0, vL.z), 10.0)*0.85 + g*0.13);
  float w = mix(2.5, 1.2, loose), lead = 1.0 - smoothstep(w, w + 1.5, d); vec3 came = mix(vec3(0.030,0.020,0.030) + 0.11*L*vec3(0.9,0.7,0.5)*smoothstep(0.0,w,d), vec3(1.9,1.05,0.30)*(0.75 + 0.5*vn(vO*0.05 + uT*2.0)), clamp(vL.x + loose*0.75, 0.0, 1.0));
  c = mix(c, came, lead); c += vec3(1.0,0.52,0.12)*vL.x*exp(-d*0.16)*0.55; o = vec4(c, 1.0); }`;
const QUAD_V = `#version 300 es
in vec2 aP; out vec2 u; void main(){ u = vec2(aP.x, 1.0 - aP.y); gl_Position = vec4(aP*2.0-1.0, 0, 1); }`;
/** A layer painted on a canvas, laid on: `uRim` how strongly the light behind catches its edges, from `uSun` (on the screen). */
const LAYER_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uL, uB; uniform vec4 uRim; uniform vec2 uSun; uniform float uGrade, uHaze;
void main(){ vec4 t = texture(uL, u); if(t.a < 0.004){ o = vec4(0); return; } vec3 c = t.rgb*uGrade;
  if(uRim.a > 0.0){ vec2 d = normalize((uSun - u)*vec2(${W}.0,${H}.0) + 0.001); vec2 px = d/vec2(${W}.0,${H}.0); float e = 0.0; for(int i=1;i<=4;i++) e += 1.0 - texture(uL, u + px*float(i)*2.2).a; e = e*0.25*t.a; float near = exp(-distance(u*vec2(1.0,1.78), uSun*vec2(1.0,1.78))*1.5); c += uRim.rgb*uRim.a*pow(e,1.4)*(0.25 + 1.2*near); }
  c = mix(c, texture(uB, u).rgb*t.a, uHaze); o = vec4(c, t.a); }`;
const BACK_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uB; uniform float uT, uK; ${NOISE}
void main(){ vec3 b = texture(uB, u).rgb; vec2 p = (u - 0.5)*vec2(1.0,1.78); float n = fbm(p*3.0 + vec2(0.0, uT*0.5) + fbm(p*4.0 - uT*0.3)); o = vec4(b*uK*(0.55 + 0.95*n), 1.0); }`;
/** The violet fire: `uF` where it is (red: how much; green: how hot), going out from `uC`. */
const FIRE_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uF; uniform vec2 uC; uniform float uT, uOut, uFine, uJet; ${NOISE}
void main(){ vec4 f = texture(uF, u); vec2 p = (u - uC)*vec2(1.0,1.7778); float r = length(p), a = atan(p.y,p.x);
  // (noise that is always growing outwards, or shrinking in: two of them, each faded while it starts again)
  float n = 0.0, n2 = 0.0; for(int i=0;i<2;i++){ float ph = fract(uT*uOut*0.42 + float(i)*0.5), k = 1.0 - abs(2.0*ph - 1.0), z = exp2(2.2 - 2.4*ph)*uFine; vec2 q = p*z*1.7 + float(i)*17.3 + floor(uT*uOut*0.42 + float(i)*0.5)*7.7; vec2 w = vec2(fbm(q + 3.1), fbm(q*1.2 + 9.2)) - 0.5; n += k*fbm(q + w*2.2); n2 += k*fbm(q*3.1 + w*3.6); }
  // (a jet: torn into long tongues the way it goes, down and out from his jaws)
  if(uJet > 0.5){ float a = atan(p.x, p.y), r = length(p); vec2 q = vec2(a*5.2, r*2.1 - uT*uOut*1.6), w = vec2(fbm(q*1.2 + 3.1), fbm(q*1.1 + 9.2)) - 0.5; n = fbm(q*vec2(1.9,0.9) + w*1.5); n2 = fbm(q*vec2(6.0,1.7) + w*2.4); f.r *= smoothstep(0.03, 0.16, r); }
  float d = f.r*1.55 - 0.42 + (n - 0.5)*1.5 + (n2 - 0.5)*0.55; if(f.r < 0.01 || d < 0.0){ o = vec4(0); return; } float h = clamp(d*0.72 + f.g*0.45 - 0.08, 0.0, 1.3), al = smoothstep(0.0, 0.22, d)*min(1.0, f.r*2.2);
  vec3 c = mix(vec3(0.03,0.0,0.07), vec3(0.24,0.02,0.52), smoothstep(0.02,0.34,h)); c = mix(c, vec3(0.62,0.12,1.0), smoothstep(0.30,0.62,h)); c = mix(c, vec3(1.35,0.62,1.35), smoothstep(0.60,0.92,h)); c = mix(c, vec3(1.9,1.55,1.25), smoothstep(0.92,1.25,h));
  o = vec4(c*al, al*0.95); }`;
const BRIGHT_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uL; void main(){ vec3 c = vec3(0); for(int x=0;x<2;x++) for(int y=0;y<2;y++) c += min(texture(uL, vec2(u.x,1.0-u.y) + (vec2(x,y)-0.5)*2.0/vec2(${W}.0,${H}.0)).rgb, 3.0); c *= 0.25; float m = max(c.r,max(c.g,c.b)); o = vec4(c*smoothstep(0.55,1.25,m), 1); }`;
const BLUR_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uL; uniform vec2 uD; void main(){ vec3 c = vec3(0); float s = 0.0; for(int i=-9;i<=9;i++){ float w = exp(-float(i*i)/32.0); c += w*texture(uL, vec2(u.x,1.0-u.y) + uD*float(i)).rgb; s += w; } o = vec4(c/s, 1); }`;
const POST_F = `#version 300 es
precision highp float; in vec2 u; out vec4 o; uniform sampler2D uL, uG, uW; uniform float uT, uFade, uVig, uBurn; uniform vec2 uKick; ${NOISE}
void main(){ vec2 v = vec2(u.x, 1.0 - u.y); vec2 p = v - 0.5; v += uKick/vec2(${W}.0,${H}.0); vec2 ca = p*dot(p,p)*0.006; vec3 c = vec3(texture(uL, v + ca).r, texture(uL, v).g, texture(uL, v - ca).b); c += texture(uG, v).rgb*uBurn;
  c = c*(1.0 + c*0.10)/(1.0 + c*0.42); c = min(c, 1.0); c = mix(c, c*c*(3.0 - 2.0*c), 0.35); c *= 1.0 - uVig*smoothstep(0.30, 0.95, length(p*vec2(1.15,1.0))*1.35); c += (h1(floor(u*vec2(${W}.0,${H}.0)) + fract(uT)*91.0) - 0.5)*0.022*(0.4 + c); vec4 w = texture(uW, u); c = c*(1.0 - w.a) + w.rgb; o = vec4(c*uFade, 1); }`;

export function stage(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: false, antialias: false, preserveDrawingBuffer: true, premultipliedAlpha: true }); gl.getExtension('EXT_color_buffer_float'); gl.getExtension('OES_texture_float_linear');
  const prog = (v, f, names) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const q = gl.createShader(t); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); gl.attachShader(p, q); } names.forEach((n, i) => gl.bindAttribLocation(p, i, n)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  const P = { pane: prog(PANE_V, PANE_F, ['aP', 'aO', 'aE', 'aC', 'aL']) }; for (const [n, f] of Object.entries({ layer: LAYER_F, back: BACK_F, fire: FIRE_F, bright: BRIGHT_F, blur: BLUR_F, post: POST_F })) P[n] = prog(QUAD_V, f, ['aP']);
  const quad = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); const buf = gl.createBuffer(), data = new Float32Array(90000 * 14);
  const tex = () => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return t; };
  const target = (w, h) => { const t = tex(), f = gl.createFramebuffer(); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
  const main = target(W, H), g1 = target(W / 4, H / 4), g2 = target(W / 4, H / 4), T = {};
  const use = (n, u = {}) => { const p = P[n]; gl.useProgram(p); let unit = 0; for (const [k, v] of Object.entries(u)) { const at = gl.getUniformLocation(p, k); if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(at, unit++); } else if (Array.isArray(v)) gl[`uniform${v.length}fv`](at, v); else gl.uniform1f(at, v); } };
  const onto = (f) => { gl.bindFramebuffer(gl.FRAMEBUFFER, f?.f ?? null); gl.viewport(0, 0, f?.w ?? W, f?.h ?? H); }, full = () => { gl.bindBuffer(gl.ARRAY_BUFFER, quad); for (let i = 0; i < 5; i++) gl.disableVertexAttribArray(i); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); };
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
  const up = (name, cv) => { T[name] ??= tex(); gl.bindTexture(gl.TEXTURE_2D, T[name]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); return T[name]; };
  return {
    begin(behind, t, k = 1) { up('B', behind); onto(main); gl.disable(gl.BLEND); use('back', { uB: T.B, uT: t, uK: k }); full(); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); },
    /** Panes, already in their order: { p, at (a pane's corner to the screen), crack, loose, face, lit }. */
    panes(list, t, pierce = 0) { let n = 0; const put = (s, x, y, k, h, q) => { data.set([s[0], s[1], x, y, k, h, q.p.col[0], q.p.col[1], q.p.col[2], q.p.s, q.crack, q.loose, q.face, q.lit], n); n += 14; };
      for (const q of list) { const { poly, cx, cy } = q.p, c = q.at(cx, cy), S = poly.map(([x, y]) => q.at(x, y)); for (let i = 0; i < poly.length; i++) { const j = (i + 1) % poly.length, [ax, ay] = poly[i], [bx, by] = poly[j], len = Math.hypot(bx - ax, by - ay) || 1, h = Math.abs((bx - ax) * (ay - cy) - (ax - cx) * (by - ay)) / len; if (n + 42 > data.length) break; put(c, cx, cy, 0, h, q); put(S[i], ax, ay, 1, h, q); put(S[j], bx, by, 1, h, q); } }
      if (!n) return; onto(main); use('pane', { uB: T.B, uT: t, uPierce: pierce }); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW); [[2, 0], [2, 2], [2, 4], [4, 6], [4, 10]].forEach(([s, o], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, s, gl.FLOAT, false, 56, o * 4); }); gl.drawArrays(gl.TRIANGLES, 0, n / 14); },
    layer(name, cv, o = {}) { up(name, cv); onto(main); use('layer', { uL: T[name], uB: T.B, uRim: [...(o.rim ?? [1, 0.6, 0.25]), o.k ?? 0], uSun: o.sun ?? [0.5, 0.4], uGrade: o.grade ?? 1, uHaze: o.haze ?? 0 }); full(); },
    fire(cv, c, t, o = {}) { up('F', cv); onto(main); use('fire', { uF: T.F, uC: c, uT: t, uOut: o.out ?? 1.6, uFine: o.fine ?? 1, uJet: o.jet ?? 0 }); full(); },
    end(words, t, o = {}) { up('W', words); gl.disable(gl.BLEND); onto(g1); use('bright', { uL: main.t }); full(); for (const s of [1, 2.2]) { onto(g2); use('blur', { uL: g1.t, uD: [s / (W / 4), 0] }); full(); onto(g1); use('blur', { uL: g2.t, uD: [0, s / (H / 4)] }); full(); } onto(null); use('post', { uL: main.t, uG: g1.t, uW: T.W, uT: t, uFade: o.fade ?? 1, uVig: o.vig ?? 0.62, uBurn: o.burn ?? 0.85, uKick: o.kick ?? [0, 0] }); full(); },
  };
}
