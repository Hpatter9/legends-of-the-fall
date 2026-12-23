// SHADOW-PLAY (README.md): the three shaders every shadow play is drawn with. `GLASS` is the stained glass behind the puppets, its leading,
// colours, life and death all settings (engine.js `glass()` lists them); `AIR` lays the paper planes over it, with the light, the clear stuff
// (ice, water, a ghost) and the weather; `PAGE` treats the whole picture as a leaf of a book (it can lift and turn, two boards can shut over
// it, a gust can cross it), lays over it what stands before the picture, the words, and the lens.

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
const SOFT = `
vec3 soft(sampler2D t, vec2 uv, float j){ vec2 jt = (h2(gl_FragCoord.xy + j) - 0.5)/uRes*24.0;
  return textureLod(t, uv + jt*0.5, 3.5).rgb*0.3 + textureLod(t, uv + jt, 4.7).rgb*0.3 + textureLod(t, uv + jt*2.0, 6.0).rgb*0.4; }
`;

const GLASS = COMMON + `
uniform sampler2D uTexA, uTexB; uniform float uMix; uniform vec3 uCam; uniform vec4 uRect;
uniform float uPat, uCell, uLead, uSkew, uWarp, uFacet, uBars, uRings; uniform vec2 uK, uPatC;
uniform float uSat, uPalMix; uniform vec3 uTint, uPal0, uPal1, uPal2, uPal3, uLeadCol;
uniform vec2 uLight, uLight2; uniform float uLightR, uLightI, uAmb, uLight2R, uLight2I; uniform vec3 uLightCol, uLight2Col;
uniform vec3 uReveal; uniform vec4 uDark; uniform float uCrack, uStars;
uniform vec4 uGrow, uGrow2; uniform vec3 uGrowCol; uniform float uGrowKind;
uniform float uAurora; uniform vec3 uAur1, uAur2; uniform float uFlash; uniform vec3 uFlashCol;
uniform vec4 uBow, uNight, uPull; uniform vec4 uHole; uniform vec3 uHoleCol; uniform vec4 uDisc; uniform vec3 uDiscCol; uniform vec4 uRipple;
out vec4 o;
vec3 voro(vec2 x, out vec2 id){
  vec2 n = floor(x), f = fract(x); vec2 mg, mr; float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 oo = 0.5 + 0.43*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; float d = dot(r,r); if(d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j); vec2 oo = 0.5 + 0.43*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; if(dot(mr-r, mr-r) > 0.00001) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  id = n + mg; return vec3(x + mr, md);
}
// (the leading: a pane's name, its own point, how far to its lead, in the scene's pixels)
void panes(vec2 g, out vec2 id, out vec2 cw, out float bd, out float inner){
  inner = 99.0; int pat = int(uPat + 0.5);
  if(pat == 1){ vec2 q = vec2(g.x*uK.x + g.y*uK.y, g.x*uK.x - g.y*uK.y)*0.7071/uCell; id = floor(q); vec2 f = fract(q) - 0.5; bd = (0.5 - max(abs(f.x), abs(f.y)))*uCell; vec2 c = (id + 0.5)*uCell/0.7071*0.5; cw = vec2(c.x + c.y, c.x - c.y)/uK; }        // diamonds
  else if(pat == 2){ vec2 s = uCell/uK; float row = floor(g.y/s.y); float w = s.x*(0.75 + 0.5*h1(vec2(row, 3.0))); float x = g.x/w + 0.5*mod(row, 2.0) + h1(vec2(row, 9.0)); id = vec2(floor(x), row); vec2 f = vec2(fract(x), fract(g.y/s.y)); bd = min(min(f.x, 1.0-f.x)*w, min(f.y, 1.0-f.y)*s.y); cw = g + vec2((0.5 - f.x)*w, (0.5 - f.y)*s.y); inner = length(vec2(min(f.x, 1.0-f.x)*w, min(f.y, 1.0-f.y)*s.y) - 9.0); }   // courses of blocks
  else if(pat == 3){ float r = uCell; vec2 best = vec2(0.0); float bz = -1e9, bdd = 0.0, rr = 0.0; float hh = r*0.5; float rw = floor(g.y/hh);   // scales, each row over the next
    for(int j=2;j>=-1;j--){ float row = rw - float(j) + 1.0; float off = mod(row, 2.0)*r; float cx = (floor((g.x - off)/(2.0*r)) + 0.5)*2.0*r + off; vec2 c = vec2(cx, row*hh); float d = length((g - c)*vec2(1.0, 1.0)); if(d < r && g.y > c.y - r){ best = vec2(cx, row); bdd = r - d; rr = d; break; } }
    id = floor(best/vec2(r, 1.0)); cw = vec2(best.x, best.y*hh); bd = bdd; inner = uRings > 0.0 ? abs(fract(rr/r*uRings) - 0.5)/uRings*r : 99.0; }
  else if(pat == 4){ vec2 s = vec2(1.0, 1.7320508); vec2 q = g*uK/uCell; vec4 hc = floor(vec4(q, q - vec2(0.5, 1.0))/s.xyxy) + 0.5; vec4 h = vec4(q - hc.xy*s, q - (hc.zw + 0.5)*s); vec2 f; if(dot(h.xy,h.xy) < dot(h.zw,h.zw)){ f = h.xy; id = hc.xy; } else { f = h.zw; id = hc.zw + 0.5; } vec2 a = abs(f); bd = (0.5 - max(dot(a, s*0.5), a.x))*uCell; cw = (q - f)*uCell/uK; inner = length(a - vec2(0.0, 0.42))*uCell; }   // hexagons
  else if(pat == 5){ vec2 q = g - uPatC; float r = length(q), a = atan(q.y, q.x)/6.28318 + 0.5; float ring = floor(r/uCell); float n = max(6.0, 6.0*pow(2.0, floor(log2(max(ring, 1.0)) + 0.5))); float x = a*n + 0.5*mod(ring, 2.0); id = vec2(floor(x), ring); float fx = fract(x), fr = fract(r/uCell); bd = min(min(fx, 1.0-fx)/n*6.28318*r, min(fr, 1.0-fr)*uCell); float am = ((floor(x) + 0.5 - 0.5*mod(ring, 2.0))/n - 0.5)*6.28318; cw = uPatC + (ring + 0.5)*uCell*vec2(cos(am), sin(am)); }   // a web of rings and spokes
  else if(pat == 6){ vec2 q = g/uCell; id = floor(q); vec2 f = fract(q); float e = min(min(f.x + 0.35*step(0.52, h1(id*1.7)), 1.0 - f.x + 0.35*step(0.52, h1((id + vec2(1,0))*1.7))), min(f.y + 0.35*step(0.48, h1(id*2.3 + 5.0)), 1.0 - f.y + 0.35*step(0.48, h1((id + vec2(0,1))*2.3 + 5.0)))); bd = e*uCell; cw = (id + 0.5)*uCell; inner = min(min(f.x, 1.0-f.x), min(f.y, 1.0-f.y))*uCell; }   // a maze: walls where the leads are thick
  else { vec2 sh = g; sh.x += uSkew*abs(mod(g.y + 40.0, 520.0) - 260.0); vec3 v = voro(sh*uK/uCell, id); cw = v.xy*uCell/uK; bd = v.z*uCell; }   // free shards
}
float fern(vec2 p, float s, float seed){
  vec2 id; vec3 v = voro(p/s + seed, id); vec2 q = (p/s + seed - v.xy)*s; float r = length(q), a = atan(q.y, q.x) + h1(id+seed)*6.283;
  a = abs(mod(a, 1.0472) - 0.5236); vec2 w = r*vec2(cos(a), sin(a)); float y = abs(w.y); float arm = smoothstep(2.4, 0.4, y*(0.7 + 0.3*h1(id)));
  float b = fract((w.x - y*1.15)/9.0); float side = smoothstep(0.34, 0.1, abs(b - 0.5)) * smoothstep(w.x*0.62, w.x*0.3, y);
  float c = fract((w.x + y*2.2)/5.0); side *= 0.7 + 0.3*smoothstep(0.4, 0.1, abs(c-0.5)); return max(arm, side*0.75) * smoothstep(0.0, 0.05, v.z);
}
// (what grows over the glass from a point: 0 frost, 1 moss and rot, 2 glowing cracks)
float grow(vec2 g, vec4 f){
  if(f.w <= 0.0) return 0.0; float d = length((g - f.xy)*vec2(1.0, 0.9)), n = fbm(g*0.012 + 3.0), edge = f.z - d + (n - 0.5)*220.0; float in1 = smoothstep(0.0, 70.0, edge), in2 = smoothstep(60.0, 320.0, edge);
  if(uGrowKind < 0.5){ float fr = max(fern(g + n*30.0, 92.0, 1.3), 0.8*fern(g*1.02 + 40.0, 47.0, 7.7)); return clamp((fr*(0.55 + 0.45*in2) + in2*(0.24 + 0.4*n))*in1, 0.0, 1.0)*f.w; }
  if(uGrowKind < 1.5){ float m = fbm(g*0.03 + 11.0), k = fbm(g*0.11); return clamp(smoothstep(0.62 - 0.4*in2, 0.75 - 0.3*in2, m + 0.25*k)*in1*(0.7 + 0.5*k), 0.0, 1.0)*f.w; }
  vec2 id; vec3 v = voro((g + 26.0*vec2(n, 1.0 - n))/88.0 + 7.0, id); vec2 id2; vec3 v2 = voro(g/31.0 + 3.0, id2); return clamp(smoothstep(0.045, 0.0, v.z) + 0.6*smoothstep(0.06, 0.0, v2.z)*in2, 0.0, 1.0)*in1*f.w;
}
void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y), g = (p - 0.5*uRes)/uCam.z + uCam.xy; float bowed = 0.0; if(uBow.w > 0.0){ float bd = length(g - uBow.xy)/uBow.z; bowed = uBow.w*exp(-bd*bd*1.6); g = uBow.xy + (g - uBow.xy)*(1.0 - 0.55*bowed); } if(uPull.w > 0.0){ vec2 pd = g - uPull.xy; float pr = dot(pd, pd)/(uPull.z*uPull.z), pa = uPull.w*0.5/(0.25 + pr); g = uPull.xy + mat2(cos(pa*0.45), sin(pa*0.45), -sin(pa*0.45), cos(pa*0.45))*pd*(1.0 + uPull.w/(0.12 + pr)); } float px = 1.0/uCam.z;
  vec2 gw = g; if(uWarp > 0.0) gw += uWarp*(vec2(fbm(g*vec2(0.006, 0.003) + vec2(0.0, uTime*0.05)), fbm(g*0.005 + 9.0)) - 0.5)*vec2(1.6, 0.6);
  vec2 id, cw; float bd, inner; panes(gw, id, cw, bd, inner); float r1 = h1(id+3.7), r2 = h1(id+11.3), r3 = h1(id+29.1);
  vec2 uv = clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99); vec3 col = mix(textureLod(uTexA, uv, 1.5).rgb, textureLod(uTexB, uv, 1.5).rgb, smoothstep(r3-0.06, r3+0.06, uMix*1.12-0.06));
  float l = dot(col, vec3(0.3, 0.59, 0.11)); col = mix(vec3(l), col, uSat); col /= max(max(col.r, max(col.g, col.b)), 0.17); col = pow(col, vec3(1.3))*mix(0.36, 1.0, smoothstep(0.02, 0.52, l));
  vec3 pal = r3 < 0.42 ? uPal0 : r3 < 0.7 ? uPal1 : r3 < 0.9 ? uPal2 : uPal3; col = mix(col, pal, uPalMix)*(0.72 + 0.46*r1)*uTint;
  // (the glass's own grain, and its facets if it is cut)
  float an = r2*6.283; vec2 sd = vec2(cos(an), sin(an)); float streak = vn(vec2(dot(g, sd)*0.05, dot(g, vec2(-sd.y, sd.x))*0.9) + id*7.0);
  float tex = 0.82 + 0.3*streak + 0.12*vn(g*0.6) - 0.25*smoothstep(0.74, 0.8, vn(g*0.35+id)); float edgeK = uCell*0.2; tex *= mix(0.62, 1.0, smoothstep(0.0, edgeK, bd));
  float ridge = 0.0;
  if(uFacet > 0.0){ vec2 q = (gw - cw)*uK; float ang = atan(q.y, q.x) + r1*6.283, nf = 4.0 + floor(r2*3.0), fi = floor(ang/6.283*nf), ff = abs(fract(ang/6.283*nf) - 0.5); float facet = 0.66 + 0.6*h1(id + fi*3.1); float tr = uCell*0.17; facet = mix(facet, 1.12, smoothstep(tr + 1.0, tr - 1.0, max(abs(q.x)*0.9 + abs(q.y)*0.5, abs(q.y)))); tex = mix(tex, facet*(0.86 + 0.2*vn(g*0.05 + id) + 0.08*vn(g*0.7)), uFacet); ridge = (1.0 - smoothstep(0.5, 0.485, ff))*uFacet; }
  float alive = 1.0 - smoothstep(-30.0, 30.0, length(cw - uReveal.xy) + (r2-0.5)*160.0 - uReveal.z); float dead = smoothstep(0.0, 70.0, dot(cw, uDark.xy) - uDark.z + (r3-0.5)*260.0)*step(r1, uDark.w); float lit = alive*(1.0 - dead);
  float d1 = length(g - uLight)/uLightR, d2 = length(g - uLight2)/uLight2R; vec3 light = vec3(uAmb) + uLightCol*uLightI/(1.0 + d1*d1) + uLight2Col*uLight2I/(1.0 + d2*d2);
  vec3 c = col*tex*light*lit + (uLightCol*uLightI*0.45*exp(-d1*d1*8.5) + uLight2Col*uLight2I*0.45*exp(-d2*d2*8.5))*lit*tex; c += uPal2*ridge*0.10*light;
  if(uNight.w > 0.0){ float nk = uNight.z - length(cw - uNight.xy) - (r2 - 0.5)*260.0, on = smoothstep(-6.0, 6.0, nk)*uNight.w; vec3 nc = mix(vec3(0.075, 0.022, 0.20), vec3(0.19, 0.045, 0.34), r3)*(0.5 + 0.7*r1)*tex*(0.75 + 0.5/(1.0 + d1*d1)); c = mix(c, nc, on); c += vec3(0.42, 0.14, 0.8)*exp(-abs(nk)/16.0)*uNight.w*0.5*tex; }
  // (a disc in the window, a sun or a moon or a drum's skin, with its own lead round it; a ripple of light running out through the panes)
  float dd = uDisc.z > 0.0 ? uDisc.z - length(g - uDisc.xy) : -99.0; if(dd > -12.0) c = mix(c, uDiscCol*tex*(0.62 + 0.5*r1)*uDisc.w, smoothstep(-1.0, 1.0, dd));
  if(uRipple.w > 0.0){ float q = (length(cw - uRipple.xy) - uRipple.z)/70.0; c *= 1.0 + uRipple.w*exp(-q*q); }
  float crack = 0.0; if(lit < 0.98 && uCrack > 0.0 && r2 > 0.35){ vec2 id2; vec3 v2 = voro(g/(uCell*0.34) + 31.0, id2); crack = (1.0 - smoothstep(0.0, 0.05, v2.z))*uCrack; }
  c = mix(c, vec3(0.016, 0.02, 0.032)*(0.7 + 0.6*streak) + col*0.02 + vec3(0.05, 0.055, 0.07)*crack, 1.0-lit); c *= 1.0 - 0.5*crack*dead*lit;
  c += vec3(0.8, 0.86, 1.0)*uStars*step(0.955, r1)*(0.55 + 0.45*sin(uTime*1.3 + r2*40.0))*tex;
  if(uAurora > 0.0){ float w = cw.x*0.006 + 0.9*sin(cw.y*0.004 + uTime*0.35); float cur = pow(0.5 + 0.5*sin(w*3.1 + uTime*0.5 + 1.4*vn(vec2(cw.x*0.01, uTime*0.2))), 3.0); c += mix(uAur1, uAur2, smoothstep(520.0, 120.0, cw.y))*cur*smoothstep(760.0, 420.0, cw.y)*smoothstep(-160.0, 160.0, cw.y)*uAurora*tex; }
  // (panes fallen out: the open sky behind, a splinter left in the lead here and there)
  if(uHole.w > 0.0){ float out1 = step(length(cw - uHole.xy) + (r2-0.5)*150.0, uHole.z)*step(r3, uHole.w); float spl = step(bd, uCell*0.16*vn(g*0.12 + id)); c = mix(c, uHoleCol*(0.75 + 0.5*vn(g*0.008)) + uLightCol*uLightI*0.12/(1.0 + d1*d1), out1*(1.0 - spl)); }
  float lead = smoothstep(uLead, uLead + 1.5*px, bd); if(uRings > 0.0 && uPat > 2.5 && uPat < 3.5) lead *= mix(0.45, 1.0, smoothstep(uLead*0.35, uLead*0.35 + 1.5*px, inner));
  if(uDisc.z > 0.0) lead *= smoothstep(uLead*1.6, uLead*1.6 + 1.5*px, abs(dd));
  if(uBars > 0.0) lead *= smoothstep(1.6, 1.6 + 1.5*px, abs(mod(g.y + 60.0, uBars) - uBars*0.5)); c = mix(uLeadCol, c, lead);
  float gr = max(grow(g, uGrow), grow(g, uGrow2)); if(uGrowKind > 1.5) c += uGrowCol*gr*(0.8 + 0.3*sin(uTime*3.0 + g.y*0.01)); else c = mix(c, uGrowCol*(0.34 + 0.5*dot(light, vec3(0.33))) + c*0.35, gr*0.9);
  c += uFlashCol*uFlash; o = vec4(c, 1.0);
}`;

const AIR = COMMON + SOFT + `
uniform sampler2D uGlass, uFar, uBack, uMid, uClear, uNear, uGlow; uniform vec2 uLightS, uWind; uniform float uHaze, uShaft, uSeed, uFarDark, uW, uWK; uniform vec3 uFarTint, uFog, uFogCol, uWCol, uClearTint;
out vec4 o;
void main(){
  vec2 uv = gl_FragCoord.xy/uRes, suv = vec2(uv.x, 1.0 - uv.y); vec3 glass = texture(uGlass, uv).rgb, bloom = soft(uGlass, uv, 0.0);
  float far = texture(uFar, suv).a, bk = texture(uBack, suv).a, near = texture(uNear, suv).a; vec4 mid = texture(uMid, suv), glow = texture(uGlow, suv); float mS = textureLod(uMid, suv, 3.0).a*0.5 + textureLod(uMid, suv, 4.5).a*0.5;
  vec3 c = glass; vec2 dp = vec2(uv.x*uRes.x/uRes.y, uv.y); float dust = fbm(dp*2.6 + uTime*vec2(0.03, 0.02))*fbm(dp*5.0 - vec2(uTime*0.04, 0.0) + 9.0); c += bloom*dust*uHaze*2.2;
  vec2 L = vec2(uLightS.x, uRes.y - uLightS.y)/uRes; vec3 sh = vec3(0.0); float jit = h1(gl_FragCoord.xy + uSeed);
  for(int i=0;i<12;i++){ float k = (float(i) + jit)/12.0; vec2 q = mix(uv, L, k*0.55), qs = vec2(q.x, 1.0 - q.y); sh += textureLod(uGlass, q, 2.5).rgb*(1.0 - textureLod(uMid, qs, 2.0).a)*(1.0 - 0.5*textureLod(uFar, qs, 2.0).a)*(1.0 - k*0.6); }
  sh = sh/12.0*uShaft*(0.55 + 0.9*dust); c += sh;
  float fdk = 1.0 - uFarDark*(1.0 - smoothstep(0.36, 0.58, suv.y)); c = mix(c, (uFarTint + bloom*0.15 + sh*0.2)*fdk, far*0.98);
  if(bk > 0.0){ float f = smoothstep(uFog.x, uFog.y, suv.y*uRes.y); f = f*f*uFog.z; c = mix(c, (bloom*1.4 + uFogCol)*f, bk); }
  c = mix(c, bloom*(1.0 - mS)*0.52*uHaze, mid.a);
  vec4 ice = texture(uClear, suv);
  if(ice.a > 0.003){ vec2 e = 1.5/uRes; vec2 gr = vec2(textureLod(uClear, suv + vec2(e.x, 0), 1.0).g - textureLod(uClear, suv - vec2(e.x, 0), 1.0).g, textureLod(uClear, suv + vec2(0, e.y), 1.0).g - textureLod(uClear, suv - vec2(0, e.y), 1.0).g); float th = ice.g/max(ice.a, 0.01);
    vec3 rf = textureLod(uGlass, uv + gr*vec2(0.10, -0.10) + (th - 0.5)*0.05, 1.5).rgb; vec3 ic = rf*(uClearTint*0.5 + 0.55)*0.85 + bloom*0.35 + uClearTint*0.28*th + (uClearTint*0.6 + 0.4)*min(length(gr)*3.0, 1.0)*0.5; c = mix(c, ic, ice.a); }
  vec3 gb = soft(uGlow, suv, 5.0); c += glow.rgb*1.2 + gb*1.5 + textureLod(uGlow, suv, 2.0).rgb*0.5;
  // (the weather, four depths: 1 snow, 2 rain, 3 embers, 4 leaves and petals, 5 blown sand, 6 fireflies)
  int wk = int(uWK + 0.5); if(uW > 0.0 && wk > 0) for(int i=0;i<4;i++){ float fi = float(i); float lum = 0.35 + 0.65*min(1.0, dot(bloom, vec3(1.2)));
    if(wk == 2 || wk == 5){ vec2 dr = normalize(wk == 2 ? vec2(uWind.x*0.25, 1.0) : vec2(uWind.x, 0.12)); vec2 q = vec2(dot(suv*vec2(uRes.x/uRes.y, 1.0), vec2(-dr.y, dr.x)), dot(suv*vec2(uRes.x/uRes.y, 1.0), dr)); vec2 gp = vec2(q.x*(58.0 - fi*11.0), q.y*(4.2 - fi*0.6) - uTime*(wk == 2 ? 5.4 + fi : 3.2 + fi)) + fi*17.0; vec2 ci = floor(gp), cf = fract(gp); gp.y += h1(vec2(ci.x, fi))*7.0; ci = floor(gp); cf = fract(gp); float on = step(1.0 - 0.5*uW, h1(ci + 9.0)); float m = smoothstep(0.13, 0.0, abs(cf.x - 0.5))*smoothstep(0.0, 0.25, cf.y)*smoothstep(0.75, 0.3, cf.y)*on; c = mix(c, uWCol*lum + bloom*0.5, m*0.42); continue; }
    float sc = 15.0 - fi*3.4, up = wk == 3 ? -1.0 : 1.0; if(wk == 4) sc *= 0.62; vec2 v = vec2(-uWind.x, uWind.y*up)*(0.25 + fi*0.16)*(wk == 6 ? 0.18 : 1.0); vec2 gp = dp*sc + v*uTime + fi*13.0; gp.x += 0.35*sin(gp.y*1.3 + uTime*0.7 + fi); vec2 ci = floor(gp), cf = fract(gp) - 0.5; vec2 off = h2(ci + fi)*0.62 - 0.31; float on = step(1.0 - 0.62*uW, h1(ci + 9.0)); vec2 d = cf - off;
    if(wk == 4){ float a = uTime*(1.2 + 2.0*h1(ci)) + h1(ci + 2.0)*6.28; d = mat2(cos(a), sin(a), -sin(a), cos(a))*d; d.y /= 0.22 + 0.5*abs(sin(uTime*(1.4 + h1(ci + 4.0)) + h1(ci)*6.0)); float m = smoothstep(0.115, 0.09, length(d*vec2(0.8, 1.0)) + 0.16*max(0.0, abs(d.x) - 0.06))*on; c = mix(c, uWCol*(0.3 + lum*(0.6 + 0.6*h1(ci + 6.0))), m*0.92); continue; }
    float r = 0.088 - 0.010*fi; if(wk == 3 || wk == 6){ float tw = wk == 6 ? pow(0.5 + 0.5*sin(uTime*(1.0 + h1(ci)*1.6) + h1(ci+3.0)*30.0), 3.0) : 0.6 + 0.4*sin(uTime*7.0 + h1(ci)*40.0); c += uWCol*(smoothstep(r*0.6, 0.0, length(d)) + 0.35*smoothstep(r*2.4, 0.0, length(d)))*on*tw; continue; }
    c = mix(c, bloom*0.9 + uWCol*lum, smoothstep(r, 0.016, length(d))*on*(0.55 - 0.06*fi)); }
  c = mix(c, vec3(0.0), near); o = vec4(max(c, 0.0), 1.0);
}`;

const PAGE = COMMON + SOFT + `
uniform sampler2D uPageA, uPageB, uCover, uTop, uTopGlow, uWords; uniform float uTurn, uBend, uShut, uSeed, uSeam, uGust, uFade; uniform vec2 uKick; uniform vec3 uGustCol, uSeamCol, uFadeCol;
out vec4 o; const float D = 1500.0;
void main(){
  vec2 P = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) + uKick, S = P/uRes; vec3 c = texture(uPageA, vec2(S.x, 1.0 - S.y)).rgb;
  if(uTurn >= 0.0){ // (the leaf: hinged at the left, bowed as paper bows, walked along to find where this point of the screen falls on it)
    vec3 b = texture(uPageB, vec2(S.x, 1.0 - S.y)).rgb; float W = uRes.x, best = -1e9, hr = -1.0, hth = 0.0, hz = 0.0, x = 0.0, z = 0.0, sx = 0.0, reach = 0.0; const int N = 48;
    for(int i=0;i<N;i++){ float r = (float(i) + 0.5)/float(N), th = uTurn + uBend*(r - 0.45), nx = x + cos(th)*W/float(N), nz = z + sin(th)*W/float(N), nsx = nx*D/(D - nz);
      if((sx - P.x)*(nsx - P.x) <= 0.0 && abs(nsx - sx) > 0.0001){ float k = (P.x - sx)/(nsx - sx), zz = mix(z, nz, k); if(zz > best){ best = zz; hr = (float(i) + k)/float(N); hth = th; hz = zz; } } x = nx; z = nz; sx = nsx; reach = max(reach, nsx); }
    c = b*(1.0 - 0.75*smoothstep(260.0, 0.0, P.x - reach)*smoothstep(1.75, 0.6, uTurn));
    if(hr >= 0.0){ float y = 0.5*uRes.y + (P.y - 0.5*uRes.y)*(D - hz)/D; if(y >= 0.0 && y <= uRes.y){ vec3 a = texture(uPageA, vec2(hr, 1.0 - y/uRes.y)).rgb; float n = abs(cos(hth)); c = a*(0.42 + 0.62*n) + uSeamCol*0.5*pow(1.0 - n, 3.0)*0.55 + b*0.10*(1.0 - n); /* (the leaf's free edge melts into the page under it: no hard line crosses the screen) */ c = mix(c, b, smoothstep(0.62, 1.0, hr)); } }
  }
  if(uShut >= 0.0){ float cs = cos(uShut), sn = sin(uShut); for(int s=0;s<2;s++){ float px = s == 0 ? P.x : uRes.x - P.x, den = D*cs + px*sn, r = px*D/den; if(uShut < 0.01 && px > uRes.x*0.5) continue; if(uShut < 0.01) r = clamp(r, 0.0, uRes.x*0.5); if(den <= 0.0 || r < 0.0 || r > uRes.x*0.5) continue;
      float y = 0.5*uRes.y + (P.y - 0.5*uRes.y)*(D - r*sn)/D; if(uShut < 0.01) y = clamp(y, 0.0, uRes.y); if(y < 0.0 || y > uRes.y) continue; vec4 cv = texture(uCover, vec2(s == 0 ? r : uRes.x - r, y)/uRes); c = cv.rgb*(0.5 + 0.6*cs) + uSeamCol*0.22*smoothstep(uRes.x*0.5 - 7.0, uRes.x*0.5 - 1.0, r)*(0.4 + sn); } }
  if(uSeam > 0.0){ float d = abs(P.x - 0.5*uRes.x + 5.0*(vn(vec2(P.y*0.03, 2.0)) - 0.5)); c += uSeamCol*uSeam*(exp(-d*0.9)*1.4 + exp(-d*0.045)*0.32)*(0.75 + 0.5*vn(vec2(P.y*0.012, uTime*2.0))); }
  vec4 tp = texture(uTop, S); c = c*(1.0 - tp.a) + tp.rgb; c += texture(uTopGlow, S).rgb*1.2 + soft(uTopGlow, S, 5.0)*1.5 + textureLod(uTopGlow, S, 2.0).rgb*0.5;
  if(uGust > 0.0){ vec2 gp = vec2(S.x*0.6 - uTime*2.4, S.y*1.8 + 0.5*sin(S.x*3.0 + uTime*2.0)); float n = fbm(gp*3.2), fr = S.x + 0.55*(n - 0.5) + 0.12*sin(S.y*5.0), v = smoothstep(-0.12, 0.28, uGust*4.0 - 0.25 - fr)*(1.0 - smoothstep(-0.12, 0.28, uGust*4.0 - 2.3 - fr)); float st = vn(vec2(gp.x*9.0, gp.y*46.0)); c = mix(c, uGustCol*(0.62 + 0.7*n) + (uGustCol*0.6 + 0.2)*smoothstep(0.62, 0.9, st)*0.6, v); }
  c = mix(c, uFadeCol, uFade);
  c = c/(1.0 + 0.22*c); c = pow(c, vec3(0.92)); vec2 vq = S - 0.5; c *= 1.0 - 0.8*dot(vq, vq);
  vec2 WS = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uRes; vec4 wd = texture(uWords, WS); float ws = textureLod(uWords, WS, 4.0).a; c *= 1.0 - 0.86*smoothstep(0.0, 0.2, ws); c = mix(c, wd.rgb/max(wd.a, 0.001), wd.a) + soft(uWords, WS, 5.0)*0.6;
  c += (h1(gl_FragCoord.xy + uSeed*7.0) - 0.5)*0.020*(0.35 + c) + (h1(gl_FragCoord.yx + uSeed*3.0) - 0.5)/255.0*2.0; o = vec4(max(c, 0.0), 1.0);
}`;

export function makeGL(canvas) {
  const gl = canvas.getContext('webgl2', { preserveDrawingBuffer: true, antialias: false, premultipliedAlpha: false }); gl.getExtension('EXT_color_buffer_float');
  const prog = (fs) => { const p = gl.createProgram(); for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); gl.attachShader(p, s); }
    gl.bindAttribLocation(p, 0, 'aPos'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p)); return p; };
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  const tex = (src, mips) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, mips ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    if (src) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src); if (mips) gl.generateMipmap(gl.TEXTURE_2D); } return t; };
  const locs = new Map(); const set = (p, u) => { let unit = 0; if (!locs.has(p)) locs.set(p, {}); const at = locs.get(p); for (const [k, v] of Object.entries(u)) { if (v == null) continue; const loc = k in at ? at[k] : (at[k] = gl.getUniformLocation(p, k)); if (!loc) continue;
    if (v instanceof WebGLTexture) { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, v); gl.uniform1i(loc, unit++); } else if (typeof v === 'number') gl.uniform1f(loc, v); else gl[`uniform${v.length}fv`](loc, v); } };
  const W = canvas.width, H = canvas.height;
  const target = (mips) => { const t = tex(null, mips); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null); const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return [t, f]; };
  const [glassT, glassF] = target(true), pages = [target(false), target(false)], pGlass = prog(GLASS), pAir = prog(AIR), pPage = prog(PAGE), layerTex = {};
  const up = (layers, u) => { gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [name, cv] of Object.entries(layers)) { const t = layerTex[name] || (layerTex[name] = tex(null, true)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); u[name] = t; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); return u; };
  const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return { gl, tex,
    /** One scene into page `n` (0 the page on show, 1 the page under it). */
    scene(n, glassU, airU, layers) { gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, glassF); gl.useProgram(pGlass); set(pGlass, { uRes: [W, H], ...glassU }); quad(); gl.bindFramebuffer(gl.FRAMEBUFFER, pages[n][1]); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, glassT); gl.generateMipmap(gl.TEXTURE_2D); const u = up(layers, { uRes: [W, H], uGlass: glassT, ...airU }); gl.useProgram(pAir); set(pAir, u); quad(); },
    /** The page (or pages), the boards, what stands before them, the words, the lens. */
    page(pageU, layers) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); const u = up(layers, { uRes: [W, H], uPageA: pages[0][0], uPageB: pages[1][0], ...pageU }); gl.useProgram(pPage); set(pPage, u); quad(); } };
}
