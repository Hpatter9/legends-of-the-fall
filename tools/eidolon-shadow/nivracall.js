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
vec3 billow(vec2 p, float s){ vec2 id; vec3 v = voro(p/s, 0.42, id); vec2 d = (p/s - v.xy)/0.66; float r = dot(d, d); float z = sqrt(max(1.0 - r, 0.0)); float li = clamp(dot(normalize(vec3(d, z + 0.15)), normalize(vec3(-0.45, -0.75, 0.48))), 0.0, 1.0); return vec3(li*(0.75 + 0.35*h1(id + 2.0)), v.z, h1(id)); }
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
  if(uWave.w > 0.0){
    float gy = g.y - uWave.z*(g.x - 360.0); float lump = 0.0; for(int i=0;i<3;i++){ float s = 250.0/pow(1.9, float(i)); float X = g.x/s + float(i)*3.7 + uTime*(0.5 + 0.3*float(i)); float ci = floor(X); for(int j=-1;j<=1;j++){ float q = ci + float(j); float o1 = 0.2 + 0.6*h1(vec2(q, float(i) + 9.0)); float rr = 0.45 + 0.4*h1(vec2(q, float(i) + 3.0)); float d1 = (X - q - o1)/rr; lump = max(lump, s*rr*(0.9 + 0.2*sin(uTime*3.0 + q))*sqrt(max(1.0 - d1*d1, 0.0))); } }
    float cover = smoothstep(-2.0, 3.0, gy - (uWave.x - lump)); vec2 p = vec2(g.x + 26.0*sin(uTime*1.2 + g.y*0.01), gy); float nr = uWave.y; vec3 b1 = billow(p*vec2(1.0, 0.92) + vec2(uTime*60.0, -uTime*(260.0 + 500.0*nr)), 210.0 + 150.0*nr), b2 = billow(p + vec2(-uTime*90.0, -uTime*(360.0 + 700.0*nr)) + 70.0*b1.xy, 88.0 + 70.0*nr), b3 = billow(p + vec2(uTime*40.0, -uTime*(520.0 + 900.0*nr)) + 40.0*b2.xy, 38.0 + 34.0*nr);
    float li = 0.50*b1.x + 0.32*b2.x + 0.18*b3.x; li = li*1.25 - 0.10; float tp = smoothstep(420.0, 0.0, gy - uWave.x + lump); vec3 s = mix(vec3(0.10, 0.25, 0.36), vec3(0.42, 0.66, 0.74), smoothstep(0.05, 0.5, li)); s = mix(s, vec3(0.90, 1.0, 0.99), smoothstep(0.42, 0.95, li + 0.22*tp + 0.12*nr)); s *= 0.80 + 0.30*tp + 0.12*nr; s *= mix(0.66, 1.0, smoothstep(0.0, 0.10, b1.y)); c = mix(c, s, cover*uWave.w); c += vec3(0.7, 0.95, 1.0)*exp(-max(uWave.x - lump - gy, 0.0)/46.0)*0.30*uWave.w*(1.0 - cover);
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

// ---- a. The held note, and the crack ---------------------------------------------------------------------------------------------------------------------------

function a(t, G, C) {
  Object.assign(G, { uTexA: tex.snow }); const HY = 800;
  if (t < 2.85 || (t >= 3.42)) { // the wide: the host, and what gets up behind it
    const late = t >= 3.42, up = late ? 1 : io(seg(t, 0.0, 1.85)), eye = late ? key(t, [[3.42, 0.62], [3.95, 0.62], [4.12, 0.02, sm]]) : key(t, [[1.30, 0], [1.42, 0.35, out], [1.52, 0.18], [1.75, 1, out]]), breath = seg(t, 2.05, 2.35), ice = late ? 1 : seg(t, 2.22, 2.85), quake = late ? 0 : 0.6 * Math.sin(seg(t, 0.05, 1.9) * PI);
    const cam = [360 + 5 * quake * Math.sin(t * 41), 640 + 6 * quake * Math.sin(t * 53), late ? lerp(1.0, 1.02, seg(t, 3.42, 4.8)) : key(t, [[0, 1.10], [2.0, 1.02, sm], [2.85, 1.0]]), 0]; camAll(cam); const M = [510, 775];
    Object.assign(G, { uCam: cam, uCell: 92, uLight: [330, lerp(700, 470, up)], uLightR: 430, uLightI: late ? 0.95 : lerp(0.55, 0.95, up), uAmb: 0.10, uDeep: [HY, 1200, 0, 0], uNet: 0.22 * (1 - ice), uAwake: 0.2 * eye, uIce: [M[0], M[1], ice * ice * 1500, ice > 0 ? 1 : 0] });
    Object.assign(C, { uLightS: [360, 520], uSnow: late ? 0.10 : 0.35 + 0.3 * breath, uWind: late ? [0, 0.12] : [0.6 + 1.6 * breath, 0.5], uSilt: late ? 0 : 0.25, uHaze: 0.42, uShaft: 0.35 });
    // (her: the head alone, and it does not fit)
    const S = 1.62, y0 = lerp(1500, 105, up) + (late ? 0 : 5 * Math.sin(t * 1.7)); if (up > 0) { const f = face(mid, -590, y0, 0.42, S, { look: 0, jaw: late ? 0.98 : key(t, [[1.9, 0.98], [2.12, 0.62, out], [2.85, 0.70]]), eye, lit: lerp(0.35, 0.95, up) * (late ? 0.75 : 1), slit: eye > 0.3 });
      if (!late) for (let i = 0; i < 46; i++) { const k = (t * (0.7 + 0.5 * rnd(i)) + rnd(i + 3)) % 1, x = 760 * rnd(i + 8), yy = lerp(y0 + 200 + 420 * rnd(i + 5), HY, k * k); ember(glow, x, yy, 5 + 5 * rnd(i), PALE, 0.55 * (1 - seg(t, 1.8, 2.4)) * sat(up * 3), 0.5); }
      if (breath > 0 && !late) for (let i = 0; i < 20; i++) { const q = (t * 1.5 + i / 20) % 1; halo(glow, f.mouth[0] - 40 + 60 * q - 700 * q * rnd(i + 2), f.mouth[1] + 30 + 420 * q, 50 + 210 * q, PALE, 0.30 * (1 - q) * breath * (1 - 0.7 * ice)); } }
    mid.fillStyle = '#000'; // (the horizon: a line of ice she stands behind)
    const line = (c) => { poly(c, [[-300, HY + 4], ...Array.from({ length: 30 }, (_, i) => [-300 + i * 46, HY - 3 - 7 * rnd(i)]), [1100, HY + 4], [1100, HY + 14], [-300, HY + 14]]); c.fill(); }; line(mid); block(line);
    host(HY, (x, y, s, q, i, sd) => { const d = Math.hypot(x - M[0], y - M[1]), k = late ? 1 : sat((ice * ice * 1500 - d) / 150), mv = (0.16 + 0.44 * rnd(sd + 9)) * (late ? 1.3 : 1 + 0.3 * seg(t, 1.7, 2.1)), go = (late ? 2.22 + 0.55 * Math.sqrt(sat(d / 1500)) : Math.min(t, 2.22 + 0.62 * Math.sqrt(sat(d / 1500)))) * 5 + sd, fear = seg(late ? 9 : t, 1.35, 1.9); const o = { sd, go, moving: mv, up: (0.3 + 0.9 * rnd(sd + 2)) * fear, lean: lerp(0.06, -0.05 - 0.2 * rnd(sd + 5), fear), flip: false, spear: 1 }; if (s < 0.2) { foe(mid, x, y, s, o); if (k > 0.5) halo(glow, x, y - 60 * s, 44 * s + 8, PALE, 0.16); } else rimed(x, y, s, k, o); if ((i * 5 + Math.round(q * 8) * 7) % 13 === 4 && k < 0.5) { ember(glow, x + 20 * s, y - 226 * s, 24 * s + 3, AMBER, 0.95); halo(glow, x + 20 * s, y - 200 * s, 120 * s, AMBER, 0.20); } });
    if (late) { // (nothing moves; a long way off, a crack; then the picture is a sheet of ice, and it goes)
      const crk = seg(t, 3.72, 4.10); if (crk > 0 && t < 4.16) { glow.strokeStyle = 'rgba(235,255,255,.95)'; glow.lineCap = 'round'; let x = 745, y = HY - 240; const N = 24 * crk; for (let i = 0; i < N; i++) { const x0 = x, y0 = y; x -= 30 + 14 * rnd(i); y += (rnd(i + 40) - 0.40) * 92; glow.lineWidth = 1.5 + 7 * (1 - i / 24) * crk; glow.beginPath(); glow.moveTo(x0, y0); glow.lineTo(x, y); glow.stroke(); if (i % 3 === 1) { let bx = x, by = y; const up = i % 2 ? -1 : 1, m = Math.min(8, N - i); glow.lineWidth = 2.2; glow.beginPath(); glow.moveTo(bx, by); for (let j = 0; j < m; j++) { bx -= 8 + 26 * rnd(i * 9 + j); by += up * (18 + 46 * rnd(i * 5 + j)); glow.lineTo(bx, by); } glow.stroke(); } } }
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

export default {
  glass: 'nivracall', ink: '#e4fbf6', G0, C0, lands: ['snow'], pics: ['nivra-head'], ready: () => nivra.ready(),
  films: {
    a: { total: 4.8, fadeIn: 0, fadeOut: 0, draw: a, words: [[['NIVRA', 'the Rime Wyrm'], 0.15, 1.3, { name: true, y: 250 }]] },
  },
};
