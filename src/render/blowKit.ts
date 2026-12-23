// EIDOLON-RESTAGE (docs/notes/eidolon-restage.md): what the blow after a call's film is drawn with, whatever its element (`blowView.ts` the scene;
// `blowFire.ts`, `blowIce.ts` the elements): the dark and its lights; one batch of small things (flames, embers, light, smoke, blocks and chips of
// ice, cracks); the bodies of the struck; the numbers; and the shaders' keeping. Every shader is made once and drawn, unseen, while the heroes are placed.
import { Buffer, BufferUsage, Container, Geometry, Mesh, MeshGeometry, Rectangle, Shader, Sprite, Texture } from 'pixi.js';

export const ES3 = '#version 300 es\n';
export const VERT = `
in vec2 aPosition; in vec2 aUV; out vec2 vUV;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main(){ vUV = aUV; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;
export const NOISE = `
float h1(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f);
  return mix(mix(h1(i), h1(i+vec2(1,0)), f.x), mix(h1(i+vec2(0,1)), h1(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ return 0.54*vn(p) + 0.29*vn(p*2.03+17.1) + 0.17*vn(p*4.1+5.7); }
vec3 fire(float h){ // black, deep red, orange, amber, near white
  vec3 c = mix(vec3(0.10,0.01,0.0), vec3(0.72,0.09,0.01), smoothstep(0.02,0.28,h));
  c = mix(c, vec3(1.0,0.36,0.04), smoothstep(0.24,0.52,h));
  c = mix(c, vec3(1.0,0.72,0.22), smoothstep(0.48,0.76,h));
  return mix(c, vec3(1.0,0.96,0.78), smoothstep(0.76,1.0,h)); }`;

/** The dark over the whole screen, its lights cut out of it and warmed (`uL`: x, y, radius, strength, in screen px). */
export const DARK_N = 12;
const DARK_V = `
in vec2 aPosition; in vec2 aUV; out vec4 vC;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
uniform vec2 uScreen; uniform float uDark; uniform vec4 uL[${DARK_N}]; uniform vec3 uGlow; uniform float uFoot;
void main(){
  // (worked out at the corners of a fine grid, not at every pixel: its lights are soft, and it covers the whole screen every frame)
  vec2 p = aUV * uScreen; float lit = 0.0, warm = 0.0;
  for(int i=0;i<${DARK_N};i++){ vec4 l = uL[i]; if(l.w <= 0.0) break; vec2 d = (p - l.xy) / l.z; d.y *= 1.35; float k = max(0.0, 1.0 - dot(d,d)); lit += k*l.w; warm += k*k*l.w; }
  // (coals under it all: a breath of ember light from the ground up)
  float a = uDark * (0.955 - 0.05*aUV.y) * (1.0 - min(0.93, lit));
  vC = vec4(vec3(0.020,0.008,0.010) * a + uGlow * (min(1.0, warm) * 0.15 * uDark + uFoot * uDark * 0.05 * aUV.y * aUV.y), a);
  gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0);
}`;
const DARK = `
precision mediump float; in vec4 vC; out vec4 o; void main(){ o = vC; }`;

/** The batch: `aP` kind, seed, heat, strength. 0 a flame standing on its foot; 1 an ember; 2 a soft light; 3 smoke; 4 the blow's ring; 5 a stretch of a wall of
 *  fire on its foot. Of ice: 6 a block standing on its foot (heat: how cracked), 7 a chip, 8 a crack along x (heat: how far it has run). 9 a bolt along x (heat: how far
 *  it has leapt). 10 a shaft of light standing on its foot; 11 a shadow lying along x from what throws it. 12 a torn sprig of heather along x; 13 a chain along x, its seed how many times as long as it is thick (below nothing: no hook at its end); 14 a tear in the ground with light in it (heat: how bright); 15 a hand reaching up, black, standing on its wrist. `uCold` is whose light, smoke and embers they are: 0 fire's,
 *  1 ice's, 2 the dawn's, 3 lightning's, 4 stone's (snow and dust), 5 the heath's (its embers from heather through pale blue to bone, its light from pale blue to the low sun's by their heat), 6 the black sun's (lightning's, turned to violet). */
const BITS_V = `
in vec2 aPosition; in vec2 aUV; in vec4 aP; out vec2 vUV; out vec4 vP;
uniform mat3 uProjectionMatrix; uniform mat3 uWorldTransformMatrix; uniform mat3 uTransformMatrix;
void main(){ vUV = aUV; vP = aP; gl_Position = vec4((uProjectionMatrix * uWorldTransformMatrix * uTransformMatrix * vec3(aPosition, 1.0)).xy, 0.0, 1.0); }`;
const BITS = `
precision highp float; in vec2 vUV; in vec4 vP; out vec4 o; uniform float uT, uCold;
${NOISE}
vec3 of(vec3 f, vec3 i, vec3 g, vec3 v, vec3 s){ return uCold < 0.5 ? f : uCold < 1.5 ? i : uCold < 2.5 ? g : uCold < 3.5 ? v : uCold < 4.5 ? s : uCold < 5.5 ? v : vec3(v.b*0.56, v.g*0.42, v.b); }
float cell(vec2 p){ vec2 i = floor(p), f = fract(p); float a = 9.0, b = 9.0; for(int y=-1;y<=1;y++) for(int x=-1;x<=1;x++){ vec2 g = vec2(x,y); vec2 r = g + vec2(h1(i+g), h1(i+g+17.0)) - f; float d = dot(r,r); if(d < a){ b = a; a = d; } else if(d < b) b = d; } return sqrt(b) - sqrt(a); }
void main(){
  float k = vP.x, a = 0.0; vec3 c = vec3(0.0); vec2 q = vUV*2.0-1.0; float add = 0.0;
  if(k < 0.5){
    float up = 1.0 - vUV.y; float n = fbm(vec2(q.x*1.7 + vP.y*7.0, vUV.y*2.6 + uT*2.7 + vP.y*31.0)); float n2 = vn(vec2(q.x*5.0+vP.y*3.0, vUV.y*6.0 + uT*5.0));
    float x = q.x + (n-0.5)*1.25*up; float wide = 0.62*(1.0-up*0.86)*smoothstep(0.0,0.14,up+0.06);
    float d = 1.0 - abs(x)/max(0.02,wide) - up*0.35 + (n-0.45)*1.1 + (n2-0.5)*0.35; d *= smoothstep(1.0,0.72,up);
    a = smoothstep(0.06,0.24,d)*vP.w; float h = clamp(d*0.75 + 0.30*(1.0-up) , 0.0, 1.0)*vP.z; h = mix(h, floor(h*6.0+0.5)/6.0, 0.5); c = fire(h); add = 0.35;
  } else if(k < 1.5){ float r = length(q); a = smoothstep(1.0,0.15,r)*vP.w; c = of(fire(clamp(vP.z*(1.25-r*0.7),0.0,1.0)), mix(vec3(0.45,0.80,1.0), vec3(1.0), vP.z), mix(vec3(1.0,0.62,0.22), vec3(1.0,0.90,0.60), vP.z), mix(vec3(0.25,0.50,1.0), vec3(0.85,0.95,1.0), vP.z), mix(vec3(0.55,0.58,0.64), vec3(0.92,0.96,1.0), vP.z)); add = uCold > 0.5 && uCold < 1.5 ? 0.4 : 0.7; }
  else if(k < 2.5){ float r = max(0.0, 1.0-length(q)); a = r*r*vP.w; c = of(mix(vec3(1.0,0.30,0.05), vec3(1.0,0.74,0.36), vP.z*r), mix(vec3(0.10,0.45,0.75), vec3(0.55,0.92,1.0), vP.z*r), mix(vec3(0.95,0.55,0.16), vec3(1.0,0.84,0.48), vP.z*r), mix(vec3(0.12,0.26,0.95), vec3(0.50,0.74,1.0), vP.z*r), mix(vec3(0.40,0.44,0.52), vec3(0.80,0.86,0.95), vP.z*r)); add = 1.0; }
  else if(k < 3.5){ float n = fbm(q*1.6 + vec2(vP.y*9.0, uT*0.5)); float r = 1.0-length(q)+(n-0.5)*0.9; a = smoothstep(0.1,0.7,r)*vP.w; c = of(mix(vec3(0.05,0.03,0.03), vec3(0.42,0.13,0.05), vP.z*n), mix(vec3(0.35,0.58,0.70), vec3(0.86,0.97,1.0), vP.z*n), mix(vec3(0.45,0.30,0.14), vec3(0.95,0.76,0.42), vP.z*n), mix(vec3(0.05,0.07,0.16), vec3(0.22,0.32,0.62), vP.z*n), mix(vec3(0.24,0.23,0.23), vec3(0.72,0.74,0.78), vP.z*n)); add = 0.0; }
  else if(k > 5.5 && k < 6.5){ // (a rough block of clear ice: spires for a top, flat faces, a bright edge, and its cracks)
    float up = 1.0 - vUV.y; float s = floor(vUV.x*4.0 + vP.y*9.0); float top = 0.62 + 0.36*h1(vec2(s, vP.y*13.0)) - abs(fract(vUV.x*4.0 + vP.y*9.0) - 0.5)*0.36 - abs(q.x)*0.16; float side = 0.94 - 0.16*up + 0.05*(h1(vec2(floor(up*5.0), vP.y)) - 0.5);
    float in1 = min((top - up)*1.6, (side - abs(q.x))*0.9); a = smoothstep(0.0, 0.02, in1); float face = h1(vec2(s, floor(up*3.0 + h1(vec2(s,3.0))*2.0) + vP.y*7.0)); float rim = smoothstep(0.09, 0.0, in1);
    float e = cell(vUV*vec2(3.2,4.2) + vP.y*20.0); float cr = smoothstep(0.075, 0.01, e)*step(h1(floor(vUV*3.0)+vP.y), vP.z*1.15)*step(0.02, vP.z);
    c = mix(vec3(0.16,0.50,0.66), vec3(0.62,0.90,0.98), face*0.75 + 0.25*up) + rim*vec3(0.55,0.60,0.55) + cr*vec3(0.9); a *= vP.w*clamp(0.30 + 0.16*face + rim*0.6 + cr*0.8, 0.0, 1.0); add = 0.12; }
  else if(k > 6.5 && k < 7.5){ float d = 0.75 - max(abs(q.x)*1.25 + q.y*0.55, -q.y*0.95); a = smoothstep(0.0,0.10,d)*vP.w; c = mix(vec3(0.30,0.68,0.84), vec3(0.95,1.0,1.0), smoothstep(0.28,0.0,d) + 0.35*vP.z); add = 0.15; }
  else if(k > 8.5 && k < 9.5){ // (jagged, bent anew sixteen times a second; hot at its heart, its light round it)
    float x = vUV.x, s = floor(uT*16.0) + vP.y*53.0; float ends = smoothstep(0.0,0.06,x)*smoothstep(1.0,0.94,x);
    float p = ((vn(vec2(x*5.0, s)) - 0.5)*0.95 + (vn(vec2(x*17.0, s + 3.0)) - 0.5)*0.42 + (vn(vec2(x*46.0, s + 7.0)) - 0.5)*0.16)*ends; float d = abs(q.y - p);
    float p2 = p + (vn(vec2(x*7.0, s + 11.0)) - 0.5)*1.1*smoothstep(0.15,0.5,x); float d2 = abs(q.y - p2);
    float core = smoothstep(0.075, 0.02, d) + 0.35*smoothstep(0.035, 0.0, d2)*step(0.35, h1(vec2(floor(x*6.0), s))); float glow = 0.42*exp(-d*7.0)*smoothstep(1.0,0.6,abs(q.y));
    float on = step(x, vP.z); a = clamp(core + glow, 0.0, 1.0)*on*vP.w; c = mix(vec3(0.16,0.34,1.0), vec3(0.90,0.96,1.0), clamp(core, 0.0, 1.0)); add = 0.75; }
  else if(k > 9.5 && k < 10.5){ // (wider at its foot; streaks and dust in it; it dies upwards and into the ground)
    float up = 1.0 - vUV.y; float w = 0.52 + 0.30*vUV.y; float e = abs(q.x)/w; float st = 0.62 + 0.38*vn(vec2(q.x*7.0/w + vP.y*17.0, vP.y*9.0 + uT*0.25)); float n = vn(vec2(q.x*3.0 + vP.y, vUV.y*5.0 - uT*0.9));
    a = smoothstep(1.0, 0.35, e)*st*(0.80 + 0.20*n)*smoothstep(0.0, 0.05, up)*(0.55 + 0.45*vUV.y)*vP.w; c = mix(vec3(0.98,0.66,0.26), vec3(1.0,0.90,0.62), vP.z*smoothstep(0.9, 0.0, e)*st); add = 0.55; }
  else if(k > 14.5){ // (a forearm, a palm, four fingers and a thumb, spread and bent; its edge lit from below)
    vec2 p = vec2(q.x, 1.0 - 2.0*vUV.y); p.x += 0.10*sin(p.y*2.0 + vP.y); float d = max(abs(p.x + 0.04*p.y) - (0.17 - 0.03*p.y), p.y + 0.15); d = min(d, length((p - vec2(0.0, -0.02))*vec2(1.0, 0.85)) - 0.27);
    for(int i=0;i<4;i++){ float f = float(i) - 1.5; vec2 a = vec2(f*0.13, 0.12), b = a + vec2(f*0.13, 0.40 - 0.05*f*f), e = b + vec2(f*0.05 - 0.03, 0.20 + 0.10*sin(uT*9.0 + f + vP.y)); vec2 u = b - a, v = e - b; float h1_ = clamp(dot(p - a, u)/dot(u, u), 0.0, 1.0), h2_ = clamp(dot(p - b, v)/dot(v, v), 0.0, 1.0); d = min(d, min(length(p - a - u*h1_) - 0.066, length(p - b - v*h2_) - 0.050)); }
    { vec2 a = vec2(-0.20, -0.06), u = vec2(-0.26, 0.24); float h = clamp(dot(p - a, u)/dot(u, u), 0.0, 1.0); d = min(d, length(p - a - u*h) - 0.065); }
    a = smoothstep(0.025, -0.01, d)*vP.w; c = mix(vec3(0.022, 0.010, 0.045), vec3(0.72, 0.42, 1.0), smoothstep(-0.055, 0.0, d)*(0.35 + 0.65*vUV.y)*vP.z); add = 0.0; }
  else if(k > 13.5){ // (ragged at its edge, alight in it, and full of light that a figure over it is black against)
    float r = length(q); vec2 dn = q/max(r, 0.001); float e = 0.66 + 0.62*(vn(dn*1.7 + vP.y*13.0) - 0.5) + 0.34*(vn(dn*5.5 + vP.y*31.0) - 0.5); float d = e - r; float in1 = smoothstep(-0.02, 0.03, d);
    vec3 deep = mix(vec3(0.24, 0.05, 0.70), vec3(0.62, 0.36, 1.0), smoothstep(0.55, 0.0, length(q - vec2(0.0, 0.15)))*vP.z); deep *= 0.55 + 0.8*fbm(q*2.6 + vP.y*9.0 + vec2(uT*0.5, -uT*0.8)); float rim = smoothstep(0.11, 0.0, abs(d)); c = mix(deep*(0.55 + 0.65*vP.z), vec3(0.94, 0.78, 1.0), rim*0.7); float out1 = 0.5*exp(-max(-d, 0.0)*9.0)*(1.0 - in1)*smoothstep(1.0, 0.8, r);
    a = max(in1, out1)*vP.w; add = 0.55; }
  else if(k > 12.5){ // (links turned face and edge about; heat: how it glows)
    float L = abs(vP.y), X = (1.0 - vUV.x)*L, Y = vUV.y - 0.5; float hook = vP.y > 0.0 ? 1.0 : 0.0, cut = smoothstep(0.75*hook - 0.02, 0.75*hook + 0.02, X);
    float r1 = mod(X + 0.62, 1.24) - 0.62, r2 = mod(X, 1.24) - 0.62; float ring = abs(length(vec2(r1/0.50, Y/0.27)) - 1.0)*0.24 - 0.075, bar = max(abs(r2) - 0.36, abs(Y) - 0.065); float d = mix(9.0, min(ring, bar), cut);
    if(hook > 0.5 && X < 1.2){ vec2 g = vec2(X - 0.34, Y - 0.06); float arc = abs(length(g) - 0.24) - 0.07; if(g.x > 0.05 && g.y > 0.0) arc = 9.0; d = min(d, arc); d = min(d, max(abs(X - 0.80) - 0.26, abs(Y + 0.14) - 0.06)); }
    float in1 = smoothstep(0.035, -0.02, d), lip = smoothstep(-0.075, -0.01, d)*in1; float glow = 0.55*exp(-max(d, 0.0)*7.0)*vP.z*smoothstep(0.5, 0.3, abs(Y)); a = max(in1, glow)*vP.w;
    vec3 iron = mix(vec3(0.030, 0.018, 0.060), vec3(0.60, 0.42, 0.98), lip*(0.25 + 0.75*step(Y, 0.02))); c = mix(mix(vec3(0.42, 0.14, 1.0), iron, in1), mix(vec3(0.50, 0.20, 1.0), vec3(1.0, 0.86, 1.0), in1*(1.0 - lip*0.5)), vP.z); add = 0.75*vP.z*(1.0 - in1) + 0.2*vP.z; }
  else if(k > 11.5){ float x = vUV.x; float y = q.y - 0.55*sin(x*2.6 + vP.y); float stem = smoothstep(0.13, 0.05, abs(y))*smoothstep(1.0,0.96,x); float cx = fract(x*5.0) - 0.5; float side = mod(floor(x*5.0), 2.0)*2.0 - 1.0; float bud = smoothstep(0.42, 0.28, length(vec2(cx, (y - side*0.26)*1.15)))*step(0.2, x);
    a = max(stem, bud)*vP.w; c = mix(vec3(0.10,0.08,0.09), mix(vec3(0.46,0.24,0.52), vec3(0.80,0.56,0.86), vP.z), bud); add = 0.0; }
  else if(k > 10.5){ float x = vUV.x; float w = mix(0.42, 0.95, x); float n = vn(vec2(x*5.0 + vP.y*9.0, 1.0)) - 0.5; a = smoothstep(w, w*0.55, abs(q.y + n*0.18))*smoothstep(1.0, 0.25, x)*smoothstep(0.0,0.03,x)*vP.w; c = vec3(0.035,0.016,0.010); add = 0.0; }
  else if(k > 7.5){ float x = vUV.x; float y = q.y + (vn(vec2(x*9.0 + vP.y*31.0, vP.y)) - 0.5)*1.1 + (vn(vec2(x*31.0, vP.y*5.0)) - 0.5)*0.35; float w = 0.09*(1.0 - 0.65*x) + 0.015; float l = smoothstep(w + 0.05, w*0.5, abs(y)); float lip = smoothstep(0.16, 0.05, abs(y - 0.10)); float on = smoothstep(vP.z, vP.z - 0.05, x); // (a split in the ice: dark, one lip of it lit)
    a = max(l*0.92, lip*0.55)*on*vP.w; c = uCold > 5.5 ? mix(vec3(0.72,0.40,1.0), vec3(0.040,0.012,0.080), l) : uCold > 3.5 ? mix(vec3(0.62,0.55,0.47), vec3(0.030,0.024,0.022), l) : mix(vec3(0.80,0.96,1.0), vec3(0.02,0.12,0.20), l); add = 0.0; }
  else if(k > 4.5){
    float up = 1.0 - vUV.y, x = vUV.x*3.2 + vP.y*37.0; float tall = 0.16 + 0.95*vn(vec2(x*0.9, uT*0.9 + vP.y*5.0))*(0.55+0.65*vn(vec2(x*2.7 + 3.0, uT*1.7)));
    float lean = (vn(vec2(x*0.7, uT*0.8 - up*1.4)) - 0.5)*1.1*up; float n = fbm(vec2((x+lean)*2.1, vUV.y*3.0 + uT*3.1)); float n2 = vn(vec2((x+lean)*6.0, vUV.y*7.0 + uT*5.4));
    float d = (tall - up)*1.25 + (n-0.5)*1.05 + (n2-0.5)*0.40; d = min(d, 0.55 + up*3.0) * smoothstep(0.02, 0.20 + 0.16*n2, up); d *= smoothstep(0.0,0.30,vUV.x)*smoothstep(1.0,0.70,vUV.x);
    a = smoothstep(0.10,0.27,d)*vP.w; float h = clamp(d*0.95 + 0.10 - up*0.22, 0.0, 1.0)*vP.z; h = mix(h, floor(h*7.0+0.5)/7.0, 0.5); c = fire(h); add = 0.35; }
  else { float r = length(q); float n = vn(vec2(atan(q.y,q.x)*5.0, uT*3.0+vP.y)); float b = smoothstep(0.16,0.0,abs(r-0.82+(n-0.5)*0.10)); a = b*vP.w; c = fire(vP.z*(0.55+0.45*b)); add = 0.6; }
  if(uCold > 4.5 && uCold < 5.5){
    if(k > 0.5 && k < 1.5) c = vP.z < 0.5 ? mix(vec3(0.74,0.42,0.82), vec3(0.62,0.80,1.0), vP.z*2.0) : mix(vec3(0.62,0.80,1.0), vec3(0.98,0.97,0.94), vP.z*2.0 - 1.0);
    else if(k > 1.5 && k < 2.5) c = mix(vec3(0.46,0.68,1.0), vec3(1.0,0.62,0.28), vP.z);
    else if(k > 2.5 && k < 3.5){ c = mix(vec3(0.27,0.19,0.27), vec3(0.93,0.88,0.86), clamp((c.r - 0.05)/0.17*1.25, 0.0, 1.0)); a *= smoothstep(1.0, 0.65, length(q)); }
    else if(k > 9.5 && k < 10.5){ c = mix(vec3(0.46,0.68,1.0), vec3(0.95,0.97,1.0), vP.z*0.6); a *= smoothstep(0.0, 0.55, vUV.y); }
  }
  o = vec4(c*a, a*(1.0-add));
}`;

/** The body of one struck, from its own frame: `uHot` burnt black, the fire's light along its left edge (`uRim`); `uIce` frozen white and blue; else itself. `uEdge` is the
 *  colour of the light on it; `uGone` how far it has burnt away, from its edges inwards. */
const BODY = `
precision highp float; in vec2 vUV; out vec4 o; uniform sampler2D uTex; uniform vec2 uPx; uniform vec4 uBox; uniform float uHot, uIce, uRim, uAlpha, uGone, uLine, uCut; uniform vec4 uEdge;
${NOISE}
float al(vec2 d){ vec2 p = vUV + d*uPx; if(p.x < uBox.x || p.y < uBox.y || p.x > uBox.z || p.y > uBox.w) return 0.0; return texture(uTex, p).a; }
void main(){
  vec4 t = texture(uTex, vUV); float a = t.a; if(a < 0.02 || vUV.y > uCut){ o = vec4(0.0); return; } vec3 c = t.rgb/a; float l = dot(c, vec3(0.3,0.59,0.11));
  // (the edge that faces the fire, and a thinner one over the head and shoulders)
  float edge = max(1.0 - al(vec2(-1.0,0.0)), 0.75*(1.0 - al(vec2(-2.0,0.0)))); edge = max(edge, 0.45*(1.0 - al(vec2(-3.0,-1.0)))); edge = max(edge, 0.7*(1.0 - al(vec2(0.0,-1.0)))); float round2 = max(edge, 1.0 - al(vec2(1.0,0.0)));
  vec3 e3 = uEdge.rgb; vec3 deep = pow(e3, vec3(2.6)); vec3 burnt = vec3(0.007) + 0.045*deep + uEdge.w*deep*smoothstep(0.16,0.66,l)*(0.35 + 0.65*uRim) + mix(e3*mix(deep, vec3(1.0), 0.15), e3, uRim)*edge*(0.25 + 0.75*uRim);
  vec3 ice = mix(vec3(0.10,0.32,0.46), vec3(0.90,0.98,1.0), smoothstep(0.02,0.62,l)) + round2*vec3(0.45,0.50,0.48);
  c = mix(c, burnt, uHot); c = mix(c, ice, uIce);
  if(uLine > 0.0){ // (its whole outline alight)
    float l2 = min(1.0, max(round2, 1.0 - min(al(vec2(0.0,1.0)), al(vec2(0.0,-1.0)))) + 0.55*(1.0 - min(min(al(vec2(-2.5,0.0)), al(vec2(2.5,0.0))), min(al(vec2(0.0,-2.5)), al(vec2(0.0,2.5))))));
    c = mix(c, mix(e3, vec3(1.0), 0.55), l2*uLine); }
  if(uCut < 5.0) c = mix(c, mix(e3, vec3(1.0), 0.4), 0.35*smoothstep(5.0*uPx.y, 0.0, uCut - vUV.y));   // (where the ground takes it, alight)
  if(uGone > 0.0){ // (how deep inside the figure this is, felt for all round at two distances)
    float in1 = 0.0; for(int i=0;i<8;i++){ float g = float(i)*0.7854; vec2 d = vec2(cos(g), sin(g)); in1 += 0.6*al(d*4.0) + 0.4*al(d*10.0); } in1 /= 8.0;
    float d = in1*0.72 + 0.28*fbm(vUV/uPx*0.13); float g = uGone*1.08; float stay = smoothstep(g - 0.02, g + 0.02, d); float hot = smoothstep(g + 0.13, g, d); c = mix(c, mix(e3, vec3(1.0,0.95,0.80), 0.4), hot); a *= stay; }
  o = vec4(min(c, 1.0)*a, a)*uAlpha;
}`;

/** Uniforms are plain numbers and arrays, written each frame. */
type U = Record<string, { value: number | Float32Array; type: string; size?: number }>;
export const f = (value = 0) => ({ value, type: 'f32' });
export const vec = (n: number, v: number[] = [], size?: number) => ({ value: v.length ? new Float32Array(v) : new Float32Array(n * (size ?? 1)), type: `vec${n}<f32>`, ...(size ? { size } : {}) });
type Uniforms = Record<string, number | Float32Array>;
export interface Look {
  shader: Shader;
  u: Uniforms;
}
/** A shader with uniforms of its own (the program under it is Pixi's to share between those of one text). */
export function makeLook(vertex: string, fragment: string, uniforms: U, tex?: Texture): Look {
  const shader = Shader.from({ gl: { vertex: ES3 + vertex, fragment: ES3 + fragment }, resources: { own: uniforms as never, ...(tex ? { uTex: tex.source, uSampler: tex.source.style } : {}) } });
  return { shader, u: (shader.resources.own as { uniforms: Uniforms }).uniforms };
}
/** One kept for good, made the first time it is asked for. */
const KEPT = new Map<string, Look>();
export function kept(name: string, make: () => Look): Look {
  let l = KEPT.get(name);
  if (!l) KEPT.set(name, (l = make()));
  return l;
}
/** A kept shader's picture changed (none: let go of). */
export function setTex(l: Look, t: Texture = Texture.EMPTY): void {
  l.shader.resources.uTex = t.source;
  l.shader.resources.uSampler = t.source.style;
}
export const darkLook = (): Look => kept('dark', () => makeLook(DARK_V, DARK, { uScreen: vec(2), uDark: f(), uL: vec(4, [], DARK_N), uGlow: vec(3, [1, 0.4, 0.1]), uFoot: f(1) }));
const bitsLook = (): Look => kept('bits', () => makeLook(BITS_V, BITS, { uT: f(), uCold: f() }));

export const quad = (x0: number, y0: number, x1: number, y1: number) => new MeshGeometry({ positions: new Float32Array([x0, y0, x1, y0, x1, y1, x0, y1]), uvs: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
/** A square of `nx` by `ny` cells. */
export function grid(nx: number, ny: number): MeshGeometry {
  const at: number[] = [];
  const idx: number[] = [];
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) at.push(i / nx, j / ny);
  for (let j = 0; j < ny; j++)
    for (let i = 0; i < nx; i++) {
      const a = j * (nx + 1) + i;
      idx.push(a, a + 1, a + nx + 2, a, a + nx + 2, a + nx + 1);
    }
  return new MeshGeometry({ positions: new Float32Array(at), uvs: new Float32Array(at), indices: new Uint32Array(idx) });
}
export const mesh = (g: Geometry, l: Look): Mesh<Geometry, Shader> => new Mesh<Geometry, Shader>({ geometry: g, shader: l.shader });

/** The batch of small burning things: quads written afresh each frame into one buffer. */
export class Bits {
  readonly mesh: Mesh<Geometry, Shader>;
  private data: Float32Array;
  private buf: Buffer;
  private n = 0;
  constructor(private most: number) {
    this.data = new Float32Array(most * 4 * 8);
    this.buf = new Buffer({ data: this.data, usage: BufferUsage.VERTEX | BufferUsage.COPY_DST });
    const idx = new Uint32Array(most * 6);
    for (let i = 0; i < most; i++) idx.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3], i * 6);
    const at = (format: string, offset: number) => ({ buffer: this.buf, format: format as 'float32x2', stride: 32, offset });
    this.mesh = mesh(new Geometry({ attributes: { aPosition: at('float32x2', 0), aUV: at('float32x2', 8), aP: at('float32x4', 16) }, indexBuffer: idx }), bitsLook());
  }
  begin(): void {
    this.n = 0;
  }
  /** A quad `w` by `h` about (x, y) (its foot there when `foot`), turned by `rot`. */
  put(kind: number, x: number, y: number, w: number, h: number, seed: number, heat: number, a: number, foot = false, rot = 0): void {
    if (this.n >= this.most || a <= 0.01) return;
    const d = this.data;
    let o = this.n++ * 32;
    const c = Math.cos(rot), s = Math.sin(rot);
    for (const [u, v] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
      const px = (u - 0.5) * w, py = (foot ? v - 1 : v - 0.5) * h;
      d[o] = x + px * c - py * s;
      d[o + 1] = y + px * s + py * c;
      d[o + 2] = u;
      d[o + 3] = v;
      d[o + 4] = kind;
      d[o + 5] = seed;
      d[o + 6] = heat;
      d[o + 7] = a;
      o += 8;
    }
  }
  end(t: number, cold = 0): void {
    // (what is over is folded away: the count drawn is the buffer's own)
    this.data.fill(0, this.n * 32);
    this.buf.update();
    const u = bitsLook().u;
    u.uT = t;
    u.uCold = cold;
  }
}

/** One struck, drawn again over the element: made from a sprite posed as it stands (`UnitView.mirrorBody`). */
export class Body {
  readonly mesh: Mesh<Geometry, Shader>;
  readonly x: number;
  readonly y: number;
  readonly tall: number;
  private sx: number;
  private sy: number;
  private look: Look;
  /** How far its feet are down its own frame (its own px). */
  private up: number;
  constructor(sp: Sprite) {
    const t = sp.texture;
    const v = t.uvs;
    const w = t.orig.width, h = t.orig.height;
    const x0 = -sp.anchor.x * w, y0 = -sp.anchor.y * h;
    const geo = new MeshGeometry({ positions: new Float32Array([x0, y0, x0 + w, y0, x0 + w, y0 + h, x0, y0 + h]), uvs: new Float32Array([v.x0, v.y0, v.x1, v.y1, v.x2, v.y2, v.x3, v.y3]), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
    this.look = makeLook(VERT, BODY, { uPx: vec(2, [((v.x1 - v.x0) / w) * Math.sign(sp.scale.x || 1), (v.y3 - v.y0) / h]), uBox: vec(4, [Math.min(v.x0, v.x1), v.y0, Math.max(v.x0, v.x1), v.y3]), uHot: f(), uIce: f(), uRim: f(), uAlpha: f(1), uGone: f(), uLine: f(), uCut: f(9), uEdge: vec(4, [1, 0.72, 0.28, 0.4]) }, t);
    this.mesh = mesh(geo, this.look);
    this.up = Math.max(1, sp.anchor.y * h);
    this.x = sp.x;
    this.y = sp.y;
    this.sx = sp.scale.x;
    this.sy = sp.scale.y;
    this.tall = Math.abs(sp.height);
    sp.destroy();
  }
  set(p: { x: number; y: number; rot: number; size: number; hot: number; ice: number; rim: number; alpha: number; gone?: number; line?: number; sunk?: number; sx?: number; sy?: number }): void {
    const m = this.mesh;
    m.visible = p.alpha > 0.01;
    m.position.set(p.x, p.y);
    m.rotation = p.rot;
    m.scale.set(this.sx * p.size * (p.sx ?? 1), this.sy * p.size * (p.sy ?? 1));
    const u = this.look.u;
    u.uHot = p.hot;
    u.uIce = p.ice;
    u.uRim = p.rim;
    u.uAlpha = p.alpha;
    u.uGone = p.gone ?? 0;
    u.uLine = p.line ?? 0;
    // (its feet are `up` px down its frame; what has gone below where they stood is not drawn)
    u.uCut = p.sunk ? (u.uBox as Float32Array)[1] + (this.up - p.sunk / Math.abs(this.sy * p.size * (p.sy ?? 1))) * (u.uPx as Float32Array)[1] : 9;
  }
  /** The colour of the light that falls on it, and how much of its own shape shows in it. */
  lit(c: readonly [number, number, number, number]): void {
    (this.look.u.uEdge as Float32Array).set(c);
  }
  destroy(): void {
    const g = this.mesh.geometry;
    this.mesh.destroy();
    g.destroy(true);
    this.look.shader.destroy();
  }
}

/* ------------------------------------------------------------------ the numbers */

/** The ten figures the strike's numbers are set from, drawn once ahead (a number written out at the blow would be a picture made and handed
 *  to the graphics card on its very frame). */
export const FIG = { w: 44, h: 72, size: 60, step: 33 };
let FIGS: Texture[] | null = null;
function figures(): Texture[] {
  if (FIGS) return FIGS;
  const c = document.createElement('canvas');
  c.width = FIG.w * 10;
  c.height = FIG.h;
  const g = c.getContext('2d')!;
  g.font = `900 ${FIG.size}px Georgia, serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  for (let i = 0; i < 10; i++) {
    const x = (i + 0.5) * FIG.w;
    g.lineWidth = 11;
    g.strokeStyle = '#2a0a02';
    g.strokeText(String(i), x, FIG.h / 2);
    g.fillStyle = '#fff0c4';
    g.fillText(String(i), x, FIG.h / 2);
  }
  const base = Texture.from(c);
  return (FIGS = Array.from({ length: 10 }, (_, i) => new Texture({ source: base.source, frame: new Rectangle(i * FIG.w, 0, FIG.w, FIG.h) })));
}
/** A number, its foot at the origin. */
export function numberOf(n: number): Container {
  const box = new Container();
  const s = String(Math.max(0, Math.round(n)));
  [...s].forEach((d, i) => {
    const sp = new Sprite(figures()[Number(d)]);
    sp.anchor.set(0.5, 1);
    sp.x = (i - (s.length - 1) / 2) * FIG.step;
    box.addChild(sp);
  });
  return box;
}


