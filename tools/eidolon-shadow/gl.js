// EIDOLON-SHADOW: the films' shaders. Each Eidolon has a glass of its own (`GLASSES`); `COMP` is shared: it lays the paper planes over the
// glass (far, middle, near), lets the creature's own light through them, and adds the air (haze, shafts, the weather) and the lens.

const VERT = `#version 300 es
in vec2 aPos; void main(){ gl_Position = vec4(aPos, 0.0, 1.0); }`;
export const COMMON = `#version 300 es
precision highp float;
uniform vec2 uRes; uniform float uTime;
float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
vec2 h2(vec2 p){ p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3))); return fract(sin(p) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*vn(p); p = p*2.03 + 17.1; a *= 0.5; } return s; }
`;
const PANES = `
uniform sampler2D uTexA; uniform vec4 uCam; uniform vec4 uRect; uniform float uCell, uLead;
uniform vec3 uTint; uniform vec2 uLight; uniform float uLightR, uLightI, uAmb; uniform vec3 uLightCol;
uniform vec2 uLight2; uniform float uLight2R, uLight2I; uniform vec3 uLight2Col;
out vec4 o;
vec3 voro(vec2 x, float loose, out vec2 id){
  vec2 n = floor(x), f = fract(x); vec2 mg, mr; float md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = vec2(i,j); vec2 oo = 0.5 + loose*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; float d = dot(r,r); if(d < md){ md = d; mr = r; mg = g; } }
  md = 8.0;
  for(int j=-1;j<=1;j++) for(int i=-1;i<=1;i++){ vec2 g = mg + vec2(i,j); vec2 oo = 0.5 + loose*(h2(n+g)*2.0-1.0); vec2 r = g + oo - f; if(dot(mr-r, mr-r) > 0.00001) md = min(md, dot(0.5*(mr+r), normalize(r-mr))); }
  id = n + mg; return vec3(x + mr, md);
}
vec2 world(){ vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - 0.5*uRes; float c = cos(uCam.w), s = sin(uCam.w); return mat2(c, -s, s, c)*p/uCam.z + uCam.xy; }
vec3 lights(vec2 g){ float d1 = length(g - uLight)/uLightR, d2 = length(g - uLight2)/uLight2R;
  return vec3(uAmb) + uLightCol*uLightI*(1.0/(1.0 + d1*d1) + 0.4*exp(-d1*d1*8.0)) + uLight2Col*uLight2I*(1.0/(1.0 + d2*d2) + 0.4*exp(-d2*d2*8.0)); }
`;

export const GLASSES = {
  // Askel's: a hide of coal. Smoked panes, and the leading between them is molten: the lines burn and the panes are dark, until his heat
  // (`uHeat`) lights them through. The heat goes out from a point in rings (`uPulse`), as a breath goes through a banked fire.
  askel: `
uniform float uHeat, uMolten, uSwell, uMelt; uniform vec4 uPulse, uReach;
// (his breath, uBreath: from where, which way, how far; uBreathB: how wide at the lip, how it opens, how strong. uBlast: the same, coming at us: from where, how far, how strong)
uniform vec4 uBreath, uBreathB, uBlast;
vec3 ember(float k){ return k > 1.0 ? mix(vec3(1.55, 0.86, 0.20), vec3(2.0, 1.75, 1.05), clamp((k - 1.0)*2.0, 0.0, 1.0)) : k > 0.62 ? mix(vec3(1.35, 0.36, 0.035), vec3(1.55, 0.86, 0.20), (k - 0.62)/0.38) : k > 0.28 ? mix(vec3(0.62, 0.075, 0.012), vec3(1.35, 0.36, 0.035), (k - 0.28)/0.34) : mix(vec3(0.07, 0.008, 0.003), vec3(0.62, 0.075, 0.012), max(k, 0.0)/0.28); }
// (a pane of it, q running with the stream, s its streaks: dark at its heart as it cools, its leading burning)
vec3 molten(vec2 q, float k, float s){ vec2 id; vec3 v = voro(q, 0.47, id); float b = v.z; float h = h1(id + 5.1); k += 0.50*(h - 0.5) + 0.75*(s - 0.47); vec3 c = ember(k)*(0.62 + 0.5*h); return mix(c, ember(min(k + 0.42, 1.25)), smoothstep(0.10, 0.015, b)*0.9); }
void main(){
  vec2 g = world(); float px = 1.0/uCam.z; vec2 q = g + vec2(0.0, -uMelt*(30.0 + 120.0*vn(vec2(g.x*0.022, 3.0)))*smoothstep(-60.0, 260.0, g.x - uBreath.x)) + 7.0*vec2(vn(g*0.02 + uTime*0.25), vn(g*0.02 + 40.0 - uTime*0.2));
  vec2 id; vec3 v = voro(q/uCell, 0.46, id); vec2 cw = v.xy*uCell; float bd = v.z*uCell; float r1 = h1(id+3.7), r2 = h1(id+11.3);
  float dp = length(g - uPulse.xy); float ring = uPulse.w*exp(-pow((dp - uPulse.z)/170.0, 2.0)); float heat = uHeat + ring;
  vec3 col = textureLod(uTexA, clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99), 1.5).rgb; float l = dot(col, vec3(0.3, 0.59, 0.11));
  vec3 hue = r1 < 0.36 ? vec3(0.95, 0.30, 0.07) : r1 < 0.66 ? vec3(0.78, 0.13, 0.06) : r1 < 0.88 ? vec3(1.0, 0.56, 0.13) : vec3(0.42, 0.07, 0.10);
  col = mix(col/max(max(col.r, col.g), 0.25), hue, 0.72)*(0.55 + 0.7*r2)*mix(0.55, 1.0, smoothstep(0.05, 0.6, l))*uTint;
  float tex = (0.72 + 0.36*vn(g*0.035 + id) + 0.10*vn(g*0.5))*mix(0.62, 1.0, smoothstep(0.0, uCell*0.22, bd)); vec3 L = lights(cw*0.7 + g*0.3);
  vec3 c = col*tex*L*(0.35 + 0.9*heat);
  c += hue*0.02;                                   // (cold coal: never quite black)
  // (the molten lead: a white-hot thread, its colour spilling on the panes beside it; it flows)
  float flow = 0.45 + 0.75*vn(g*0.013 + vec2(uTime*0.35, -uTime*0.5)) + 0.35*vn(g*0.05 - uTime*0.6); float w = uLead*(0.65 + 0.7*vn(g*0.03 + 9.0)); float hot = uMolten*flow*(0.35 + heat)*(0.35 + 0.65*clamp(dot(L, vec3(0.4)), 0.0, 1.6));
  float line = smoothstep(w + 1.4*px, w*0.35, bd); c *= smoothstep(w*0.4, w*1.9, bd);
  c += line*mix(vec3(0.75, 0.10, 0.02), vec3(1.0, 0.72, 0.26), clamp(hot*0.75, 0.0, 1.0))*hot*1.25; c += vec3(1.0, 0.24, 0.04)*exp(-bd/(w*3.2))*hot*0.32;
  // (the light goes out from him, and comes back to him: uReach, from where, how far, how much of what lies beyond is left)
  float rd = length(g - uReach.xy); c *= mix(1.0, uReach.w, smoothstep(uReach.z*0.72, uReach.z + 60.0, rd + 70.0*(vn(g*0.012) - 0.5)));
  if(uBreathB.z > 0.0){
    vec2 d = g - uBreath.xy; float ca = cos(uBreath.z), sa = sin(uBreath.z); float u = d.x*ca + d.y*sa, y = d.y*ca - d.x*sa; float up1 = max(u, 0.0); float turb = fbm(vec2(up1*0.0065 - uTime*4.6, y*0.009)) - 0.47; float w = uBreathB.x + uBreathB.y*pow(up1, 0.94);
    float lick = fbm(vec2(up1*0.012 - uTime*6.0, y*0.014 + 7.0)); float e = abs(y + turb*w*0.8*smoothstep(0.0, 160.0, up1))/(w*(0.66 + 0.72*lick)); float front = uBreath.w*(0.78 + 0.5*fbm(vec2(y*0.012, uTime*3.0 + 4.0))); float al = smoothstep(front, front - 150.0, u)*smoothstep(-14.0, 10.0, u);
    float m = smoothstep(1.0, 0.80, e)*al; float k = 1.38 - 0.85*e*e - 0.72*up1/800.0 + 0.9*turb; vec3 f = molten(vec2(pow(up1 + 20.0, 0.80)*0.058 - uTime*4.6, y/w*2.9 + turb*2.2), k, fbm(vec2(up1*0.0055 - uTime*7.0, y/w*7.0 + turb*3.0)));
    c += vec3(1.0, 0.34, 0.05)*exp(-max(e - 0.9, 0.0)*2.4)*smoothstep(front + 160.0, front - 200.0, u)*smoothstep(-160.0, 60.0, u)*0.30*uBreathB.z; c = mix(c, f*0.92*uBreathB.z, m);
  }
  if(uBlast.w > 0.0){
    vec2 d = g - uBlast.xy; float rr = length(d), an = atan(d.y, d.x); float tn = fbm(vec2(an*2.2 + 3.0, log(rr + 30.0)*2.0 - uTime*3.4)); float R = uBlast.z*(0.62 + 0.85*tn); float m = smoothstep(R, R*0.86, rr); float k = 1.35 - 1.15*rr/max(uBlast.z*0.55, 700.0) + 1.1*(tn - 0.47); k = max(k, 0.40 + 0.9*(tn - 0.4));
    vec3 f = molten(vec2(log(rr + 90.0)*3.0 - uTime*4.2, an*5.6 + 2.6*(tn - 0.5)), k, fbm(vec2(log(rr + 90.0)*2.2 - uTime*4.4, an*11.0))); c += vec3(1.0, 0.34, 0.05)*exp(-max(rr/R - 1.0, 0.0)*4.0)*0.35*uBlast.w; c = mix(c, f*0.92*uBlast.w, m*min(1.0, uBlast.w));
  }
  o = vec4(c, 1.0);
}`,
  // Nivra's: the ice of a mere, cut in long slabs, one bed on another, as a lake lays its winters down. Night and pearl over the water's line
  // (`uDeep.x`), bottle green under it and black at the bottom (`uDeep.y` below); the leading is thin and dark with a pale thread in it, breath
  // hangs frozen in it as strings of discs, light comes down in slow nets; and it cracks (`uCrack`: where, how far, how bright).
  nivra: `
uniform vec4 uCrack, uDeep; uniform float uNet, uBubble, uFrostAll, uAwake; uniform vec3 uFrostAt;
float crack(vec2 g, vec4 k){ vec2 d = g - k.xy; float r = length(d); if(r > k.z + 60.0) return 0.0; float a = atan(d.y, d.x) + 0.35*(vn(g*0.012) - 0.5) + 0.16*(vn(g*0.05) - 0.5); float n = 9.0; float s = (a/6.2832 + 0.5)*n; float id = floor(s); float off = h1(vec2(id, 7.0))*0.6 + 0.2;
  float w = abs(fract(s) - off)*6.2832/n*r; float len = k.z*(0.45 + 0.55*h1(vec2(id, 3.0))); float m = smoothstep(2.6 + 3.0/(1.0 + r*0.01), 0.3, w)*smoothstep(len, len - 40.0, r);
  float s2 = (a*1.7/6.2832 + 0.5)*13.0; float w2 = abs(fract(s2) - 0.5)*6.2832/22.0*r; m = max(m, 0.55*smoothstep(2.0, 0.3, w2)*smoothstep(k.z*0.55, k.z*0.4, r)*smoothstep(40.0, 120.0, r));
  float ring = abs(r - k.z*0.32 - 26.0*vn(vec2(a*3.0, 1.0))); m = max(m, 0.5*smoothstep(2.4, 0.4, ring)*step(0.4, vn(vec2(a*4.0, 5.0)))*step(60.0, k.z)); return m*k.w; }
void main(){
  vec2 g = world(); float px = 1.0/uCam.z; float under = smoothstep(-3.0, 3.0, g.y - uDeep.x); float dep = clamp((g.y - uDeep.x)/uDeep.y, 0.0, 1.0);
  vec2 q = g + vec2(0.0, 26.0*(vn(vec2(g.x*0.0045, g.y*0.002)) - 0.5) + 9.0*vn(g*0.02));
  vec2 k = vec2(mix(0.62, 0.34, under), 1.0); vec2 id; vec3 v = voro(q*k/uCell, 0.40, id); vec2 cw = v.xy*uCell/k; float bd = v.z*uCell; float r1 = h1(id+3.7), r2 = h1(id+11.3);
  vec3 tx = textureLod(uTexA, clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99), 1.5).rgb; float l = dot(tx, vec3(0.3, 0.59, 0.11));
  vec3 sky = r1 < 0.4 ? vec3(0.10, 0.27, 0.30) : r1 < 0.7 ? vec3(0.17, 0.40, 0.40) : r1 < 0.9 ? vec3(0.48, 0.68, 0.62) : vec3(0.16, 0.22, 0.36); sky *= 0.6 + 0.8*l;
  vec3 deep = r1 < 0.45 ? vec3(0.03, 0.30, 0.26) : r1 < 0.75 ? vec3(0.05, 0.42, 0.34) : r1 < 0.93 ? vec3(0.02, 0.18, 0.22) : vec3(0.40, 0.72, 0.58); deep *= mix(1.15, 0.24, pow(dep, 0.7));
  vec3 col = mix(sky, deep, under)*(0.7 + 0.55*r2)*uTint; vec3 L = lights(cw*0.6 + g*0.4);
  float bed = 0.86 + 0.14*sin(q.y*0.34 + 3.0*vn(g*0.01)); float tex = (0.74 + 0.34*vn(vec2(g.x*0.012, g.y*0.05) + id) + 0.08*vn(g*0.4))*mix(1.0, bed, under)*mix(0.66, 1.0, smoothstep(0.0, uCell*0.2, bd));
  vec3 c = col*tex*L;
  // (the net of light the water throws)
  if(uNet > 0.0){ vec2 n = g*0.011 + vec2(0.0, uTime*0.10); float a = vn(n + uTime*0.11), b = vn(n*1.3 - uTime*0.09 + 7.0); float net = pow(1.0 - abs(a - b), 14.0); c += vec3(0.35, 0.85, 0.68)*net*uNet*under*(1.0 - 0.75*dep)*(0.3 + L*0.4); }
  float w = uLead; c *= smoothstep(w*0.3, w*1.5, bd); c += vec3(0.55, 0.85, 0.75)*smoothstep(1.3*px + 0.5, 0.0, bd)*(0.10 + 0.5*uAwake)*clamp(dot(L, vec3(0.4)), 0.1, 1.5)*mix(0.5, 1.0, under);
  // (breath frozen on its way up: strings of pale discs)
  if(uBubble > 0.0){ vec2 b = vec2(g.x/150.0, 0.0); float ci = floor(b.x); if(h1(vec2(ci, 21.0)) < 0.62){ float x = (fract(b.x) - 0.2 - 0.6*h1(vec2(ci, 4.0)))*150.0; float sp = 30.0 + 26.0*h1(vec2(ci, 8.0)); float yi = floor(g.y/sp); float r = (7.0 + 24.0*h1(vec2(ci, yi)))*step(0.25, h1(vec2(yi, ci + 5.0))); vec2 e = vec2(x + 8.0*(h1(vec2(yi, ci)) - 0.5), (fract(g.y/sp) - 0.5)*sp*2.6); float d = length(e);
    if(r > 0.0){ float disc = smoothstep(r, r - 2.5, d); c += vec3(0.40, 0.70, 0.60)*(disc*0.22 + smoothstep(3.0, 0.0, abs(d - r + 2.0))*0.5)*uBubble*under*(1.0 - 0.6*dep)*clamp(dot(L, vec3(0.5)), 0.0, 1.4); } } }
  float cr = max(crack(g, uCrack), 0.0); c += vec3(0.80, 1.0, 0.92)*cr; c += vec3(0.10, 0.34, 0.28)*uCrack.w*exp(-length(g - uCrack.xy)/(uCrack.z*0.5 + 40.0));
  // (rime closing over everything from a point)
  if(uFrostAll > 0.0){ float d = length(g - uFrostAt.xy); float n = fbm(g*0.014 + 3.0); float e = smoothstep(0.0, 130.0, uFrostAt.z - d + (n - 0.5)*260.0); vec2 fi; vec3 fv = voro(g/46.0 + 0.4*n, 0.46, fi); vec2 fq = (g/46.0 + 0.4*n - fv.xy)*46.0; float fa = abs(mod(atan(fq.y, fq.x) + 6.28*h1(fi), 1.0472) - 0.5236); float arm = smoothstep(2.2, 0.3, abs(length(fq)*sin(fa))); float barb = smoothstep(0.35, 0.1, abs(fract(length(fq)*(cos(fa) - 1.1*sin(fa))/8.0) - 0.5))*smoothstep(12.0, 3.0, length(fq)*sin(fa));
    c = mix(c, c*0.35 + vec3(0.46, 0.76, 0.68)*(0.30 + 0.35*n + 0.45*max(arm, barb*0.7)), e*uFrostAll); }
  o = vec4(c, 1.0);
}`,
  // Gorm's, for his three attacks: a sky, so that he has something to be large against. Tall panes in thin leads, a sun, weather and far mountains leaded in them,
  // all of it softened by the haze between us and them, and darker towards the edges. `uPal`: 1 dusk, 2 a cold morning, 3 a green valley; `uHor`: the line of the ground.
  titan: `
uniform float uPal, uHor, uSoft, uCloud, uSunR; uniform vec3 uAir;
vec3 pick(vec3 a, vec3 b, vec3 c){ return uPal < 1.5 ? a : uPal < 2.5 ? b : c; }
float ridge(float x, float s){ return 0.50*vn(vec2(x*0.0042 + s, s)) + 0.27*(1.0 - abs(2.0*vn(vec2(x*0.011 + s, s + 4.0)) - 1.0)) + 0.13*(1.0 - abs(2.0*vn(vec2(x*0.027, s + 9.0)) - 1.0)) + 0.05*vn(vec2(x*0.08, s)); }
float weather(vec2 p){ return fbm(vec2(p.x*0.0021 + uTime*0.006, p.y*0.0085) + 3.0 + uPal*7.0); }
vec3 sky(vec2 p){
  vec3 top = pick(vec3(0.120, 0.060, 0.170), vec3(0.055, 0.110, 0.220), vec3(0.045, 0.110, 0.070)), mid = pick(vec3(0.62, 0.23, 0.17), vec3(0.32, 0.43, 0.54), vec3(0.30, 0.42, 0.15)), sun = pick(vec3(1.35, 0.78, 0.32), vec3(1.25, 1.10, 0.84), vec3(1.15, 1.08, 0.52));
  float h = clamp((uHor - p.y)/980.0, 0.0, 1.0); vec3 c = mix(mid, top, smoothstep(0.05, 0.95, h)); c = mix(c, uAir, 0.60*smoothstep(0.30, 0.0, h));
  float d = length((p - uLight)*vec2(1.0, 0.86))/uLightR; c += sun*(0.62*exp(-d*d*2.2) + 0.30/(1.0 + d*d*3.0))*uLightI; float w = weather(p); vec3 cl = mix(top*1.6, sun*0.75, 0.30 + 0.55*exp(-d*1.1)); return mix(c, cl, uCloud*smoothstep(0.50, 0.62, w)*0.72); }
void main(){
  vec2 g = world(); float px = 1.0/uCam.z; vec2 q = g + vec2(10.0*(vn(g*0.010) - 0.5), 0.0); vec2 k = vec2(1.0, 0.27); vec2 id; vec3 v = voro(q*k/uCell, 0.44, id); vec2 cw = v.xy*uCell/k; float bd = v.z*uCell; float r1 = h1(id + 3.7), r2 = h1(id + 11.3);
  vec3 L = vec3(1.0); vec3 pane = sky(mix(cw, g, 0.35))*(0.78 + 0.44*r1), soft = sky(g); pane = mix(pane, pane.gbr*0.5 + pane*0.6, 0.14*(r2 - 0.3)); float lead = bd;
  // (the sun's own ring, and the edges of the weather)
  float rs = abs(length(g - uLight) - uSunR); lead = min(lead, rs); if(length(g - uLight) < uSunR){ pane *= 1.22; } float wv = weather(g); if(uCloud > 0.0) lead = min(lead, abs(wv - 0.56)*170.0 + 0.6);
  // (three ranks of mountains, each paler than the one before it)
  for(int i=0;i<3;i++){ float fi = float(i); float y = uHor + 10.0 - (300.0 - fi*92.0)*ridge(g.x*(1.0 + 0.25*fi), 2.0 + fi*5.0 + uPal*3.0); if(g.y > y - 2.0){ lead = min(abs(g.y - y)*0.8, mix(lead, bd, step(y + 3.0, g.y))); vec3 rock = pick(vec3(0.20, 0.085, 0.12), vec3(0.13, 0.19, 0.27), vec3(0.09, 0.17, 0.08)); float low = clamp((g.y - y)/210.0, 0.0, 1.0); vec3 c = mix(rock*(0.75 + 0.5*r1), uAir, clamp(0.60 - 0.20*fi + 0.50*low, 0.0, 1.0)); if(g.y > y){ pane = c*(0.90 + 0.25*r2); soft = c; } } }
  float tex = 0.86 + 0.20*vn(vec2(g.x*0.05, g.y*0.006) + id) + 0.06*vn(g*0.45); vec3 c = mix(pane*tex, soft, uSoft);
  float w = uLead; c *= mix(1.0, smoothstep(w*0.35, w*1.35 + px, lead), 0.80*(1.0 - 0.55*uSoft)); c += soft*0.10*smoothstep(w*2.6, w*1.2, lead)*step(w*1.2, lead);
  vec2 e = gl_FragCoord.xy/uRes - 0.5; c *= mix(1.0, 0.36, smoothstep(0.16, 0.62, length(e*vec2(1.05, 0.92)))); o = vec4(c*uTint, 1.0);
}`,
  // Gorm's: a wall. Thick chunks of cast glass, laid in courses as his masons laid stone, in wide grey mortar; each chunk's face chipped so it
  // catches the light on its edges. Moss and grey and thin dawn gold; an ember lit in the hearts of some (`uCoal`), from the ground up. The courses
  // grind along each other when he moves (`uGrind`: how far; `uQuake`: how they tremble), and dawn after dawn goes over them (`uDawn`).
  gorm: `
uniform float uCoal, uGrind, uQuake, uDawn, uGround;
void main(){
  vec2 g = world(); float px = 1.0/uCam.z; float ch = uCell*0.60;
  vec2 q = g + vec2(0.0, 0.13*uCell*(vn(vec2(g.x*0.010, g.y*0.004)) - 0.5));
  float row = floor(q.y/ch); float ry = q.y - row*ch; float x = q.x + uCell*(h1(vec2(row, 3.0))*1.7 + uGrind*(h1(vec2(row, 8.0)) - 0.5)*2.0) + uQuake*uCell*0.05*sin(uTime*47.0 + row*2.3);
  float wide = uCell*(0.85 + 0.75*h1(vec2(row, 21.0))); float i0 = floor(x/wide), col0 = i0;
  float a = (i0 + 0.42*(h1(vec2(i0, row)) - 0.5))*wide, b = (i0 + 1.0 + 0.42*(h1(vec2(i0 + 1.0, row)) - 0.5))*wide;
  if(x < a){ col0 = i0 - 1.0; b = a; a = (col0 + 0.42*(h1(vec2(col0, row)) - 0.5))*wide; } else if(x > b){ col0 = i0 + 1.0; a = b; b = (col0 + 1.0 + 0.42*(h1(vec2(col0 + 1.0, row)) - 0.5))*wide; }
  vec2 id = vec2(col0, row); float s1 = (h1(vec2(col0, row) + 2.0) - 0.5)*0.22, s2 = (h1(vec2(col0 + 1.0, row) + 2.0) - 0.5)*0.22; vec2 lo = vec2(x - a + s1*(ry - ch*0.5), ry), hi = vec2(b - x - s2*(ry - ch*0.5), ch - ry);
  float cut = uCell*(0.10 + 0.20*h1(id + 4.0)); vec2 cn = min(lo, hi); float bd = min(min(cn.x, cn.y), (cn.x + cn.y - cut)*0.707) - uCell*0.035*vn(g*6.0/uCell);
  float m = uLead*(0.8 + 0.5*vn(g*0.02)); vec2 mid = vec2(x - (a + b)*0.5, ry - ch*0.5); vec2 cw = vec2(q.x - mid.x, (row + 0.5)*ch); float r1 = h1(id + 3.7), r2 = h1(id + 11.3);
  vec3 tx = textureLod(uTexA, clamp((cw - uRect.xy)/uRect.zw, 0.01, 0.99), 1.5).rgb; float l = dot(tx, vec3(0.3, 0.59, 0.11));
  vec3 hue = r1 < 0.26 ? vec3(0.24, 0.33, 0.14) : r1 < 0.54 ? vec3(0.37, 0.42, 0.38) : r1 < 0.76 ? vec3(0.12, 0.23, 0.16) : r1 < 0.93 ? vec3(0.66, 0.62, 0.42) : vec3(0.50, 0.34, 0.13);
  // (its face: a few flat breaks, and a chipped edge all round that takes the light)
  vec2 fid; vec3 fv = voro(vec2(x, q.y)/(uCell*0.46) + id*7.0, 0.5, fid); float facet = 0.80 + 0.42*(h1(fid + id) - 0.35); float chip = smoothstep(uCell*0.17, uCell*0.02, bd - m); vec2 dir = normalize(vec2(lo.x < hi.x ? -1.0 : 1.0, lo.y < hi.y ? -1.0 : 1.0)/(0.02*uCell + max(cn, 0.0)));
  float face = dot(dir, normalize(uLight - g + vec2(0.01))); vec3 L = lights(cw*0.65 + g*0.35);
  vec3 c = hue*(0.6 + 0.7*r2)*(0.7 + 0.7*l)*facet*uTint*L*uDawn; c *= mix(1.0, 0.72 + 0.95*max(face, -0.2), chip*0.8); c += vec3(0.75, 0.72, 0.52)*smoothstep(1.6*px, 0.0, abs(fv.z*uCell*0.46))*0.05*L*uDawn;
  // (the coals in it)
  float up = smoothstep(uGround - 900.0/(0.2 + uCoal), uGround + 200.0, cw.y); float lit = step(1.0 - 0.55*uCoal, h1(id + 31.0))*(0.35 + 0.65*up)*(0.65 + 0.35*sin(uTime*1.7 + 9.0*r2)); vec2 hq = mid/vec2(b - a, ch); c += vec3(1.0, 0.40, 0.07)*lit*exp(-dot(hq, hq)*5.0)*facet*min(uCoal*1.4, 1.2)*0.85;
  // (the mortar: grey, rough, a little light on it)
  vec3 mo = vec3(0.030, 0.034, 0.030)*(0.7 + 0.5*vn(g*0.12))*(0.35 + dot(L, vec3(0.35)))*(0.4 + 0.6*uDawn) + vec3(1.0, 0.35, 0.06)*lit*0.04; c = mix(mo, c, smoothstep(m - 1.2*px, m + 1.6*px + 1.0, bd));
  o = vec4(c, 1.0);
}`,
};

const COMP = COMMON + `
uniform sampler2D uGlass, uFar, uMid, uNear, uGlow, uWords; uniform vec2 uLightS, uWind; uniform float uHaze, uShaft, uSnow, uEmber, uSilt, uSeed, uWarp, uFade, uFlash, uKeep; uniform vec3 uDusk, uFarTint, uFlashCol, uEdge; uniform vec4 uRing; // (a ring of pushed air: where, how wide, how strongly it bends what is seen through it)
out vec4 o;
vec3 soft(sampler2D t, vec2 uv, float j){ vec2 jt = (h2(gl_FragCoord.xy + j) - 0.5)/uRes*24.0;
  return textureLod(t, uv + jt*0.5, 3.5).rgb*0.3 + textureLod(t, uv + jt, 4.7).rgb*0.3 + textureLod(t, uv + jt*2.0, 6.0).rgb*0.4; }
void main(){
  vec2 uv = gl_FragCoord.xy/uRes; vec2 dp = vec2(uv.x*uRes.x/uRes.y, uv.y);
  if(uWarp > 0.0){ float y = uv.y; uv += uWarp*0.0045*vec2(vn(vec2(dp.x*7.0, y*16.0 - uTime*2.4)) - 0.5, vn(vec2(dp.x*9.0 + 30.0, y*14.0 - uTime*2.0)) - 0.5); }
  if(uRing.w > 0.0){ vec2 rd = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uRing.xy; float rl = length(rd), rw = 26.0 + uRing.z*0.12, rk = (rl - uRing.z)/rw; vec2 rn = rd/max(rl, 1.0); uv -= vec2(rn.x, -rn.y)*uRing.w*rk*exp(-rk*rk)/uRes; }
  vec2 suv = vec2(uv.x, 1.0 - uv.y); vec3 glass = texture(uGlass, uv).rgb, bloom = soft(uGlass, uv, 0.0);
  vec4 fr = texture(uFar, suv); float far = fr.a; float mid = texture(uMid, suv).a; vec4 glow = texture(uGlow, suv); float near = texture(uNear, suv).a; float mS = textureLod(uMid, suv, 3.0).a*0.5 + textureLod(uMid, suv, 4.5).a*0.5;
  float dust = fbm(dp*2.6 + uTime*vec2(0.03, -0.05)) * fbm(dp*5.0 - vec2(uTime*0.04, uTime*0.06) + 9.0); vec3 c = glass + bloom*dust*uHaze*2.0;
  vec2 L = vec2(uLightS.x, uRes.y - uLightS.y)/uRes; vec3 sh = vec3(0.0); float jit = h1(gl_FragCoord.xy + uSeed);
  for(int i=0;i<10;i++){ float k = (float(i) + jit)/10.0; vec2 q = mix(uv, L, k*0.55); vec2 qs = vec2(q.x, 1.0 - q.y);
    sh += textureLod(uGlass, q, 2.5).rgb*(1.0 - textureLod(uMid, qs, 2.0).a)*(1.0 - 0.6*textureLod(uFar, qs, 2.0).a)*(1.0 - k*0.6); }
  sh = sh/10.0*uShaft*(0.55 + 0.9*dust); c += sh;
  c = mix(c, uFarTint*(1.0 + fr.r/max(far, 0.01)*2.0) + bloom*0.16 + sh*0.25, far*0.97);
  c = mix(c, bloom*(1.0 - mS)*0.5*uHaze + uEdge*(1.0 - mS)*0.35, mid);
  vec3 gb = soft(uGlow, suv, 5.0); c += glow.rgb*1.15 + gb*mix(0.85, 0.24*(1.0 - uKeep), mid) + textureLod(uGlow, suv, 2.0).rgb*0.4*(1.0 - uKeep*mid); // (uKeep: how far a figure keeps its black before a light behind it)
  if(uSnow > 0.0) for(int i=0;i<4;i++){ float fi = float(i); float sc = 15.0 - fi*3.4; vec2 gp = dp*sc + vec2(-uWind.x, uWind.y)*uTime*(0.25 + fi*0.16) + fi*13.0; gp.x += 0.35*sin(gp.y*1.3 + uTime*0.7 + fi);
    vec2 ci = floor(gp), d = fract(gp) - 0.5 - (h2(ci + fi)*0.62 - 0.31); float on = step(1.0 - 0.62*uSnow, h1(ci + 9.0)); float m = smoothstep(0.088 - 0.010*fi, 0.016, length(d))*on; c = mix(c, bloom*0.9 + vec3(0.36, 0.5, 0.56)*(0.35 + 0.65*min(1.0, dot(bloom, vec3(1.2)))), m*(0.55 - 0.06*fi)); }
  // (embers: they climb, wander and go out; the near ones are streaks)
  if(uEmber > 0.0) for(int i=0;i<4;i++){ float fi = float(i); float sc = 17.0 - fi*3.6; vec2 gp = dp*sc - vec2(uWind.x, uWind.y)*uTime*(0.5 + fi*0.3) + fi*17.0; gp.x += 0.4*sin(gp.y*0.9 + uTime*(0.8 + 0.2*fi) + fi*2.0);
    vec2 ci = floor(gp), d = fract(gp) - 0.5 - (h2(ci + fi)*0.6 - 0.3); vec2 dir = normalize(uWind + vec2(0.0001, 0.3)); d = vec2(dot(d, vec2(dir.y, -dir.x)), dot(d, dir)/(1.0 + 0.7*length(uWind))); float on = step(1.0 - 0.42*uEmber, h1(ci + 5.0));
    float tw = 0.55 + 0.45*sin(uTime*(5.0 + 6.0*h1(ci)) + 20.0*h1(ci + 2.0)); float r = length(d); c += on*tw*(vec3(1.0, 0.55, 0.16)*smoothstep(0.05, 0.008, r)*1.5 + vec3(1.0, 0.24, 0.04)*smoothstep(0.17, 0.0, r)*0.20); }
  // (silt in deep water: motes that hang and turn)
  if(uSilt > 0.0) for(int i=0;i<3;i++){ float fi = float(i); float sc = 13.0 - fi*3.4; vec2 gp = dp*sc + uWind*uTime*(0.12 + 0.08*fi) + fi*11.0 + 0.5*vec2(sin(uTime*0.3 + fi), cos(uTime*0.23 + fi*2.0)); vec2 ci = floor(gp), d = fract(gp) - 0.5 - (h2(ci + fi)*0.6 - 0.3);
    float on = step(1.0 - 0.5*uSilt, h1(ci + 3.0)); c += on*smoothstep(0.06 + 0.02*fi, 0.0, length(d))*(bloom*0.8 + vec3(0.03, 0.07, 0.07))*(0.6 + 0.4*sin(uTime + 9.0*h1(ci))); }
  c += uFlashCol*uFlash*(1.0 - 0.88*mid); c = mix(c, vec3(0.0), near);
  c = min(c/(1.0 + 0.22*c), 1.0); c = pow(max(c, 0.0), vec3(0.94)); vec2 vq = vec2(gl_FragCoord.xy/uRes) - 0.5; c *= 1.0 - 0.85*dot(vq, vq);
  vec2 WS = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y)/uRes; vec4 wd = texture(uWords, WS); float ws = textureLod(uWords, WS, 4.0).a; c *= 1.0 - 0.78*smoothstep(0.0, 0.28, ws);
  c = mix(c, wd.rgb/max(wd.a, 0.001), wd.a) + soft(uWords, WS, 5.0)*0.55; c *= pow(vec3(1.0 - uFade), uDusk);
  c += (h1(gl_FragCoord.xy + uSeed*7.0) - 0.5)*0.016*(0.35 + c) + (h1(gl_FragCoord.yx + uSeed*3.0) - 0.5)/255.0*2.0;
  o = vec4(max(c, 0.0), 1.0);
}`;

/** What a film does to its finished picture, by its glass's name (none, for most): `uPic` the picture, `o` what is shown. */
export const POSTS = {};

export function makeGL(canvas, glass) {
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
  const W = canvas.width, H = canvas.height, t = tex(null, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, W, H, 0, gl.RGBA, gl.HALF_FLOAT, null);
  const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
  const pGlass = prog(COMMON + PANES + GLASSES[glass]), pComp = prog(COMP), pPost = POSTS[glass] ? prog(COMMON + 'uniform sampler2D uPic; out vec4 o;' + POSTS[glass]) : null, layerTex = {}; let pic, f2; if (pPost) { pic = tex(null, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, W, H, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); f2 = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f2); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, pic, 0); } const quad = () => gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  return { tex, draw(G, C, layers, under = {}) {
    // (`under`: planes the glass itself reads, as `uLit`, where a film paints its light)
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); for (const [name, cv] of Object.entries(under)) { const x = layerTex[name] || (layerTex[name] = tex(null, true)); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); G[name] = x; } gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.viewport(0, 0, W, H); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.useProgram(pGlass); set(pGlass, { uRes: [W, H], ...G }); quad();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, t); gl.generateMipmap(gl.TEXTURE_2D);
    const u = { uRes: [W, H], uGlass: t, ...C }; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    for (const [name, cv] of Object.entries(layers)) { const x = layerTex[name] || (layerTex[name] = tex(null, true)); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cv); gl.generateMipmap(gl.TEXTURE_2D); u[name] = x; }
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.useProgram(pComp); set(pComp, u); if (pPost) gl.bindFramebuffer(gl.FRAMEBUFFER, f2); quad();
    if (pPost) { gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.useProgram(pPost); set(pPost, { uRes: [W, H], uPic: pic, ...C }); quad(); } } };
}
