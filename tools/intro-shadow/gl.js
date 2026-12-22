// INTRO-SHADOW: the film's two shaders. `GLASS` paints the stained glass behind the puppets (one flat colour a leaded pane, taken
// from a land painting; lit from behind by a light that moves; panes that go dark, pane by pane, and crack). `COMP` lays the paper
// planes over it: the far plane hazed in the light, the middle and near ones black, the cut slits of colour burning, the light
// spilling round the paper's edges and through the dust.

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

export const GLASS = COMMON + `
uniform sampler2D uTexA, uTexB; uniform float uMix;
uniform vec3 uCam; uniform vec4 uRect;
uniform float uCell, uLead;
uniform vec2 uLight; uniform float uLightR, uLightI, uAmb; uniform vec3 uLightCol;
uniform vec2 uLight2; uniform float uLight2R, uLight2I; uniform vec3 uLight2Col;
uniform vec3 uReveal;         // centre xy, radius: panes farther than this are not yet lit
uniform vec4 uDark;           // direction xy, front, share that dies behind the front
uniform float uCrack, uSat, uStars;
uniform vec3 uTint;
uniform vec4 uWin; uniform float uWinI;    // a lancet of amber quarries: centre x, base y, half width, height
uniform vec4 uRose; uniform float uRoseI;  // a rose window: centre xy, radius, on
uniform vec4 uBand; uniform float uBandI;  // an inscription band of pale glass: centre xy, half width, half height
out vec4 o;

// (iq's voronoi with true border distance: xy the pane's own point, z the distance to its lead)
vec3 voro(vec2 x, out vec2 id){
  vec2 n = floor(x), f = fract(x); vec2 mg, mr; float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 oo = 0.5 + 0.42*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f;
    float d = dot(r,r); if(d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j); vec2 oo = 0.5 + 0.42*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f;
    if(dot(mr-r, mr-r) > 0.00001) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  id = n + mg; return vec3(x + mr, md);
}
vec3 jewel(vec3 c, float rnd){
  float l = dot(c, vec3(0.3, 0.59, 0.11)); c = mix(vec3(l), c, uSat);
  float m = max(c.r, max(c.g, c.b)); c = c / max(m, 0.16);
  c = pow(c, vec3(1.35)) * mix(0.32, 1.0, smoothstep(0.03, 0.55, l));
  return c * (0.78 + 0.4*rnd);
}
float lancet(vec2 p, float hw, float h){   // > 0 inside; p from the base's middle, y up
  float spring = h - 1.732*hw;
  if(p.y < 0.0) return p.y;
  float side = hw - abs(p.x);
  if(p.y < spring) return min(side, p.y);
  float a = 2.0*hw - length(p - vec2(hw, spring)), b = 2.0*hw - length(p - vec2(-hw, spring));
  return min(a, b);
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 g = (p - 0.5*uRes)/uCam.z + uCam.xy;
  float px = 1.0/uCam.z;
  vec2 id; vec3 v = voro(g*vec2(1.0, 0.82)/uCell, id);
  vec2 cw = v.xy*uCell/vec2(1.0, 0.82);
  float r1 = h1(id+3.7), r2 = h1(id+11.3), r3 = h1(id+29.1);
  vec2 uv = clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99);
  vec3 ca = textureLod(uTexA, uv, 1.5).rgb, cb = textureLod(uTexB, uv, 1.5).rgb;
  vec3 col = jewel(mix(ca, cb, smoothstep(r3-0.06, r3+0.06, uMix*1.12-0.06)), r1) * uTint;
  float bd = v.z*uCell;
  // (the glass's own grain: streaks along each pane's own slant, a few seeds, thicker towards the lead)
  float an = r2*6.283; vec2 sd = vec2(cos(an), sin(an));
  float streak = vn(vec2(dot(g, sd)*0.05, dot(g, vec2(-sd.y, sd.x))*0.9) + id*7.0);
  float tex = 0.82 + 0.3*streak + 0.12*vn(g*0.6) - 0.25*smoothstep(0.74, 0.8, vn(g*0.35+id));
  tex *= mix(0.62, 1.0, smoothstep(0.0, uCell*0.22, bd));
  // (which panes live)
  float alive = 1.0 - smoothstep(-30.0, 30.0, length(cw - uReveal.xy) + (r2-0.5)*160.0 - uReveal.z);
  float dfield = dot(cw, uDark.xy) - uDark.z + (r3-0.5)*260.0;
  float dead = smoothstep(0.0, 70.0, dfield) * step(r1, uDark.w);
  float lit = alive*(1.0 - dead);
  // (the light behind)
  float d1 = length(g - uLight)/uLightR, d2 = length(g - uLight2)/uLight2R;
  vec3 light = vec3(uAmb) + uLightCol*uLightI/(1.0 + d1*d1) + uLight2Col*uLight2I/(1.0 + d2*d2);
  vec3 c = col*tex*light*lit;
  c += uLightCol*uLightI*0.55*exp(-d1*d1*9.0)*lit*tex + uLight2Col*uLight2I*0.55*exp(-d2*d2*9.0)*lit*tex;
  // (a dead pane: cold, nearly black, cracked)
  float crack = 0.0;
  if(lit < 0.98 && uCrack > 0.0 && r2 > 0.35){ vec2 id2; vec3 v2 = voro(g/(uCell*0.34) + 31.0, id2); crack = (1.0 - smoothstep(0.0, 0.05, v2.z)) * uCrack; }
  vec3 deadCol = vec3(0.016, 0.02, 0.032)*(0.7 + 0.6*streak) + col*0.02 + vec3(0.05, 0.055, 0.07)*crack;
  c = mix(c, deadCol, (1.0-lit));
  c *= 1.0 - 0.5*crack*dead*lit;
  // (stars: a few small panes of pale light in a night's glass)
  c += vec3(0.75, 0.85, 1.0)*uStars*step(0.955, r1)*(0.55 + 0.45*sin(uTime*1.3 + r2*40.0))*tex;
  float lead = smoothstep(uLead, uLead + 1.5*px, bd);
  // (the saddle bars across a tall window)
  lead *= smoothstep(1.6, 1.6 + 1.5*px, abs(mod(g.y + 60.0, 236.0) - 118.0));
  c *= lead;
  // (the inscription band: pale gold glass in upright panes)
  if(uBandI > 0.0){
    vec2 q = g - uBand.xy; float e = min(uBand.z - abs(q.x), uBand.w - abs(q.y));
    if(e > -5.0){
      float cellx = floor(q.x/74.0), fx = abs(fract(q.x/74.0) - 0.5)*74.0;
      vec3 pale = mix(vec3(1.0, 0.86, 0.52), vec3(0.98, 0.78, 0.4), h1(vec2(cellx, 5.0)))*(0.75 + 0.3*streak);
      vec3 bc = pale*(0.25 + light*0.9)*alive*uBandI;
      bc *= 1.0 - smoothstep(35.2, 36.4, fx);
      bc *= smoothstep(0.0, 1.5, e);
      c = bc;
    }
  }
  // (the lancet: amber quarries set on the diamond, a border of small blue and ruby panes)
  if(uWin.z > 0.0){
    vec2 q = vec2(g.x - uWin.x, uWin.y - g.y); float e = lancet(q, uWin.z, uWin.w);
    if(e > 0.0){
      float s = uWin.z*0.2; vec2 dq = vec2(q.x + q.y, q.x - q.y)*0.7071/s; vec2 di = floor(dq), df = abs(fract(dq) - 0.5);
      float db = (0.5 - max(df.x, df.y))*s;
      float k = h1(di+1.3), k2 = h1(di+7.9);
      vec3 amber = mix(vec3(1.0, 0.55, 0.13), vec3(1.0, 0.78, 0.36), k)*(0.7 + 0.45*k2);
      float bw = uWin.z*0.13;
      if(e < bw){ float seg = floor((q.y + q.x*0.0 + atan(q.x, q.y - uWin.w*0.5)*uWin.z*1.2)/ (bw*1.6));
        amber = mod(seg, 2.0) < 1.0 ? vec3(0.14, 0.28, 0.95) : vec3(0.95, 0.8, 0.5);
        db = min(e, bw - e); float sf = abs(fract((q.y + atan(q.x, q.y - uWin.w*0.5)*uWin.z*1.2)/(bw*1.6)) - 0.5)*bw*1.6; db = min(db, bw*0.8 - sf); }
      float st = 0.8 + 0.3*vn(vec2(dot(q, vec2(0.7,0.7))*0.9/s, dot(q, vec2(-0.7,0.7))*0.08/s) + di*3.0) + 0.1*vn(q*8.0/s);
      float dl = length(g - uLight)/uLightR;
      vec3 wc = amber*st*(0.34 + uLightI*1.25/(1.0 + dl*dl)) + uLightCol*uLightI*0.9*exp(-dl*dl*14.0);
      wc *= smoothstep(uWin.z*0.012, uWin.z*0.012 + 1.5*px, db);
      c = wc*uWinI;
    }
  }
  // (the rose: rings of foiled petals round a hub, each ring its own jewel)
  if(uRoseI > 0.0){
    vec2 q = g - uRose.xy; float rr = length(q)/uRose.z; float th = atan(q.y, q.x);
    if(rr < 1.0){
      float petals = 12.0; float lobe = 0.035*cos(th*petals);
      float ring; vec3 pc; float n;
      float r0 = rr + (rr > 0.24 ? lobe : 0.0);
      if(r0 < 0.2){ ring = 0.0; n = 1.0; pc = vec3(1.0, 0.72, 0.26); }
      else if(r0 < 0.42){ ring = 1.0; n = 12.0; pc = vec3(1.0, 0.62, 0.14); }
      else if(r0 < 0.66){ ring = 2.0; n = 12.0; pc = vec3(0.92, 0.1, 0.1); }
      else if(r0 < 0.86){ ring = 3.0; n = 24.0; pc = vec3(0.12, 0.26, 0.95); }
      else { ring = 4.0; n = 24.0; pc = vec3(0.1, 0.66, 0.3); }
      float seg = floor((th/6.28318 + 0.5)*n + (ring == 3.0 ? 0.5 : 0.0));
      float sf = abs(fract((th/6.28318 + 0.5)*n + (ring == 3.0 ? 0.5 : 0.0)) - 0.5)/n*6.28318*length(q);
      float hk = h1(vec2(seg, ring)+1.7);
      pc = mix(pc, pc.gbr*0.6 + pc*0.5, step(0.8, hk)*0.5)*(0.72 + 0.4*hk);
      float e1 = 1.0;
      float bnd = min(min(abs(r0-0.2), abs(r0-0.42)), min(min(abs(r0-0.66), abs(r0-0.86)), 1.0-rr))*uRose.z;
      float spoke = ring == 0.0 ? 99.0 : (0.5/n*6.28318*length(q) - sf);
      float db = min(bnd, spoke);
      float st = 0.8 + 0.3*vn(vec2(rr*40.0, th*3.0) + seg) + 0.1*vn(q*0.5);
      vec3 rc = pc*st*min(light, vec3(1.25))*alive;
      rc += uLightCol*uLightI*0.1*exp(-d1*d1*9.0)*alive;
      rc *= smoothstep(2.2, 2.2 + 1.5*px, db);
      c = mix(c, rc, uRoseI);
    }
  }
  o = vec4(c, 1.0);
}`;

export const COMP = COMMON + `
uniform sampler2D uGlass, uFar, uBack, uMid, uNear, uGlow, uWords;
uniform vec3 uFog;              // the glow that climbs the back plane: from y, to y (screen), how strong
uniform vec2 uLightS;           // the light, on the screen
uniform float uHaze, uShaft, uDust; uniform vec3 uFarTint; uniform float uFarDark; uniform float uSeed;
out vec4 o;
vec3 soft(sampler2D t, vec2 uv, float j){
  vec2 jt = (h2(gl_FragCoord.xy + j) - 0.5)/uRes*24.0;
  return textureLod(t, uv + jt*0.5, 3.5).rgb*0.3 + textureLod(t, uv + jt, 4.7).rgb*0.3 + textureLod(t, uv + jt*2.0, 6.0).rgb*0.4;
}
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; vec2 suv = vec2(uv.x, 1.0 - uv.y);
  vec3 glass = texture(uGlass, uv).rgb;
  vec3 bloom = soft(uGlass, uv, 0.0);
  vec4 far = texture(uFar, suv), mid = texture(uMid, suv), near = texture(uNear, suv), glow = texture(uGlow, suv);
  float midSoft = textureLod(uMid, suv, 3.0).a*0.5 + textureLod(uMid, suv, 4.5).a*0.5;
  vec3 c = glass;
  // (dust in the light, and shafts from the light through whatever the paper leaves open)
  vec2 dp = vec2(uv.x*uRes.x/uRes.y, uv.y);
  float dust = fbm(dp*2.6 + vec2(uTime*0.02, uTime*0.035)) * fbm(dp*5.0 - vec2(uTime*0.03, 0.0) + 9.0);
  c += bloom*dust*uHaze*2.4;
  vec2 L = vec2(uLightS.x, uRes.y - uLightS.y)/uRes; vec3 sh = vec3(0.0); float jit = h1(gl_FragCoord.xy + uSeed);
  for(int i=0;i<12;i++){ float k = (float(i) + jit)/12.0; vec2 q = mix(uv, L, k*0.55);
    vec2 qs = vec2(q.x, 1.0 - q.y);
    sh += textureLod(uGlass, q, 2.5).rgb * (1.0 - textureLod(uMid, qs, 2.0).a) * (1.0 - k*0.6); }
  sh = sh/12.0 * uShaft * (0.55 + 0.9*dust);
  c += sh;
  // (the far plane: paper seen through the lit air, not black)
  // (uFarDark deepens its upper half, so a head stands out against the fire while the foot stays pale behind the keep)
  float fdk = 1.0 - uFarDark*(1.0 - smoothstep(0.36, 0.58, 1.0 - uv.y));
  c = mix(c, (uFarTint + bloom*0.16 + sh*0.22)*fdk, far.a*0.975);
  // (the back plane: black giants, the fire's glow climbing over them from the ground on a long slope)
  float bk = texture(uBack, suv).a;
  if(bk > 0.0){ float fy = (1.0 - uv.y)*uRes.y; float f = smoothstep(uFog.x, uFog.y, fy); f = f*f*uFog.z;
    c = mix(c, (bloom*1.5 + vec3(0.2, 0.045, 0.02))*f, bk); }
  // (the middle plane: black, the light wrapping its edge a little)
  c = mix(c, bloom*(1.0 - midSoft)*0.5*uHaze, mid.a);
  // (the slits of colour, burning)
  vec3 gb = soft(uGlow, suv, 5.0);
  c += glow.rgb*1.25 + gb*1.5 + textureLod(uGlow, suv, 2.0).rgb*0.5;
  // (the near plane: large, soft, black)
  c = mix(c, vec3(0.0), near.a);
  // (motes of dust near the eye)
  if(uDust > 0.0){ for(int i=0;i<3;i++){ float fi = float(i); vec2 gp = dp*(7.0 + fi*5.0) + vec2(uTime*0.035*(fi+1.0), -uTime*0.05) + fi*13.0;
      vec2 ci = floor(gp); vec2 cf = fract(gp) - 0.5; vec2 off = h2(ci + fi)*0.6 - 0.3; float tw = 0.5 + 0.5*sin(uTime*(0.6 + h1(ci)*1.2) + h1(ci+3.0)*30.0);
      float m = smoothstep(0.05, 0.0, length(cf - off)) * step(0.72, h1(ci + 9.0)) * tw;
      c += (bloom*1.6 + 0.02)*m*uDust*(1.0 - near.a); } }
  // (the legend's words, over everything: a soft dark behind them, the glass burning in the letters, their light round them)
  vec4 wd = texture(uWords, suv); float wa = wd.a; float ws = textureLod(uWords, suv, 4.0).a;
  c *= 1.0 - 0.75*smoothstep(0.0, 0.35, ws);
  c = mix(c, wd.rgb/max(wa, 0.001)*(0.95 + 0.5*min(glass, vec3(1.0))), wa) + soft(uWords, suv, 5.0)*0.75;
  // (the lens: a soft shoulder, a vignette, grain, and a dither against banding)
  c = c/(1.0 + 0.22*c); c = pow(c, vec3(0.92));
  vec2 vq = uv - 0.5; c *= 1.0 - 0.55*dot(vq, vq)*1.6;
  float gr = h1(gl_FragCoord.xy + uSeed*7.0) - 0.5;
  c += gr*0.022*(0.35 + c) + (h1(gl_FragCoord.yx + uSeed*3.0) - 0.5)/255.0*2.0;
  o = vec4(max(c, 0.0), 1.0);
}`;

export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false });
  const prog = (fs) => {
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
      gl.attachShader(p, s);
    }
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
    return p;
  };
  const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (src, mips) => {
    const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(gl.TEXTURE_2D); }
    return t;
  };
  const set = (p, u) => {
    let unit = 0;
    for (const [k, v] of Object.entries(u)) {
      const loc = gl.getUniformLocation(p, k); if (!loc) continue;
      if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); }
      else if (typeof v === 'number') gl.uniform1f(loc, v);
      else if (v.length === 2) gl.uniform2fv(loc, v); else if (v.length === 3) gl.uniform3fv(loc, v); else gl.uniform4fv(loc, v);
    }
  };
  const W = canvas.width, H = canvas.height;
  const glassTex = tex(null, true);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  const fbo = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, glassTex, 0);
  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  const pGlass = prog(GLASS), pComp = prog(COMP);
  const layerTex = {};
  return {
    gl, tex,
    /** One frame: the glass into its own picture, then the paper planes (canvases) over it. */
    draw(glassU, compU, layers) {
      gl.viewport(0, 0, W, H);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo); gl.useProgram(pGlass); set(pGlass, { uRes: [W, H], ...glassU }); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.bindTexture(gl.TEXTURE_2D, glassTex); gl.generateMipmap(gl.TEXTURE_2D);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const u = { uRes: [W, H], uGlass: glassTex, ...compU };
      for (const [name, cv] of Object.entries(layers)) {
        const t = layerTex[name] || (layerTex[name] = tex(null, true));
        gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D);
        u[name] = t;
      }
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      gl.useProgram(pComp); set(pComp, u); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}
