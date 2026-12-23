// One of Vaelkhar's eyes, near enough to fill the picture: the iris's fibres, the slit, the lids and the scales round them that its own light finds. Its own small WebGL
// picture, handed back as a canvas to be laid on a plane of light.
const F = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform float uOpen, uSlit, uT, uHot, uScale, uSide; uniform vec2 uLook;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)))*43758.5453); } vec2 h2(vec2 p){ return vec2(h1(p), h1(p + 7.3)); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0 - 2.0*f); return mix(mix(h1(i), h1(i + vec2(1,0)), f.x), mix(h1(i + vec2(0,1)), h1(i + vec2(1,1)), f.x), f.y); }
float fb(vec2 p){ return 0.55*vn(p) + 0.28*vn(p*2.1 + 3.0) + 0.17*vn(p*4.3 + 9.0); }
void main(){
  vec2 p = v*vec2(1.6, 1.0); float x = p.x*uSide;   // (x: towards the nose)
  float q = max(0.0, 1.0 - x*x), up = uOpen*(0.50*pow(q, 0.72)*(1.0 - 0.34*x)) , lo = -uOpen*0.36*pow(q, 0.85)*(1.0 + 0.25*x), dy = 0.10*x*x*sign(-x);
  float y = p.y - dy, inside = min(up - y, y - lo); inside = abs(x) < 1.0 ? inside : -length(vec2(abs(x) - 1.0, y)); float d = max(0.0, -inside);
  vec2 c = p - uLook; float r = length(c*vec2(0.92, 1.0)), a = atan(c.y, c.x);
  float fib = fb(vec2(a*9.0, r*2.6 - uT*0.10)), thin = fb(vec2(a*34.0, r*3.0)), ring = 0.5 + 0.5*sin(r*46.0 + 5.0*fib);
  vec3 iris = mix(vec3(1.0, 0.93, 1.0), vec3(0.74, 0.36, 1.0), smoothstep(0.04, 0.34, r)); iris = mix(iris, vec3(0.34, 0.07, 0.86), smoothstep(0.28, 0.72, r)); iris = mix(iris, vec3(0.10, 0.01, 0.30), smoothstep(0.62, 1.05, r));
  iris *= 0.42 + 0.85*fib + 0.45*thin*thin + 0.10*ring; iris *= 1.0 + 0.9*uHot*exp(-r*r*7.0);
  float sl = uSlit*sqrt(max(0.0, 1.0 - pow(c.y/0.62, 2.0))), pup = smoothstep(-0.012, 0.022, abs(c.x) - sl); iris *= pup; iris += vec3(1.0, 0.8, 1.0)*0.8*exp(-pow((abs(c.x) - sl - 0.014)/0.014, 2.0))*step(abs(c.y), 0.6)*(0.5 + 0.5*uHot);
  iris *= smoothstep(0.0, 0.13, up - y)*0.75 + 0.25; vec2 w = c - vec2(-0.17, 0.17); iris += vec3(0.9, 0.85, 1.0)*0.55*smoothstep(0.075, 0.03, length(w*vec2(1.0, 1.7)))*uScale;
  float in1 = smoothstep(0.0, 0.016, inside); vec3 col = iris*in1;
  // (the lids: a wet edge; then scales, each lit on the side turned to the eye)
  float edge = exp(-pow(d/0.016, 2.0))*(1.0 - in1); col += vec3(0.62, 0.34, 1.0)*edge*0.8*min(1.0, uOpen*3.0 + 0.10);
  if(uScale > 0.0){ vec2 g = vec2(p.x, y)*vec2(7.5, 10.5) + vec2(0.0, 3.0*d); vec2 n = floor(g), f = fract(g), mr; float md = 8.0, m2 = 8.0; vec2 id; for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 k = vec2(i,j), rr = k + 0.5 + 0.34*(h2(n+k)*2.0 - 1.0) - f; float e = dot(rr, rr); if(e < md){ m2 = md; md = e; mr = rr; id = n + k; } else m2 = min(m2, e); }
    vec2 toEye = normalize(-vec2(p.x*0.6, y) + 0.0001); float plate = dot(normalize(vec3(-mr*1.5, 0.55)), normalize(vec3(toEye, 0.35))), gap = smoothstep(0.02, 0.16, sqrt(m2) - sqrt(md)); float fall = exp(-d*3.6)*(0.25 + 0.75*min(1.0, uOpen*1.6)); col += vec3(0.42, 0.17, 0.92)*pow(max(plate, 0.0), 3.0)*gap*fall*(1.0 - in1)*(0.45 + 0.5*h1(id))*uScale*smoothstep(0.0, 0.03, d); }
  float halo = (0.30*exp(-d*7.0) + 0.10*exp(-d*2.4))*min(1.0, uOpen*2.0)*(1.0 - in1); col += vec3(0.50, 0.20, 1.0)*halo; col *= smoothstep(1.0, 0.72, max(abs(v.x), abs(v.y)));
  o = vec4(col, 1.0);
}`;
let G = null; function make(w, h) { const cv = new OffscreenCanvas(w, h), gl = cv.getContext('webgl2', { preserveDrawingBuffer: true, alpha: false }), sh = (k, s) => { const q = gl.createShader(k); gl.shaderSource(q, s); gl.compileShader(q); if (!gl.getShaderParameter(q, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(q)); return q; }, p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, `#version 300 es
in vec2 a; out vec2 v; void main(){ v = a; gl_Position = vec4(a, 0.0, 1.0); }`)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, F)); gl.linkProgram(p); gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); const l = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, 2, gl.FLOAT, false, 0, 0); return { cv, gl, u: (n) => gl.getUniformLocation(p, n) }; }
/** An eye on the plane of light `c`, on the page: its middle, half its width `r` (corner to corner is 2r), `side` 1 his right eye (on our left), -1 the other. `o`: `open` 0 to 1, `slit` how wide the
 *  pupil, `look`, `hot`, `scales` how much of the skin round it shows, `rot`. The dark must be behind it already. */
export function eye(c, x, y, r, side, t, o = {}) {
  G ??= make(1024, 640); const { gl, u, cv } = G; gl.viewport(0, 0, 1024, 640); gl.uniform1f(u('uOpen'), Math.max(0, o.open ?? 1)); gl.uniform1f(u('uSlit'), o.slit ?? 0.07); gl.uniform1f(u('uT'), t); gl.uniform1f(u('uHot'), o.hot ?? 0); gl.uniform1f(u('uScale'), o.scales ?? 0); gl.uniform1f(u('uSide'), side); gl.uniform2f(u('uLook'), ...(o.look ?? [0, 0.02])); gl.drawArrays(gl.TRIANGLES, 0, 3);
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.globalAlpha = o.a ?? 1; c.imageSmoothingQuality = 'high'; c.translate(x, y); c.rotate(side * (o.rot ?? 0.16)); c.drawImage(cv, -1.6 * r, -r, 3.2 * r, 2 * r); c.restore();
}
