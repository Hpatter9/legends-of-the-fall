// EIDOLON-SHADOW: Nivra's attack, Frozen Deep, told two ways for the owner to choose between (docs/notes/eidolon-calls.md). `a`, the held note: her head comes up
// behind a host, wider than the window; she breathes out, and everything as far as the horizon stops; one crack. `b`, the avalanche: she is wound round a mountain, and
// brings it down. Both end with ice or snow from edge to edge.
import { GLASSES } from './gl.js';
import { shape, foe } from './askel.js';
import nivra, { spline, wyrm, face, shard, G0 as NG, C0 as NC } from './nivra.js';
import { W, H, PI, sat, lerp, seg, io, out, inn, sm, rnd, wob, key, far, mid, near, glow, tex, camAll, toScreen, poly, ember, halo, block } from './kit.js';

const PALE = [0.72, 0.96, 0.94], AMBER = [1, 0.62, 0.22];
GLASSES.nivracall = GLASSES.nivra.replace('void main(){', `
// (uIce: the freeze going out from a point: x, y, how far, how strong. uSheet: the picture itself as a sheet of ice: how much, how far its crack has run, how far its slabs have slipped, a tremble.
//  uMount: a mountain for a window: its peak, its slope, how much. uWave: its snow coming down: the crest's height, how near, its lean, how much)
uniform vec4 uIce, uSheet, uMount, uWave;
float fern(vec2 g, float n, out float rim){ vec2 fi; vec3 fv = voro(g/54.0 + 0.4*n, 0.46, fi); vec2 q = (g/54.0 + 0.4*n - fv.xy)*54.0; float fa = abs(mod(atan(q.y, q.x) + 6.28*h1(fi), 1.0472) - 0.5236); float arm = smoothstep(2.4, 0.3, abs(length(q)*sin(fa))); float barb = smoothstep(0.35, 0.1, abs(fract(length(q)*(cos(fa) - 1.1*sin(fa))/8.0) - 0.5))*smoothstep(13.0, 3.0, length(q)*sin(fa)); rim = smoothstep(0.06, 0.0, fv.z); return max(arm, barb*0.7); }
// (one round head of snow: lit from above and the left, blue in its shadow)
vec3 billow(vec2 p, float s){ vec2 q = p/s, c = floor(q); vec3 n = vec3(0.0); float w = 0.0, m = 9.0, tn = 0.0; for(int a=-1;a<=1;a++) for(int b=-1;b<=1;b++){ vec2 id = c + vec2(float(a), float(b)); vec2 d = (q - id - 0.5 - 0.42*(vec2(h1(id), h1(id + 17.3))*2.0 - 1.0))/0.80; float r = dot(d, d), k = exp(-7.0*r); n += k*vec3(d, sqrt(max(1.0 - r, 0.02))); tn += k*h1(id + 2.0); w += k; m = min(m, r); } n /= w; float li = clamp(dot(normalize(n + vec3(0.0, 0.0, 0.10)), normalize(vec3(-0.45, -0.75, 0.48))), 0.0, 1.0); return vec3(li*(0.80 + 0.28*tn/w), 1.0 - smoothstep(0.25, 0.95, m), tn/w); }
void main(){`).replace(/ {2}o = vec4\(c, 1\.0\);\s*\}$/, `
  if(uMount.w > 0.0){
    float jag = 150.0*(fbm(vec2(g.x*0.006 + 3.0, 1.0)) - 0.47) + 46.0*(fbm(vec2(g.x*0.03, 5.0)) - 0.47); float top = uMount.y + abs(g.x - uMount.x)*uMount.z + jag*smoothstep(0.0, 160.0, abs(g.x - uMount.x)); float ins = smoothstep(-1.5, 2.5, g.y - top);
    vec2 fi; vec3 f1 = voro(vec2(g.x + 0.35*g.y, g.y*0.62)/150.0, 0.47, fi); float side = smoothstep(60.0, -120.0, (g.x - uMount.x) + 90.0*(vn(g*0.006) - 0.5)); float r = h1(fi + 4.0); vec3 m = mix(vec3(0.07, 0.17, 0.24), vec3(0.50, 0.74, 0.76), clamp(side*(0.45 + 0.65*r) + 0.16*r, 0.0, 1.0)); float dp = clamp((g.y - top)/1500.0, 0.0, 1.0);
    m *= mix(1.12, 0.40, dp); m = mix(m, vec3(0.75, 0.92, 0.92)*(0.45 + 0.6*side), 0.6*smoothstep(90.0, 10.0, g.y - top - 40.0*vn(g*0.03))); m += vec3(0.6, 0.9, 0.88)*smoothstep(0.022, 0.004, f1.z)*0.22; c = mix(c, m*(0.35 + 0.65*uTint), ins*uMount.w);
  }
  if(uIce.w > 0.0){
    vec2 cc = vec2(v.x*uCell/k.x, v.y*uCell/k.y); float n = fbm(g*0.014 + 3.0), rim; float f2 = fern(g, n, rim); float dd = uIce.z - length(cc - uIce.xy) + (r1 - 0.5)*210.0; float e = smoothstep(0.0, 70.0, dd), edge = exp(-abs(dd - 35.0)/55.0)*step(1.0, uIce.z);
    vec3 fr = mix(vec3(0.20, 0.42, 0.47), vec3(0.62, 0.86, 0.87), clamp(0.18 + 0.55*n*r2 + 0.55*f2, 0.0, 1.0))*(0.62 + 0.5*r2)*mix(1.0, 0.72, under); fr *= mix(0.72, 1.0, smoothstep(uLead*0.4, uLead*2.2, bd)); c = mix(c, fr, e*uIce.w); c += vec3(0.70, 1.0, 0.98)*edge*uIce.w*(0.35 + 0.9*f2);
  }
  if(uWave.w != 0.0){
    // (a minus: the snow is above its edge, coming down behind her)
    float up = sign(uWave.w), gy = uWave.x + up*(g.y - uWave.x) - uWave.z*(g.x - 360.0); float lump = 0.0; for(int i=0;i<3;i++){ float s = 250.0/pow(1.9, float(i)); float X = g.x/s + float(i)*3.7 + uTime*(0.5 + 0.3*float(i)); float ci = floor(X); for(int j=-1;j<=1;j++){ float q = ci + float(j); float o1 = 0.2 + 0.6*h1(vec2(q, float(i) + 9.0)); float rr = 0.45 + 0.4*h1(vec2(q, float(i) + 3.0)); float d1 = (X - q - o1)/rr; lump = max(lump, s*rr*(0.9 + 0.2*sin(uTime*3.0 + q))*sqrt(max(1.0 - d1*d1, 0.0))); } }
    float cover = smoothstep(-2.0, 3.0, gy - (uWave.x - lump)); vec2 p = vec2(g.x + 26.0*sin(uTime*1.2 + g.y*0.01), gy); float nr = uWave.y; vec3 b1 = billow(p*vec2(1.0, 0.92) + vec2(uTime*60.0, -uTime*(260.0 + 500.0*nr)), 210.0 + 150.0*nr), b2 = billow(p + vec2(-uTime*90.0, -uTime*(360.0 + 700.0*nr)) + 70.0*b1.xy, 88.0 + 70.0*nr), b3 = billow(p + vec2(uTime*40.0, -uTime*(520.0 + 900.0*nr)) + 40.0*b2.xy, 38.0 + 34.0*nr);
    float am = abs(uWave.w); float li = 0.50*b1.x + 0.32*b2.x + 0.18*b3.x; li = li*1.25 - 0.10; float tp = smoothstep(420.0, 0.0, gy - uWave.x + lump); vec3 s = mix(vec3(0.10, 0.25, 0.36), vec3(0.42, 0.66, 0.74), smoothstep(0.05, 0.5, li)); s = mix(s, vec3(0.90, 1.0, 0.99), smoothstep(0.42, 0.95, li + 0.22*tp + 0.12*nr)); s *= 0.80 + 0.30*tp + 0.12*nr; s *= mix(0.80, 1.0, b1.y)*mix(0.88, 1.0, b2.y); s = mix(s, vec3(0.86, 0.99, 1.02), 0.66*smoothstep(0.80, 1.15, nr)); c = mix(c, s, cover*am); c += vec3(0.7, 0.95, 1.0)*exp(-max(uWave.x - lump - gy, 0.0)/46.0)*0.30*am*(1.0 - cover);
  }
  if(uSheet.x > 0.0){
    vec2 w0 = g + 26.0*(vec2(vn(g*0.008), vn(g*0.008 + 31.0)) - 0.5); vec2 si; vec3 sv = voro(w0/250.0, 0.49, si); float sh = h1(si + 7.0), sl = uSheet.z; vec2 off = vec2((h1(si + 2.0) - 0.5)*60.0, (0.25 + sh)*150.0)*sl; vec2 si2; vec3 s2 = voro((w0 - off)/250.0, 0.49, si2); vec2 u2 = g - off; float n = fbm(u2*0.010 + sh*9.0), rim; float f3 = fern(u2*0.8, n, rim);
    float reach = uSheet.y*1700.0 - length((g - vec2(720.0, 180.0))*vec2(1.0, 0.8)) + 240.0*(vn(g*0.02) - 0.5); float on = smoothstep(0.0, 60.0, reach); vec2 bi; vec3 b2v = voro(w0/84.0 + 5.0, 0.49, bi); float gap = 0.006 + 0.075*sl*(0.5 + sh); float line = smoothstep(gap + 0.010, gap, sv.z)*on; float fine = smoothstep(0.020, 0.0, b2v.z)*on*step(0.45, h1(si + bi));
    vec3 ice = mix(vec3(0.30, 0.56, 0.62), vec3(0.88, 1.0, 0.98), clamp(0.30 + 0.75*n + 0.30*f3, 0.0, 1.0))*(0.70 + 0.34*sh*on + 0.10*(1.0 - on)); ice *= 1.0 - 0.30*sl*sh; ice += vec3(0.5, 0.75, 0.75)*fine*0.5; ice = mix(ice, vec3(0.95, 1.05, 1.05), smoothstep(0.05, 0.0, sv.z - gap)*on*0.7); ice *= vec3(0.66, 0.97, 1.08); ice = mix(ice, mix(vec3(0.75, 1.0, 1.0), vec3(0.01, 0.05, 0.08), smoothstep(0.0, 0.25, sl)), line); c = mix(c, ice, uSheet.x);
  }
  o = vec4(c, 1.0);
}`);

const G0 = { ...NG, uIce: [0, 0, 0, 0], uSheet: [0, 0, 0, 0], uMount: [0, 0, 1, 0], uWave: [0, 0, 0, 0], uBubble: 0 }, C0 = { ...NC, uDusk: [1, 1, 1] };
/** A soldier taken by the frost from the feet up (`k` 0 to 1): still black paper, and white with rime as far as it has reached. */
function rimed(x, y, s, k, o) {
  foe(mid, x, y, s, o); if (k <= 0) return; const top = y - (185 * k + 6) * s; glow.save(); glow.beginPath(); glow.moveTo(x - 200 * s, y + 20 * s); for (let i = 0; i <= 14; i++) glow.lineTo(x + (-200 + i * 29) * s, top - 9 * s * rnd(i + o.sd) * (i % 2 ? 1 : -1)); glow.lineTo(x + 206 * s, y + 20 * s); glow.closePath(); glow.clip(); const g = glow.createLinearGradient(0, top, 0, y); const v = 0.55 + 0.45 * rnd(o.sd + 6); g.addColorStop(0, `rgba(190,255,250,${0.95 * v})`); g.addColorStop(0.16, `rgba(70,190,205,${0.70 * v})`); g.addColorStop(1, `rgba(20,95,125,${0.50 * v})`); glow.fillStyle = g; shape(glow, x, y, s, o); glow.restore();
  // (the paper shows again on the side away from her: they are bodies still, not cut-outs of snow)
  glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = 'rgba(0,0,0,.93)'; shape(glow, x + 6 * s, y + 4 * s, s, o); glow.restore();
  // (ice stands up out of the ground round each of them, and hangs from the cloak)
  if (s > 0.3) for (let i = 0; i < 4; i++) { const px = x + (-62 + 36 * i + 22 * rnd(o.sd + i)) * s, h = (26 + 74 * rnd(o.sd * 3 + i)) * s * sat(k * 1.6 - 0.2), w = (7 + 6 * rnd(i + o.sd)) * s, l = (rnd(o.sd + i * 5) - 0.5) * 34 * s; glow.fillStyle = 'rgba(120,225,230,.85)'; poly(glow, [[px - w, y + 5 * s], [px + l, y - h], [px, y + 5 * s]]); glow.fill(); glow.fillStyle = 'rgba(25,105,130,.9)'; poly(glow, [[px, y + 5 * s], [px + l, y - h], [px + w, y + 5 * s]]); glow.fill(); }
}
/** A host in ranks away to the horizon at `hy`: each `f(x, y, s, rank, i, seed)`. */
function host(hy, f, ranks = 9, y1 = 1330) { for (let r = 0; r < ranks; r++) { const q = r / (ranks - 1), y = lerp(hy + 6, y1, Math.pow(q, 2.1)), s = lerp(0.10, 1.35, Math.pow(q, 1.9)), step = 58 * s + 5, n = Math.ceil(820 / step); for (let i = -1; i <= n; i++) { const sd = r * 57 + i * 3; f(-50 + i * step + (r % 2) * step * 0.5 + 9 * s * (rnd(sd) - 0.5), y, s, q, i, sd); } } }

// ---- a. The held note, and the crack: the field of them, by a clock of its own (`x.gutter` the torches gone, 0 to 1; `x.drop` her head coming down through them) ---------------------------------------------------------------------------------------------------------------------------

function field(t, G, C, how = {}) {
  Object.assign(G, { uTexA: tex.snow }); const HY = 800;
  if (t < 2.85 || (t >= 3.42)) { // the wide: the host, and what gets up behind it
    const late = t >= 3.42, up = late ? 1 : io(seg(t, 0.0, 1.85)), eye = late ? key(t, [[3.42, 0.62], [3.95, 0.62], [4.12, 0.02, sm]]) : key(t, [[1.30, 0], [1.42, 0.35, out], [1.52, 0.18], [1.75, 1, out]]), breath = seg(t, 2.05, 2.35), ice = late ? 1 : seg(t, 2.22, 2.85), quake = late ? 0 : 0.6 * Math.sin(seg(t, 0.05, 1.9) * PI);
    const cam = [360 + 5 * quake * Math.sin(t * 41), 640 + 6 * quake * Math.sin(t * 53), late ? lerp(1.0, 1.02, seg(t, 3.42, 4.8)) : key(t, [[0, 1.10], [2.0, 1.02, sm], [2.85, 1.0]]), 0]; camAll(cam); const M = [510, 775];
    Object.assign(G, { uCam: cam, uCell: 92, uLight: [330, lerp(700, 470, up)], uLightR: 430, uLightI: late ? 0.95 : lerp(0.55, 0.95, up), uAmb: 0.10, uDeep: [HY, 1200, 0, 0], uNet: 0.22 * (1 - ice), uAwake: 0.2 * eye, uIce: [M[0], M[1], ice * ice * 1500, ice > 0 ? 1 : 0] });
    Object.assign(C, { uLightS: [360, 520], uSnow: late ? 0.10 : 0.35 + 0.3 * breath, uWind: late ? [0, 0.12] : [0.6 + 1.6 * breath, 0.5], uSilt: late ? 0 : 0.25, uHaze: 0.42, uShaft: 0.35 });
    // (her: the head alone, and it does not fit)
    const dr = how.drop ?? 0, S = lerp(1.62, 3.3, inn(dr)), y0 = dr ? lerp(442, 1060, inn(dr)) - 208 * S : lerp(1500, 105, up) + (late ? 0 : 5 * Math.sin(t * 1.7)); if (up > 0) { const f = face(mid, dr ? lerp(324, 400, dr) - 564 * S : -590, y0, 0.42, S, { look: 0.10 * inn(dr), jaw: late ? 0.98 - 0.5 * dr : key(t, [[1.9, 0.98], [2.12, 0.62, out], [2.85, 0.70]]), eye, lit: lerp(0.35, 0.95, up) * (late ? 0.75 : 1), slit: eye > 0.3 });
      if (!late) for (let i = 0; i < 46; i++) { const k = (t * (0.7 + 0.5 * rnd(i)) + rnd(i + 3)) % 1, x = 760 * rnd(i + 8), yy = lerp(y0 + 200 + 420 * rnd(i + 5), HY, k * k); ember(glow, x, yy, 5 + 5 * rnd(i), PALE, 0.55 * (1 - seg(t, 1.8, 2.4)) * sat(up * 3), 0.5); }
      if (breath > 0 && !late) for (let i = 0; i < 20; i++) { const q = (t * 1.5 + i / 20) % 1; halo(glow, f.mouth[0] - 40 + 60 * q - 700 * q * rnd(i + 2), f.mouth[1] + 30 + 420 * q, 50 + 210 * q, PALE, 0.30 * (1 - q) * breath * (1 - 0.7 * ice)); } }
    mid.fillStyle = '#000'; // (the horizon: a line of ice she stands behind)
    const line = (c) => { poly(c, [[-300, HY + 4], ...Array.from({ length: 30 }, (_, i) => [-300 + i * 46, HY - 3 - 7 * rnd(i)]), [1100, HY + 4], [1100, HY + 14], [-300, HY + 14]]); c.fill(); }; if (dr < 0.3) { line(mid); block(line); }
    host(HY, (px, y, s, q, i, sd) => { const x = px; const d = Math.hypot(x - M[0], y - M[1]), k = late ? 1 : sat((ice * ice * 1500 - d) / 150), mv = (0.16 + 0.44 * rnd(sd + 9)) * (late ? 1.3 : 1 + 0.3 * seg(t, 1.7, 2.1)), go = (late ? 2.22 + 0.55 * Math.sqrt(sat(d / 1500)) : Math.min(t, 2.22 + 0.62 * Math.sqrt(sat(d / 1500)))) * 5 + sd, fear = seg(late ? 9 : t, 1.35, 1.9); if (dr > 0) { const hit = dr - 0.22 - Math.hypot(x - 420, (y - 940) * 1.5) / 1500; if (hit > 0) { if (s < 0.2 && sd % 3) return; for (let j = 0; j < 5; j++) { const h2 = hit * 1.1, an = Math.atan2(y - 900, x - 400) + (rnd(sd + j) - 0.5) * 1.4, v = 500 + 900 * rnd(sd * 3 + j), r = (16 + 34 * rnd(j + sd)) * Math.max(0.4, s); for (const c of j < 2 ? [mid] : [glow]) { c.save(); c.translate(x + Math.cos(an) * v * h2, y - 80 * s + Math.sin(an) * v * h2 - 300 * h2 + 900 * h2 * h2); c.rotate(an + 9 * h2 * (rnd(sd + j) - 0.5)); c.fillStyle = j < 2 ? '#000' : j % 2 ? 'rgba(205,250,250,.95)' : 'rgba(70,170,190,.9)'; poly(c, [[-r, -r * 0.35], [r * 0.3, -r * 0.6], [r * 1.3, r * 0.1], [-r * 0.1, r * 0.5]]); c.fill(); c.restore(); } } return; } } const o = { sd, go, moving: mv, up: (0.3 + 0.9 * rnd(sd + 2)) * fear, lean: lerp(0.06, -0.05 - 0.2 * rnd(sd + 5), fear), flip: false, spear: 1 }; if (s < 0.2) { foe(mid, x, y, s, o); if (k > 0.5) halo(glow, x, y - 60 * s, 44 * s + 8, PALE, 0.16); } else rimed(x, y, s, k, o); if ((i * 5 + Math.round(q * 8) * 7) % 13 === 4 && k < 0.5 && (how.gutter ?? 0) < 0.15 + 0.8 * rnd(sd + 11)) { ember(glow, x + 20 * s, y - 226 * s, 24 * s + 3, AMBER, 0.95); halo(glow, x + 20 * s, y - 200 * s, 120 * s, AMBER, 0.20); } });
    if (late) { // (nothing moves; a long way off, a crack; then the picture is a sheet of ice, and it goes)
      const crk = seg(t, 3.72, 4.10); if (crk > 0 && t < 4.16 && dr < 0.12) { glow.strokeStyle = 'rgba(235,255,255,.95)'; glow.lineCap = 'round'; let x = 745, y = HY - 240; const N = 24 * crk; for (let i = 0; i < N; i++) { const x0 = x, y0 = y; x -= 30 + 14 * rnd(i); y += (rnd(i + 40) - 0.40) * 92; glow.lineWidth = 1.5 + 7 * (1 - i / 24) * crk; glow.beginPath(); glow.moveTo(x0, y0); glow.lineTo(x, y); glow.stroke(); if (i % 3 === 1) { let bx = x, by = y; const up = i % 2 ? -1 : 1, m = Math.min(8, N - i); glow.lineWidth = 2.2; glow.beginPath(); glow.moveTo(bx, by); for (let j = 0; j < m; j++) { bx -= 8 + 26 * rnd(i * 9 + j); by += up * (18 + 46 * rnd(i * 5 + j)); glow.lineTo(bx, by); } glow.stroke(); } } }
      const sheet = sm(seg(t, 4.02, 4.12)); if (sheet > 0) { G.uSheet = [sheet, out(seg(t, 4.10, 4.36)), 0.36 * inn(seg(t, 4.34, 4.8)), 0]; if (sheet > 0.05) for (const c of [far, mid, near, glow]) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = sheet; c.fillStyle = '#000'; c.fillRect(0, 0, W, H); c.restore(); } C.uSnow = 0; } }
    return;
  }
  // among them, as it comes: mid-step, and then not
  const u = (t - 2.85) / 0.57, cam = [lerp(300, 372, out(u)), 700, 1.05, 0.02]; camAll(cam); const Y = 1090, front = lerp(-420, 1500, u);
  Object.assign(G, { uCam: cam, uCell: 84, uLight: [120, 420], uLightR: 520, uLightI: 1.05, uAmb: 0.12, uDeep: [Y, 900, 0, 0], uNet: 0, uIce: [-520, 640, front + 520, 1] }); Object.assign(C, { uLightS: [60, 420], uSnow: 0.8 * (1 - u), uWind: [4.2 * (1 - u), 0.3], uHaze: 0.4, uShaft: 0.4 });
  [[620, 1.5, 21], [452, 1.7, 34], [120, 1.75, 11], [290, 2.35, 5], [560, 2.7, 27]].forEach(([x, s, sd], i) => { const k = sat((front - x + 60) / 330), stop = 2.85 + 0.57 * sat((x + 420) / 1920); rimed(x + 30 * (Math.min(t, stop) - 2.85) * 5, Y + 26 * s, s, k, { sd, go: Math.min(t, stop) * 9 + sd, moving: 0.85, lean: 0.22, up: 0.35, spear: i % 2 }); });
  for (let i = 0; i < 22; i++) { const x = front - 40 + 160 * rnd(i) - 260 * rnd(i + 3), y = Y - 900 * rnd(i + 9); ember(glow, x, y, 10 + 8 * rnd(i + 1), PALE, 0.8 * (1 - seg(u, 0.75, 1)), 1.8); }
  mid.fillRect(-300, Y + 60, 1500, 600); block((g) => g.fillRect(-300, Y + 60, 1500, 600));
}

/** The ice they march on, and what goes by under it: longer than all of them. */
function under(t, G, C) {
  const Y = 700, u = seg(t, 0, 2.35), hx = lerp(1420, -1500, seg(t, 0.42, 2.45)), near1 = seg(t, 0.55, 1.1), quake = near1 * (1 - 0.4 * seg(t, 1.9, 2.35)), cam = [lerp(330, 390, u) + 3 * quake * Math.sin(t * 47), lerp(620, 700, io(u)) + 4 * quake * Math.sin(t * 59), lerp(1.12, 0.94, io(u)), 0]; camAll(cam);
  Object.assign(G, { uTexA: tex.snow, uCam: cam, uCell: 84, uLight: [400, lerp(420, 900, near1)], uLightR: 560, uLightI: lerp(0.75, 0.95, near1), uAmb: 0.13, uDeep: [Y, 1500, 0, 0], uNet: 0.7, uAwake: 0.35 * near1, uBubble: 0.5 }); Object.assign(C, { uLightS: [360, 420], uSnow: 0.5, uWind: [-1.4, 0.4], uSilt: 0.35, uHaze: 0.45, uShaft: 0.35 });
  // (her)
  if (t > 0.40) { const hy = 1010 + 16 * Math.sin(t * 2), P = []; for (let i = 11; i >= 1; i--) P.push([hx + i * 260, hy + 26 + 58 * Math.sin(i * 0.95 + t * 1.6) * Math.min(1, i / 3)]); P.push([hx, hy]); wyrm(far, P, t * 2, { w: (v) => lerp(168, 128, v * v), side: -1, lit: 0.95, n: 120, crest: 1.0, tail: 0 }); face(far, hx, hy, PI - 0.02, 0.72, { flip: true, jaw: 0.95, eye: 0.85, lit: 0.8, slit: true });
    for (let i = 0; i < 16; i++) { const k = (t * 0.9 + rnd(i)) % 1; ember(glow, hx - 380 + 900 * rnd(i + 3), hy - 60 - (hy - Y - 70) * k, 7 + 6 * rnd(i), PALE, 0.5 * (1 - k), 0.8); } }
  // (the ice's edge, and them on it, going the other way)
  glow.fillStyle = 'rgba(170,240,225,.55)'; glow.fillRect(-900, Y - 1.5, 2600, 3); const stop = seg(t, 1.25, 1.75), step = t - 0.5 * stop * Math.max(0, t - 1.25);
  for (const [n, s0, dy, sp, m] of [[17, 0.62, -3, 62, 5], [9, 1.05, 2, 96, 4]]) for (let i = 0; i < n; i++) { const w = 1040 / n * 1.12, sd = i * 7 + n, x = -190 + ((i * w + step * sp) % (w * n)) + 10 * rnd(sd), s = s0 * (0.94 + 0.14 * rnd(sd + 2)), o = { sd, go: step * 7.5 + sd, moving: lerp(0.62, 0.10, stop), lean: lerp(0.08, -0.04, stop), up: -0.55 * stop * rnd(sd + 4), spear: 1 }; foe(mid, x, Y + dy, s, o);
    if (i % m === 1) { const gone = hx + 330 < x ? seg(hx + 330, x - 40, x - 330) : 0, f = (1 - gone) * (0.85 + 0.15 * Math.sin(t * 31 + i)); if (f > 0.02) { ember(glow, x + 24 * s, Y + dy - 232 * s, 30 * s * f + 2, AMBER, f); halo(glow, x + 24 * s, Y + dy - 200 * s, 230 * s, AMBER, 0.42 * f); } else ember(glow, x + 24 * s + 9 * Math.sin(t * 5), Y + dy - 250 * s - 26 * ((t * 2 + i) % 1), 9, PALE, 0.25); } }
}
/** One of them, close to: his breath smoking, looking up; and what he looks at, in the light on him. */
function looks(t, G, C) {
  const u = seg(t, 4.10, 4.78), cam = [360, 640, lerp(1.0, 1.07, u), 0]; camAll(cam); Object.assign(G, { uTexA: tex.snow, uCam: cam, uCell: 110, uLight: [600, 220], uLightR: 460, uLightI: lerp(0.8, 1.25, u), uAmb: 0.10, uDeep: [5000, 900, 0, 0], uNet: 0 }); Object.assign(C, { uLightS: [600, 200], uSnow: 0.7, uWind: [-0.8, 0.5], uHaze: 0.5, uShaft: 0.8 });
  const o = { sd: 5, go: 1, moving: 0.06, lean: lerp(0.0, -0.10, out(u)), up: lerp(0.1, 1.15, out(seg(u, 0, 0.55))), spear: 1 }; for (const [x, s, sd] of [[130, 2.3, 11], [600, 2.0, 21], [250, 1.5, 34], [500, 1.4, 3]]) foe(far, x, 1330, s, { ...o, sd, up: o.up * 0.8 }); const X = 350, Yy = 1420, S = 4.6;
  halo(glow, 700, 150, 620, [0.35, 1, 0.86], 0.30 + 0.35 * u); struckBy(X, Yy, S, o, 0.35 + 0.6 * u);
  for (let i = 0; i < 9; i++) { const k = (u * 1.5 + i / 9) % 1; halo(glow, X + 60 + 210 * k + 20 * rnd(i), 800 - 150 * k + 30 * (rnd(i + 3) - 0.5), 26 + 95 * k, PALE, 0.26 * (1 - k) * Math.min(1, k * 6)); }
}
/** A shape with a cold light on the side towards her. */
function struckBy(x, y, s, o, k) { foe(mid, x, y, s, o); glow.save(); glow.fillStyle = `rgba(110,240,225,${k})`; shape(glow, x, y, s, o); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = '#000'; shape(glow, x - 1.1 * s, y + 0.9 * s, s, o); glow.restore(); }
/** A banner in the wind; the frost goes across it, and it stays as it was. */
function banner(t, G, C) {
  const u = seg(t, 5.90, 6.42), cam = [360 + 20 * u, 640, 1.03, -0.03]; camAll(cam); const front = lerp(-260, 1250, u); Object.assign(G, { uTexA: tex.snow, uCam: cam, uCell: 84, uLight: [140, 380], uLightR: 520, uLightI: 1.05, uAmb: 0.12, uDeep: [5000, 900, 0, 0], uNet: 0, uIce: [-520, 640, front + 520, 1] }); Object.assign(C, { uLightS: [80, 380], uSnow: 0.9 * (1 - u), uWind: [4.5 * (1 - u), 0.3], uHaze: 0.4, uShaft: 0.4 });
  const px = 150, py = 250, L = 455, Hh = 330, at = (q) => { const still = 5.90 + 0.52 * sat((px + q * L + 260) / 1510); return py + 46 * q * Math.sin(Math.min(t, still) * 15 - q * 7.5) + 30 * q; }, P = []; for (let i = 0; i <= 24; i++) P.push([px + L * i / 24, at(i / 24)]); for (let i = 24; i >= 0; i--) { const q = i / 24, tail = q > 0.72 ? -90 * (1 - Math.abs(q - 0.86) / 0.14) * 0 : 0; P.push([px + L * q * (i === 24 ? 0.98 : 1), at(q) + Hh * (1 - 0.22 * q) + tail]); }
  const pole = (c) => { c.fillRect(px - 9, py - 60, 18, 1500); poly(c, [[px - 22, py - 60], [px, py - 150], [px + 22, py - 60]]); c.fill(); poly(c, P); c.fill(); }; pole(mid); block(pole);
  // (a white hand's breadth of rime along every fold the frost has reached, and icicles from its hem)
  glow.save(); glow.beginPath(); glow.rect(-900, -300, front + 900, 2600); glow.clip(); glow.strokeStyle = 'rgba(200,255,250,.95)'; glow.lineWidth = 9; glow.beginPath(); P.slice(0, 25).forEach(([x, y], i) => (i ? glow.lineTo(x, y) : glow.moveTo(x, y))); glow.stroke(); glow.lineWidth = 5; glow.beginPath(); glow.moveTo(px - 9, py - 60); glow.lineTo(px - 9, 1500); glow.stroke();
  for (let j = 1; j < 5; j++) { glow.strokeStyle = `rgba(90,200,210,${0.62 - 0.09 * j})`; glow.lineWidth = 5; glow.beginPath(); for (let i = 0; i <= 24; i++) { const q = i / 24, y = at(q) + Hh * (1 - 0.22 * q) * (j / 5) + 7 * Math.sin(q * 22 + j * 2); i ? glow.lineTo(px + L * q, y) : glow.moveTo(px, y); } glow.stroke(); }
  for (let i = 0; i < 19; i++) { const q = (i + 0.5) / 19, x = px + L * q, y = at(q) + Hh * (1 - 0.22 * q) - 3, l = (30 + 80 * rnd(i)) * sat((front - x) / 260); glow.fillStyle = 'rgba(150,240,240,.9)'; poly(glow, [[x - 8, y], [x, y + l], [x + 8, y]]); glow.fill(); } glow.restore();
  [[-10, 2.2, 14], [330, 1.9, 33], [620, 2.3, 8]].forEach(([x, s, sd], i) => { const k = sat((front - x + 60) / 330), stop = 5.90 + 0.52 * sat((x + 260) / 1510); rimed(x + 20 * Math.min(t, stop) - 118, 1330, s, k, { sd, go: Math.min(t, stop) * 9 + sd, moving: 0.8, lean: 0.2, up: 0.5, spear: 1 }); });
  for (let i = 0; i < 22; i++) { const x = front - 40 + 160 * rnd(i) - 260 * rnd(i + 3); ember(glow, x, 1200 - 1000 * rnd(i + 9), 10 + 8 * rnd(i + 1), PALE, 0.8 * (1 - seg(u, 0.75, 1)), 1.8); }
}
/** The whole of it: from the march to the breaking. */
function a(t, G, C) {
  if (t < 2.35) return under(t, G, C); if (t < 4.10) return field(lerp(0.56, 2.02, seg(t, 2.35, 4.10)), G, C, { gutter: seg(t, 2.35, 4.0) }); if (t < 4.78) return looks(t, G, C);
  if (t < 5.38) return field(lerp(2.03, 2.849, seg(t, 4.78, 5.38)), G, C, { gutter: 1 }); if (t < 5.90) return field(lerp(2.85, 3.419, seg(t, 5.38, 5.90)), G, C); if (t < 6.42) return banner(t, G, C);
  if (t < 7.05) return field(lerp(3.42, 3.70, seg(t, 6.42, 7.05)), G, C); if (t < 7.33) return field(lerp(3.72, 4.0, seg(t, 7.05, 7.33)), G, C); if (t < 7.80) return field(4.0, G, C, { drop: seg(t, 7.33, 7.82) }); field(lerp(4.10, 4.8, seg(t, 7.80, 8.6)), G, C, { drop: 1 });
}

/** The short cut: her eye under the ice they march on, the frost over all of them, her head coming down, and the breaking. Its last third of a second is the long film's, picture for picture. */
function brief(t, G, C) {
  if (t < 0.33) return under(0.70 + t * 1.25, G, C); if (t < 0.72) return field(lerp(2.25, 2.849, seg(t, 0.33, 0.70)), G, C, { gutter: 1 }); if (t < 1.08) return field(4.0, G, C, { drop: lerp(0.12, 1, seg(t, 0.72, 1.08)) });
  const q = t < 1.25 ? lerp(7.80, 8.25, seg(t, 1.08, 1.25)) : t + 7; G.uTime = C.uTime = q; C.uSeed = Math.round(q * 24) % 251; a(q, G, C);
}

// ---- b. The avalanche ------------------------------------------------------------------------------------------------------------------------------------------

const PK = [372, 330], SL = 1.72, FOOT = 1420; // (the mountain: its peak, how steep it is, and the ground it stands on)
/** Her body wound up the mountain: `turn` how far she has slid round it. What passes behind it is cut to the mountain's own edge. */
function coils(t, turn, lit, grow = 1) {
  const at = (h) => { const u = h / (PI * 7), y = lerp(FOOT - 10, PK[1] + 150, u), r = (y - PK[1]) / SL * 1.02 + 44, th = h + turn; return [PK[0] + r * Math.cos(th), y + r * 0.30 * Math.sin(th), Math.sin(th)]; };
  const hill = (c) => { c.moveTo(PK[0], PK[1]); c.lineTo(PK[0] + 1200, PK[1] + 1200 * SL); c.lineTo(PK[0] - 1200, PK[1] + 1200 * SL); c.closePath(); };
  for (const front of [false, true]) { const runs = []; let cur = null; for (let i = 0; i <= 150; i++) { const h = i / 150 * PI * 7, p = at(h), f = p[2] > -0.04; if (f === front) (cur ??= [], cur.push([p[0], p[1], h])); else if (cur) { runs.push(cur); cur = null; } } if (cur) runs.push(cur);
    for (const c of front ? [mid] : [mid, glow]) { c.save(); if (!front) { c.beginPath(); c.rect(-3000, -3000, 7000, 9000); hill(c); c.clip('evenodd'); } } for (const r of runs) { if (r.length < 4) continue; const w = lerp(86, 50, r[0][2] / (PI * 7)) * grow; wyrm(mid, r.filter((_, i) => i % 2 === 0 || i === r.length - 1), t, { w: () => w, side: -1, lit: lit * (front ? 1.7 : 0.5), n: 40, crest: 1.1 }); if (front) for (const e of [r[0], r[r.length - 1]]) { const cap = (c) => { c.beginPath(); c.arc(e[0], e[1], w * 0.99, 0, 7); c.fill(); }; cap(mid); block(cap); } } for (const c of front ? [mid] : [mid, glow]) c.restore(); }
}
/** Snow thrown up: soft heads of it along a line. */
const puff = (x, y, r, k) => halo(glow, x, y, r, [0.80, 0.97, 1], k);

function b(t, G, C) {
  Object.assign(G, { uTexA: tex.snow, uBubble: 0 });
  if (t < 2.10) { // the mountain, and what is round it; up her, turn by turn, to her head; and nothing
    const u = io(seg(t, 0.55, 1.62)), hold = seg(t, 1.62, 2.1), cam = [lerp(360, 392, u), lerp(640, 330, u) - 6 * hold, lerp(0.74, 1.02, u) + 0.02 * hold, 0]; camAll(cam); const eye = key(t, [[1.18, 0], [1.30, 0.4, out], [1.38, 0.15], [1.55, 1, out]]);
    Object.assign(G, { uCam: cam, uCell: 96, uLight: [440, lerp(420, 240, u)], uLightR: lerp(560, 480, u), uLightI: lerp(0.70, 1.0, u), uAmb: 0.13, uDeep: [5000, 900, 0, 0], uNet: 0, uMount: [PK[0], PK[1], SL, 1], uTint: [0.8, 0.92, 1] }); Object.assign(C, { uLightS: toScreen(cam, [440, 260]), uSnow: lerp(0.45, 0.8, u) * (1 - 0.8 * hold), uWind: [1.3 * (1 - hold), 0.35], uHaze: 0.45, uShaft: 0.35 });
    coils(t, 0.55 * io(seg(t, 0, 1.75)), lerp(0.30, 0.95, u));
    // (her neck up off the summit, and her head)
    const lift = io(seg(t, 0.5, 1.6)) + 0.12 * io(seg(t, 1.62, 2.0)), hx = lerp(420, 236, lift), hy = lerp(300, 92, lift) + 4 * Math.sin(t * 1.9) * (1 - hold); wyrm(mid, [[PK[0] - 70, PK[1] + 210], [PK[0] + 60, PK[1] + 130], [PK[0] + 96, PK[1] + 10], [lerp(400, 300, lift), lerp(260, 200, lift)], [hx - 20, hy + 46], [hx, hy]], t, { w: (q) => lerp(50, 82, q), side: 1, lit: 0.9, n: 60, crest: 0.8 });
    face(mid, hx, hy, 0.62 - 0.10 * hold, 0.46, { jaw: key(t, [[1.6, 0.98], [2.0, 0.72, sm]]), eye, lit: 0.95, slit: eye > 0.3, look: 0.03 * Math.sin(t) });
    // (them: a line of lights along its foot)
    mid.fillStyle = '#000'; const foot = (c) => { c.fillRect(-900, FOOT + 8, 2600, 900); }; foot(mid); block(foot); for (let i = 0; i < 120; i++) { const x = -330 + i * 11.6 + 5 * rnd(i), q = rnd(i + 5); foe(mid, x, FOOT + 12 + 26 * q, 0.13 + 0.07 * q, { sd: i, go: t * 5 + i, moving: 0.4, spear: 1 }); if (i % 6 === 2) { ember(glow, x, FOOT - 14 + 26 * q, 10, AMBER, 0.95); halo(glow, x, FOOT + 26 * q, 44, AMBER, 0.25); } }
    return;
  }
  if (t < 3.0) { // down it, head first, and the mountain comes too
    const u = (t - 2.1) / 0.9, q = u * u, y = lerp(420, 2600, q), sh = 5 + 9 * u, cam = [lerp(300, 420, u) + sh * Math.sin(t * 67), y + sh * Math.sin(t * 81), lerp(1.0, 0.82, u), lerp(0.05, -0.10, u)]; camAll(cam);
    Object.assign(G, { uCam: cam, uCell: 96, uLight: [cam[0] + 120, y - 160], uLightR: 620, uLightI: 1.05, uAmb: 0.16, uDeep: [9000, 900, 0, 0], uNet: 0, uMount: [90, -900, 0.9, 1], uTint: [0.8, 0.92, 1], uWave: [0, 0, 0, 0] }); Object.assign(C, { uLightS: [470, 480], uSnow: 0.9, uWind: [0.2, -5.0], uHaze: 0.4, uShaft: 0.25 });
    const hx = cam[0] - 70 + 34 * Math.sin(u * 7), hy = y - 160 + 70 * u, B = []; for (let i = 7; i >= 0; i--) B.push([hx + 30 + 170 * Math.sin(u * 7 - i * 0.95) * Math.min(1, i / 2.2), hy - 40 - i * 215]);
    // (the snow she tears loose: behind her, on both sides, and always more of it)
    for (let i = 0; i < 90; i++) { const k = (t * 1.7 + rnd(i)) % 1, side = i % 2 ? 1 : -1, x = hx + side * (60 + (230 + 300 * u) * rnd(i + 4) * (0.4 + k)), yy = hy + 260 - 1050 * k + 70 * rnd(i + 8); puff(x, yy, (46 + 130 * k + 60 * rnd(i + 2)) * (0.7 + 0.7 * u), (0.05 + 0.08 * rnd(i)) * (0.4 + 0.6 * u) * (1 - k * k)); }
    wyrm(mid, B, t * 3, { w: (v) => lerp(112, 104, v), side: 1, lit: 0.95, n: 100, crest: 1.1 }); const f = face(mid, hx, hy, 1.50 + 0.12 * Math.cos(u * 7), 0.60, { jaw: lerp(0.72, 0.12, out(u)), eye: 1, lit: 1.1, slit: true }); G.uWave = [lerp(cam[1] - 980, cam[1] - 250, sm(seg(u, 0.1, 1))), 0.25 + 0.3 * u, 0, -1];
    for (let i = 0; i < 26; i++) { const k = (t * 2.1 + rnd(i + 30)) % 1, x = hx + (rnd(i + 7) - 0.5) * 900, yy = hy + 620 - 1500 * k, r = 14 + 46 * rnd(i + 3); mid.save(); mid.translate(x, yy); mid.rotate(rnd(i) * 6 + t * (4 + 5 * rnd(i))); poly(mid, [[-r, -r * 0.4], [r * 0.2, -r * 0.8], [r, r * 0.1], [0, r * 0.7]]); mid.fill(); mid.restore(); }
    const br = out(seg(u, 0.15, 0.5)); for (let i = 0; i < 26; i++) { const k = (t * 3 + i / 26) % 1; puff(f.mouth[0] + 10 + (rnd(i) - 0.5) * 460 * k, f.mouth[1] + 40 + 640 * k, 44 + 190 * k, 0.26 * (1 - k) * br); } return;
  }
  // from among them: it stands up behind them, taller than the window, with her in the head of it; and comes over
  const u = (t - 3.0) / 1.8, Y = 1090, rise = out(seg(t, 3.0, 3.75)), over = inn(seg(t, 3.72, 4.42)), all = sm(seg(t, 4.1, 4.55)), sh = 4 + 16 * rise, cam = [360 + sh * Math.sin(t * 59), 640 + sh * Math.sin(t * 73), lerp(1.0, 1.05, u), 0.012 * Math.sin(t * 41)]; camAll(cam); const crest = lerp(lerp(860, 300, rise), -520, over);
  Object.assign(G, { uCam: cam, uCell: 96, uLight: [420, 260], uLightR: 620, uLightI: lerp(0.9, 1.2, rise), uAmb: 0.15, uDeep: [9000, 900, 0, 0], uNet: 0, uTint: [0.8, 0.92, 1], uWave: [crest, lerp(0.05, 1.15, inn(seg(t, 3.0, 4.6))), lerp(-0.10, 0.06, u), 1] }); Object.assign(C, { uLightS: [420, 200], uSnow: 0.9, uWind: [0.4, 2.0], uHaze: 0.3, uShaft: 0.3 });
  // (her, in the crest of it)
  if (all < 1) { const hx = 90 - 40 * over, hy = crest - 120 - 60 * rise + 240 * over; wyrm(mid, [[-420, hy + 460], [-260, hy + 60], [-60, hy - 60], [hx, hy]], t * 3, { w: () => 118, side: 1, lit: 0.9 * (1 - all), n: 50 }); face(mid, hx, hy, 0.75 + 0.25 * over, 0.66 + 0.5 * over, { jaw: 0.10, eye: 1 - all, lit: 1.0 * (1 - all), slit: true }); mid.save(); mid.globalCompositeOperation = 'destination-out'; const cut = mid.createLinearGradient(0, crest + 120, 0, crest + 420); cut.addColorStop(0, 'rgba(0,0,0,0)'); cut.addColorStop(1, 'rgba(0,0,0,1)'); mid.fillStyle = cut; mid.fillRect(-900, crest + 100, 2600, 2400); mid.restore(); mid.fillStyle = '#000';
    glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = cut; glow.fillRect(-900, crest + 100, 2600, 2400); glow.restore(); }
  // (them: running at us; and then in it, helms and spears, turning over)
  const RK = []; for (let i = 0; i < 21; i++) { const q = Math.pow(i / 20, 1.3); RK.push([50 + 620 * ((i * 0.618 + 0.1) % 1), lerp(Y + 28, Y + 150, q), lerp(0.55, 1.45, q), i]); }
  const gr = 1 - all; if (seg(t, 3.9, 4.2) < 1) { mid.save(); mid.globalAlpha = 1 - seg(t, 3.9, 4.2); const g0 = (c) => { c.fillRect(-900, Y + 24, 2600, 900); }; g0(mid); mid.restore(); block((c) => { c.globalAlpha = 1 - seg(t, 3.9, 4.2); g0(c); }); }
  for (const [x, y, s, sd] of RK) { const hit = 3.62 + 0.42 * seg(s, 0.55, 1.45) + 0.1 * rnd(sd), h = t - hit; if (h < 0) { foe(mid, x + 24 * (rnd(sd) - 0.5) * (t - 3) * 5, y + 60 * s * (t - 3), s * (1 + 0.12 * (t - 3)), { sd, go: t * 15 + sd, moving: 0.75, lean: 0.10 * (rnd(sd) - 0.5), up: 0.3, flip: rnd(sd + 3) < 0.5, spear: sd % 2 }); continue; }
    const a = 1 - seg(t, 4.16 + 0.42 * rnd(sd + 6), 4.24 + 0.42 * rnd(sd + 6)), p = [x + (rnd(sd + 7) - 0.5) * 1100 * h, y - (900 + 1700 * rnd(sd + 2)) * h + 1100 * h * h]; if (a > 0) { mid.save(); mid.globalAlpha = a; shape(mid, p[0], p[1], s * (1 + 0.9 * h), { sd, rot: (rnd(sd) - 0.5) * 13 * h, go: sd, moving: 0.8, spear: 1 }); mid.restore(); } }
  for (let i = 0; i < 24; i++) { const k = (t * 1.5 + rnd(i)) % 1; puff(760 * rnd(i + 4) - 20, lerp(Y - 30, Y - 340, k), 60 + 200 * k, 0.26 * (1 - k) * seg(t, 3.45, 3.8) * (1 - all)); }
}

export default {
  glass: 'nivracall', ink: '#e4fbf6', G0, C0, lands: ['snow'], pics: ['nivra-head'], ready: () => nivra.ready(),
  films: {
    a: { total: 8.6, fadeIn: 0, fadeOut: 0, draw: a, words: [[['NIVRA', 'the Rime Wyrm'], 0.10, 1.6, { name: true, y: 225 }]] },
    short: { total: 1.6, fadeIn: 0, fadeOut: 0, draw: brief, words: [] },
    b: { total: 4.8, fadeIn: 0, fadeOut: 0, draw: b, words: [[['NIVRA', 'the Rime Wyrm'], 0.12, 1.1, { name: true, y: 205 }]] },
  },
};
