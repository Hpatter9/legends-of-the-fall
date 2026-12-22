// WITCH-SHADOW: the film's three shaders. `GLASS` is cold glass: tall panes of cut ice, each faceted like a gem, one colour a pane from a
// land painting drained towards blue and violet, with frost that grows over panes and lead alike from a point. `COMP` lays the paper planes
// over it (far, middle, ice, near), her light, the snow and the breath. `PAGE` makes the whole picture a page of a book: a leaf that lifts
// and turns, two covers that swing shut over it, and what stands before the page (her, the shards, the words); then the lens.

const VERT = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;
const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
`;

const GLASS = COMMON + `
uniform sampler2D uTexA; uniform vec3 uCam; uniform vec4 uRect; uniform float uCell, uLead, uSat, uSkew;
uniform vec3 uTint; uniform vec2 uLight; uniform float uLightR, uLightI, uAmb; uniform vec3 uLightCol;
uniform vec2 uLight2; uniform float uLight2R, uLight2I; uniform vec3 uLight2Col;
uniform vec4 uFrost;   // where it grows from, how far it has reached, how thick
uniform vec4 uFrost2;
uniform float uAurora; uniform float uFlash;
out vec4 o;
vec3 voro(vec2 x, out vec2 id){
  vec2 n = floor(x), f = fract(x); vec2 mg, mr; float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 oo = 0.5 + 0.44*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; float d = dot(r,r); if(d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j); vec2 oo = 0.5 + 0.44*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; if(dot(mr-r, mr-r) > 0.00001) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  id = n + mg; return vec3(x + mr, md);
}
// (a field of ice ferns: six-armed crystals, each arm feathered, on a loose grid)
float fern(vec2 p, float s, float seed){
  vec2 id; vec3 v = voro(p/s + seed, id); vec2 q = (p/s + seed - v.xy)*s; float r = length(q), a = atan(q.y, q.x) + h1(id+seed)*6.283;
  a = abs(mod(a, 1.0472) - 0.5236); vec2 w = r*vec2(cos(a), sin(a)); float y = abs(w.y); float arm = smoothstep(2.4, 0.4, y*(0.7 + 0.3*h1(id)));
  float b = fract((w.x - y*1.15)/9.0); float side = smoothstep(0.34, 0.1, abs(b - 0.5)) * smoothstep(w.x*0.62, w.x*0.3, y);
  float c = fract((w.x + y*2.2)/5.0); side *= 0.7 + 0.3*smoothstep(0.4, 0.1, abs(c-0.5));
  return max(arm, side*0.75) * smoothstep(0.0, 0.05, v.z);
}
float frost(vec2 g, vec4 f){
  if(f.w <= 0.0) return 0.0; float d = length((g - f.xy)*vec2(1.0, 0.9)); float n = fbm(g*0.012 + 3.0);
  float edge = f.z - d + (n - 0.5)*220.0; float in1 = smoothstep(0.0, 70.0, edge), in2 = smoothstep(60.0, 320.0, edge);
  float fr = max(fern(g + n*30.0, 92.0, 1.3), 0.8*fern(g*1.02 + 40.0, 47.0, 7.7));
  return clamp((fr*(0.55 + 0.45*in2) + in2*(0.24 + 0.4*n))*in1, 0.0, 1.0)*f.w;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y); vec2 g = (p - 0.5*uRes)/uCam.z + uCam.xy; float px = 1.0/uCam.z;
  // (tall shards, leaning one way and then the other as they climb)
  vec2 k = vec2(1.0, 0.46); vec2 sh = g; sh.x += uSkew*abs(mod(g.y + 40.0, 520.0) - 260.0);
  vec2 id; vec3 v = voro(sh*k/uCell, id); vec2 cw = v.xy*uCell/k; float bd = v.z*uCell; float r1 = h1(id+3.7), r2 = h1(id+11.3), r3 = h1(id+29.1);
  vec2 uv = clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99); vec3 col = textureLod(uTexA, uv, 1.5).rgb;
  float l = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(l), col, uSat); col /= max(max(col.r, max(col.g, col.b)), 0.18);
  col = pow(col, vec3(1.25))*mix(0.4, 1.0, smoothstep(0.02, 0.5, l));
  vec3 cold = r3 < 0.42 ? vec3(0.30, 0.52, 0.95) : r3 < 0.7 ? vec3(0.52, 0.42, 0.95) : r3 < 0.9 ? vec3(0.72, 0.84, 1.0) : vec3(0.18, 0.28, 0.72);
  col = mix(col, cold, 0.66)*(0.7 + 0.5*r1)*uTint;
  // (the facets: each pane cut from its own point into planes that take the light differently)
  vec2 q = (sh - cw)*k; float ang = atan(q.y, q.x) + r1*6.283; float nf = 4.0 + floor(r2*3.0); float fi = floor(ang/6.283*nf); float ff = abs(fract(ang/6.283*nf) - 0.5);
  float facet = 0.66 + 0.6*h1(id + fi*3.1); float ridge = smoothstep(0.5, 0.485, ff); float tableR = uCell*0.17; float table = smoothstep(tableR + 1.0, tableR - 1.0, max(abs(q.x)*0.9 + abs(q.y)*0.5, abs(q.y)));
  facet = mix(facet, 1.12, table); float tex = facet*(0.86 + 0.2*vn(g*0.05 + id) + 0.08*vn(g*0.7)) * mix(0.7, 1.0, smoothstep(0.0, uCell*0.16, bd));
  float d1 = length(g - uLight)/uLightR, d2 = length(g - uLight2)/uLight2R;
  vec3 light = vec3(uAmb) + uLightCol*uLightI/(1.0 + d1*d1) + uLight2Col*uLight2I/(1.0 + d2*d2);
  vec3 c = col*tex*light + uLightCol*uLightI*0.4*exp(-d1*d1*8.0)*tex + uLight2Col*uLight2I*0.4*exp(-d2*d2*8.0)*tex;
  c += vec3(0.6, 0.75, 1.0)*(1.0 - ridge)*0.10*light;
  // (the northern light: curtains taken a pane at a time)
  if(uAurora > 0.0){ float w = cw.x*0.006 + 0.9*sin(cw.y*0.004 + uTime*0.35); float cur = pow(0.5 + 0.5*sin(w*3.1 + uTime*0.5 + 1.4*vn(vec2(cw.x*0.01, uTime*0.2))), 3.0);
    float hgt = smoothstep(760.0, 420.0, cw.y)*smoothstep(-160.0, 160.0, cw.y); c += mix(vec3(0.25, 0.85, 0.95), vec3(0.62, 0.35, 1.0), smoothstep(520.0, 120.0, cw.y))*cur*hgt*uAurora*tex; }
  c *= smoothstep(uLead, uLead + 1.5*px, bd);
  float fr = max(frost(g, uFrost), frost(g, uFrost2));
  c = mix(c, (vec3(0.62, 0.78, 1.0)*(0.34 + 0.5*dot(light, vec3(0.33))) + c*0.35), fr*0.9);
  c += vec3(0.7, 0.88, 1.0)*uFlash;
  o = vec4(c, 1.0);
}`;

const COMP = COMMON + `
uniform sampler2D uGlass, uFar, uMid, uIce, uNear, uGlow; uniform vec2 uLightS, uWind; uniform float uHaze, uShaft, uSnow, uSeed; uniform vec3 uFarTint;
out vec4 o;
vec3 soft(sampler2D t, vec2 uv, float j){ vec2 jt = (h2(gl_FragCoord.xy + j) - 0.5)/uRes*24.0;
  return textureLod(t, uv + jt*0.5, 3.5).rgb*0.3 + textureLod(t, uv + jt, 4.7).rgb*0.3 + textureLod(t, uv + jt*2.0, 6.0).rgb*0.4; }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; vec2 suv = vec2(uv.x, 1.0 - uv.y); vec3 glass = texture(uGlass, uv).rgb, bloom = soft(uGlass, uv, 0.0);
  float far = texture(uFar, suv).a; vec4 mid = texture(uMid, suv), glow = texture(uGlow, suv); float near = texture(uNear, suv).a; float mS = textureLod(uMid, suv, 3.0).a*0.5 + textureLod(uMid, suv, 4.5).a*0.5;
  vec3 c = glass; vec2 dp = vec2(uv.x*uRes.x/uRes.y, uv.y); float dust = fbm(dp*2.6 + uTime*vec2(0.03, 0.02)) * fbm(dp*5.0 - vec2(uTime*0.04, 0.0) + 9.0);
  c += bloom*dust*uHaze*2.2;
  vec2 L = vec2(uLightS.x, uRes.y - uLightS.y)/uRes; vec3 sh = vec3(0.0); float jit = h1(gl_FragCoord.xy + uSeed);
  for(int i=0;i<12;i++){ float k = (float(i) + jit)/12.0; vec2 q = mix(uv, L, k*0.55); vec2 qs = vec2(q.x, 1.0 - q.y);
    sh += textureLod(uGlass, q, 2.5).rgb*(1.0 - textureLod(uMid, qs, 2.0).a)*(1.0 - 0.5*textureLod(uFar, qs, 2.0).a)*(1.0 - k*0.6); }
  sh = sh/12.0*uShaft*(0.55 + 0.9*dust); c += sh;
  c = mix(c, uFarTint + bloom*0.15 + sh*0.2, far*0.98);
  c = mix(c, bloom*(1.0 - mS)*0.55*uHaze, mid.a);
  // (ice: clear and thick, bending what is behind it, bright along its cut edges)
  vec4 ice = texture(uIce, suv);
  if(ice.a > 0.003){ vec2 e = 1.5/uRes; vec2 gr = vec2(textureLod(uIce, suv + vec2(e.x, 0), 1.0).g - textureLod(uIce, suv - vec2(e.x, 0), 1.0).g, textureLod(uIce, suv + vec2(0, e.y), 1.0).g - textureLod(uIce, suv - vec2(0, e.y), 1.0).g);
    vec3 rf = textureLod(uGlass, uv + gr*vec2(0.10, -0.10) + (ice.g/max(ice.a, 0.01) - 0.5)*0.05, 1.5).rgb; vec3 ic = rf*vec3(0.75, 0.95, 1.1)*0.8 + bloom*0.35 + vec3(0.10, 0.19, 0.30)*(ice.g/max(ice.a, 0.01)) + vec3(0.6, 0.85, 1.0)*min(length(gr)*3.0, 1.0)*0.55;
    c = mix(c, ic, ice.a); }
  vec3 gb = soft(uGlow, suv, 5.0); c += glow.rgb*1.2 + gb*1.5 + textureLod(uGlow, suv, 2.0).rgb*0.5;
  // (snow, four depths, each flake turning in the wind; the light catches it)
  if(uSnow > 0.0) for(int i=0;i<4;i++){ float fi = float(i); float sc = 15.0 - fi*3.4; vec2 gp = dp*sc + vec2(-uWind.x, uWind.y)*uTime*(0.25 + fi*0.16)*vec2(1.0, 1.0) + fi*13.0; gp.x += 0.35*sin(gp.y*1.3 + uTime*0.7 + fi);
    vec2 ci = floor(gp), cf = fract(gp) - 0.5; vec2 off = h2(ci + fi)*0.62 - 0.31; float on = step(1.0 - 0.62*uSnow, h1(ci + 9.0)); vec2 d = cf - off; d = mat2(0.94, 0.34, -0.34, 0.94)*d*vec2(1.0, 1.0 + 0.35*length(uWind)*0.2);
    float m = smoothstep(0.088 - 0.010*fi, 0.016, length(d))*on; c = mix(c, bloom*0.9 + vec3(0.42, 0.5, 0.66)*(0.35 + 0.65*min(1.0, dot(bloom, vec3(1.2)))), m*(0.55 - 0.06*fi)); }
  c = mix(c, vec3(0.0), near);
  o = vec4(max(c, 0.0), 1.0);
}`;

const PAGE = COMMON + `
uniform sampler2D uPageA, uPageB, uCover, uTop, uTopGlow, uWords; uniform float uTurn, uBend, uShut, uSeed, uSeam, uGust; uniform vec2 uKick;
out vec4 o;
vec3 soft(sampler2D t, vec2 uv, float j){ vec2 jt = (h2(gl_FragCoord.xy + j) - 0.5)/uRes*24.0;
  return textureLod(t, uv + jt*0.5, 3.5).rgb*0.3 + textureLod(t, uv + jt, 4.7).rgb*0.3 + textureLod(t, uv + jt*2.0, 6.0).rgb*0.4; }
const float D = 1500.0;
void main(){
  vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) + uKick; vec2 S = P/uRes; vec2 yc = vec2(0.0, uRes.y*0.5);
  vec3 c = texture(uPageA, vec2(S.x, 1.0 - S.y)).rgb;
  if(uTurn >= 0.0){
    // (the leaf: hinged at the left edge, bowed as paper bows, walked along to find where this point of the screen falls on it)
    vec3 b = texture(uPageB, vec2(S.x, 1.0 - S.y)).rgb; float W = uRes.x, best = -1e9, hr = -1.0, hth = 0.0, hz = 0.0; float x = 0.0, z = 0.0, sx = 0.0, sz = 0.0; const int N = 48; float reach = 0.0;
    for(int i=0;i<N;i++){ float r = (float(i) + 0.5)/float(N); float th = uTurn + uBend*(r - 0.45); float nx = x + cos(th)*W/float(N), nz = z + sin(th)*W/float(N); float nsx = nx*D/(D - nz);
      if((sx - P.x)*(nsx - P.x) <= 0.0 && abs(nsx - sx) > 0.0001){ float k = (P.x - sx)/(nsx - sx); float zz = mix(z, nz, k); if(zz > best){ best = zz; hr = (float(i) + k)/float(N); hth = th; hz = zz; } }
      x = nx; z = nz; sx = nsx; reach = max(reach, nsx); }
    float sd = smoothstep(260.0, 0.0, P.x - reach); c = b*(1.0 - 0.75*sd*smoothstep(1.75, 0.6, uTurn));
    if(hr >= 0.0){ float y = 0.5*uRes.y + (P.y - 0.5*uRes.y)*(D - hz)/D; if(y >= 0.0 && y <= uRes.y){ vec3 a = texture(uPageA, vec2(hr, 1.0 - y/uRes.y)).rgb; float n = abs(cos(hth));
      a = a*(0.42 + 0.62*n) + vec3(0.30, 0.42, 0.62)*pow(1.0 - n, 3.0)*0.55 + b*0.10*(1.0 - n); float e = min(1.0 - hr, 1.0); a += vec3(0.6, 0.85, 1.0)*smoothstep(0.012, 0.0, e)*0.9; c = a; } }
  }
  // (the covers: two boards swinging in from the sides to meet)
  if(uShut >= 0.0){ float cs = cos(uShut), sn = sin(uShut); for(int s=0;s<2;s++){ float px = s == 0 ? P.x : uRes.x - P.x; float den = D*cs + px*sn; float r = px*D/den; if(uShut < 0.01 && px > uRes.x*0.5) continue; if(uShut < 0.01) r = clamp(r, 0.0, uRes.x*0.5); if(den <= 0.0 || r < 0.0 || r > uRes.x*0.5) { continue; }
      float zz = r*sn; float y = 0.5*uRes.y + (P.y - 0.5*uRes.y)*(D - zz)/D; if(uShut < 0.01) y = clamp(y, 0.0, uRes.y); if(y < 0.0 || y > uRes.y) continue; float tx = s == 0 ? r : uRes.x - r; vec4 cv = texture(uCover, vec2(tx, y)/uRes);
      vec3 cc = cv.rgb*(0.5 + 0.6*cs) + vec3(0.12, 0.16, 0.26)*smoothstep(uRes.x*0.5 - 7.0, uRes.x*0.5 - 1.0, r)*(0.4 + sn); c = cc; }
    // (their shadow on the page between them)
    }
  // (light in the seam)
  if(uSeam > 0.0){ float d = abs(P.x - 0.5*uRes.x + 5.0*(vn(vec2(P.y*0.03, 2.0)) - 0.5)); c += vec3(0.55, 0.88, 1.0)*uSeam*(exp(-d*0.9)*1.4 + exp(-d*0.045)*0.32)*(0.75 + 0.5*vn(vec2(P.y*0.012, uTime*2.0))); }
  vec4 tp = texture(uTop, S); c = c*(1.0 - tp.a) + tp.rgb; c += texture(uTopGlow, S).rgb*1.2 + soft(uTopGlow, S, 5.0)*1.5 + textureLod(uTopGlow, S, 2.0).rgb*0.5;
  // (a squall of snow crossing the whole picture, thick enough to change the scene behind)
  if(uGust > 0.0){ vec2 gp = vec2(S.x*0.6 - uTime*2.4, S.y*1.8 + 0.5*sin(S.x*3.0 + uTime*2.0)); float n = fbm(gp*3.2), fr = S.x + 0.55*(n - 0.5) + 0.12*sin(S.y*5.0); float v = smoothstep(-0.12, 0.28, uGust*4.0 - 0.25 - fr)*(1.0 - smoothstep(-0.12, 0.28, uGust*4.0 - 2.3 - fr)); float st = vn(vec2(gp.x*9.0, gp.y*46.0)); c = mix(c, vec3(0.42, 0.54, 0.86)*(0.62 + 0.7*n) + vec3(0.5, 0.6, 0.75)*smoothstep(0.62, 0.9, st)*0.6, v); }
  c = c/(1.0 + 0.22*c); c = pow(c, vec3(0.92));
  vec2 vq = S - 0.5; c *= 1.0 - 0.8*dot(vq, vq);
  vec2 WS = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uRes; vec4 wd = texture(uWords, WS); float ws = textureLod(uWords, WS, 4.0).a; c *= 1.0 - 0.8*smoothstep(0.0, 0.3, ws);
  c = mix(c, wd.rgb/max(wd.a, 0.001), wd.a) + soft(uWords, WS, 5.0)*0.6;
  c += (h1(gl_FragCoord.xy + uSeed*7.0) - 0.5)*0.022*(0.35 + c) + (h1(gl_FragCoord.yx + uSeed*3.0) - 0.5)/255.0*2.0;
  o = vec4(max(c, 0.0), 1.0);
}`;

export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }); gl.getExtension('EXT_color_buffer_float');
  const prog = (fs) => { const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (src, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(gl.TEXTURE_2D); } return t; };
  const set = (p, u) => { let unit = 0; for (const [k, v] of Object.entries(u)) { const loc = gl.getUniformLocation(p, k); if (!loc) continue;
    if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); } else if (typeof v === 'number') gl.uniform1f(loc, v); else if (v.length === 2) gl.uniform2fv(loc, v); else if (v.length === 3) gl.uniform3fv(loc, v); else gl.uniform4fv(loc, v); } };
  const W = canvas.width, H = canvas.height;
  const target = (mips) => { const t = tex(null, mips); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, f]; };
  const [glassT, glassF] = target(true), pages = [target(false), target(false)]; const pGlass = prog(GLASS), pComp = prog(COMP), pPage = prog(PAGE); const layerTex = {};
  const up = (layers, u) => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [name, cv] of Object.entries(layers)) { const t = layerTex[name] || (layerTex[name] = tex(null, true)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); u[name] = t; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return u; };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return { gl, tex,
    /** One scene into page `n` (0 the page on show, 1 the page under it). */
    scene(n, glassU, compU, layers) {
      gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, glassF); gl.useProgram(pGlass); set(pGlass, { uRes: [W, H], ...glassU }); quad(); gl.bindFramebuffer(gl.FRAMEBUFFER, pages[n][1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glassT); gl.generateMipmap(gl.TEXTURE_2D);
      const u = up(layers, { uRes: [W, H], uGlass: glassT, ...compU }); gl.useProgram(pComp); set(pComp, u); quad(); },
    /** The page (or pages), the covers, what stands before them, the words, the lens. */
    page(pageU, layers) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); const u = up(layers, { uRes: [W, H], uPageA: pages[0][0], uPageB: pages[1][0], ...pageU }); gl.useProgram(pPage); set(pPage, u); quad(); } };
}
