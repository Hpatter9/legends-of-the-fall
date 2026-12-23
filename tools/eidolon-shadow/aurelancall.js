// EIDOLON-SHADOW: Aurelan's attack, Dawnbreak Roar, told two ways for the owner to choose between (docs/notes/eidolon-calls.md). `a`, the roar: the hill behind a host
// lifts its head, his mane is the sunrise, and the light comes out of him as the sound does, in rings. `b`, the sun's leap: he runs across the whole night with the
// dawn dragged behind him, leaps out of the sun, and comes down. Both end in his own light, a pale gold glass from edge to edge, going outwards.
import { GLASSES } from './gl.js';
import { shape, foe } from './askel.js';
import aurelan, { field, shade, lion, rays, motes, G0 as AG, C0 as AC } from './aurelan.js';
import { W, H, PI, sat, lerp, seg, io, out, inn, sm, back, rnd, wob, key, far, mid, near, glow, tex, img, camAll, toScreen, poly, ember, halo, block, figure, frameOf } from './kit.js';

const SUN = [1, 0.80, 0.42];
GLASSES.aurelancall = GLASSES.aurelan.replace('void main(){', `
// (uRoar: how far his voice has got, how strong. uDrag: the dawn pulled behind him: up to where, how much. uDisc: the sun's own face: where, how wide, how much. uFill: his light over everything: from
//  where, how far, how much. uPillar: a pillar of it: where, half how wide, the ground it stands on, how much)
uniform vec2 uRoar, uDrag; uniform vec4 uDisc, uFill, uPillar;
// (his light as a glass of its own: long panes running, pale gold, never white)
vec3 gold(vec2 q, float k){ vec2 id; vec3 v = voro(q, 0.40, id); float r = h1(id + 5.0), r2 = h1(id + 9.0); vec3 a = r < 0.40 ? vec3(1.0, 0.85, 0.56) : r < 0.74 ? vec3(1.0, 0.79, 0.42) : r < 0.90 ? vec3(0.98, 0.66, 0.34) : vec3(0.97, 0.60, 0.50); a *= vec3(1.0, 0.97, 0.86)*(0.98 + 0.34*r2 + 0.55*k); float ln = smoothstep(0.075, 0.015, v.z); a = mix(a*mix(0.80, 1.05, smoothstep(0.0, 0.34, v.z)), vec3(1.55, 1.21, 0.74), ln*0.8); return a; }
void main(){`).replace('  vec3 night = r1 < 0.4', `  float rc = uCell*(exp(cy/3.1) - 1.0); float rq = uRoar.x - rc - 150.0*(r1 - 0.3); open = max(open, uRoar.y*smoothstep(0.0, 70.0, rq)); ripe = max(ripe, uRoar.y*smoothstep(0.0, 900.0, rq)); float dq = uDrag.x - g.x - 190.0*(r1 - 0.2); open = max(open, uDrag.y*smoothstep(0.0, 130.0, dq)); ripe = max(ripe, uDrag.y*smoothstep(0.0, 700.0, dq));
  vec3 night = r1 < 0.4`).replace(/ {2}o = vec4\(c, 1\.0\);\s*\}$/, `
  if(uRoar.y > 0.0){ float w1 = 0.0; for(int i=0;i<6;i++){ float R = uRoar.x - float(i)*(150.0 + 26.0*float(i)); if(R > 0.0) w1 += exp(-pow((r - R)/(9.0 + 0.030*r), 2.0))*(1.0 - 0.13*float(i)); } c += vec3(1.0, 0.86, 0.52)*w1*0.62*uRoar.y; }
  if(uDisc.w > 0.0){ float dr = length(g - uDisc.xy)/uDisc.z; float da = abs(atan(g.x - uDisc.x, uDisc.y - g.y)); vec2 q2 = vec2(da*3.6, dr*2.0 - uTime*0.35); vec3 s1 = mix(gold(q2, 0.55), vec3(1.55, 1.18, 0.56), 0.45)*(1.12 - 0.30*dr); float in1 = smoothstep(1.004, 0.992, dr); c = mix(c, s1, in1*uDisc.w); c += vec3(1.0, 0.62, 0.26)*exp(-max(dr - 1.0, 0.0)*4.5)*(1.0 - in1)*0.75*uDisc.w; c = mix(c, vec3(0.10, 0.05, 0.03), smoothstep(0.022, 0.012, abs(dr - 1.0))*uDisc.w*0.8); }
  if(uPillar.w > 0.0){ float pw = uPillar.y*(1.0 + 0.10*(vn(vec2(g.y*0.011 + uTime*5.0, 2.0)) - 0.5) + 0.5*exp(-max(uPillar.z - g.y, 0.0)/70.0)); float e = abs(g.x - uPillar.x)/pw; float on = smoothstep(uPillar.z + 6.0, uPillar.z - 6.0, g.y); vec3 p1 = gold(vec2((g.x - uPillar.x)/118.0, g.y/330.0 + uTime*3.4), 1.0 - e); float m1 = smoothstep(1.0, 1.0 - 14.0/max(pw, 15.0), e)*on; c = mix(c, p1, m1*uPillar.w); c += vec3(1.0, 0.66, 0.30)*exp(-max(abs(g.x - uPillar.x) - pw, 0.0)/(40.0 + pw*0.5))*(1.0 - m1)*on*0.85*uPillar.w; }
  if(uFill.w > 0.0){ vec2 f0 = g - uFill.xy; float R = length(f0); float fa = atan(f0.x, -f0.y); float n = fbm(vec2(abs(fa)*3.0, 3.0 + uTime*0.8)) - 0.5; float d1 = uFill.z*(1.0 + 0.5*n) - R; float ab = abs(fa); float sp = 0.86 + 0.28*vn(vec2(ab*9.0, uTime*1.3)) + 0.16*vn(vec2(ab*31.0, 7.0 - uTime*2.0)); vec3 p2 = gold(vec2(ab*7.2, log(R*0.010 + 1.0)*1.75 - uTime*2.6), smoothstep(760.0, 0.0, R))*sp; p2 = mix(p2, vec3(1.72, 1.32, 0.76), 0.75*exp(-R/170.0)); c = mix(c, p2, smoothstep(0.0, 26.0, d1)*uFill.w); c += vec3(1.0, 0.70, 0.34)*exp(-max(-d1, 0.0)/80.0)*step(d1, 0.0)*step(1.0, uFill.z)*uFill.w; }
  o = vec4(c, 1.0);
}`);

const G0 = { ...AG, uRoar: [0, 0], uDrag: [0, 0], uDisc: [0, 0, 1, 0], uFill: [0, 0, 0, 0], uPillar: [0, 1, 0, 0] }, C0 = { ...AC, uDusk: [1, 1, 1] };
/** Whatever is paper inside his light is gone: a ragged round hole in every plane but the glass. */
function burn(cam, x, y, R) { if (R <= 0) return; for (const c of [far, mid, near, glow]) { c.save(); c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); for (let i = 0; i < 60; i++) { const a = i / 60 * 2 * PI, r = R * (0.93 + 0.09 * rnd(i) + 0.05 * Math.sin(i * 1.7)); i ? c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r) : c.moveTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } c.fill(); c.restore(); } }
/** A host in ranks from the horizon at `hy` to us: each `f(x, y, s, how near, seed)`. */
function host(hy, f, ranks = 8, y1 = 1300) { for (let r = 0; r < ranks; r++) { const q = r / (ranks - 1), y = lerp(hy + 8, y1, Math.pow(q, 1.9)), s = lerp(0.13, 1.25, Math.pow(q, 1.75)), step = 132 * s + 15, n = Math.ceil(860 / step); for (let i = -1; i <= n; i++) { const sd = r * 57 + i * 3; f(-60 + i * step + (r % 2) * step * 0.5 + 60 * s * (rnd(sd) - 0.5), y + 14 * s * (rnd(sd + 8) - 0.5), s, q, sd); } } }

/** What is in his mouth when he roars: his light, and his teeth black on it. `o` as the figure's own. */
const MAW = [[1500, 545], [1555, 540], [1600, 535], [1625, 552], [1645, 580], [1632, 610], [1610, 640], [1588, 690], [1580, 740], [1571, 752], [1535, 735], [1500, 730], [1470, 737], [1455, 722], [1449, 690], [1444, 650], [1452, 610], [1470, 570]];
const FANGS = [[[1518, 552], [1545, 546], [1535, 575], [1524, 590]], [[1620, 562], [1641, 566], [1627, 604], [1612, 614]], [[1476, 724], [1494, 676], [1505, 726]], [[1552, 738], [1586, 698], [1582, 742]], [[1549, 545], [1612, 545], [1618, 566], [1590, 556], [1555, 556]]];
function roaring(t, o, k) { const p = { foot: [1548, 640], ...o }; figure(mid, 'lion-roar', { lit: 0.85, ...p }); const g = glow; g.save(); g.setTransform(mid.getTransform()); g.translate(p.x, p.y); g.rotate(p.rot ?? 0); g.scale(p.s, p.s); g.translate(-p.foot[0], -p.foot[1]); g.globalAlpha = Math.min(1, 0.45 + 0.5 * k); g.drawImage(img['lion-roar-face'], 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'destination-out'; poly(g, MAW); g.fill(); g.globalCompositeOperation = 'source-over'; const G = g.createRadialGradient(1536, 640, 6, 1536, 640, 118); G.addColorStop(0, `rgba(255,248,214,${k})`); G.addColorStop(0.5, `rgba(255,206,104,${0.95 * k})`); G.addColorStop(1, `rgba(236,120,34,${0.85 * k})`); g.fillStyle = G; poly(g, MAW); g.fill(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const f of FANGS) { poly(g, f); g.fill(); } g.restore(); }

// ---- a. The roar --------------------------------------------------------------------------------------------------------------------------------------------------

function a(t, G, C) {
  const HY = 800, M = [392, 520], T = 2.86, up = key(t, [[0, 0], [0.55, 0.10, sm], [1.95, 1, io]]), draw = io(seg(t, 1.95, 2.5)), roar = t >= T, u = t - T, reach = roar ? 2100 * (1 - Math.exp(-u * 1.9)) : 0, blow = roar ? Math.exp(-3.4 * u) : 0;
  const cam = [360 + 11 * blow * Math.sin(t * 91), 640 + 15 * blow * Math.sin(t * 77) - 0, key(t, [[0, 1.12], [1.9, 1.0, io], [2.5, 1.05, io], [2.86, 1.06], [3.0, 0.98, out], [4.8, 1.06, sm]]), 0]; camAll(cam);
  const D = roar ? 0.20 : key(t, [[0, 0.02], [0.5, 0.06], [1.95, 0.40, sm], [2.5, 0.07, io], [2.86, 0.045]]), S = 0.95, L = { x: 208 + 10 * draw, y: lerp(HY - 96, -20, up) + 46 * draw + 4 * Math.sin(t * 2) * (1 - draw), s: S, rot: 0.05 * (1 - up) + 0.05 * draw }; const sun = roar ? M : [lerp(L.x + 170, M[0], draw), L.y + lerp(130, 470, draw)];
  Object.assign(G, { uTexA: tex.plains, uCam: cam, uSun: sun, uDawn: D, uCell: 150, uLead: 4.2, uSpan: 1.5, uLightR: roar ? 420 : 520, uAmb: roar ? 0.42 : 0.5, uStar: 1 - draw * 0.6, uRay: 0.9, uRoar: [reach, roar ? 1 : 0] });
  Object.assign(C, { uLightS: toScreen(cam, sun), uShaft: roar ? 0.42 : 0.5 + 0.7 * D, uHaze: roar ? 0.20 : 0.42, uFlash: 0 });
  // (him: the hill; his face, wider than the window; the light goes back into him, and he opens his mouth)
  if (!roar) { rays(L.x + 40, L.y + 120, 1300, t, 0.9 * D, 22); lion(mid, t, { ...L, open: key(t, [[0.75, 0], [0.95, 0.35, out], [1.05, 0.1], [1.3, 1, out], [2.0, 1], [2.45, 0.0, sm]]), lid: 0.8, lit: lerp(0.10, 1.05, seg(t, 0.4, 1.7)) * (1 - 0.86 * draw) }); if (draw > 0) for (let i = 0; i < 40; i++) { const q = (t * 1.7 + rnd(i)) % 1, an = 2 * PI * rnd(i + 4), r = 760 * (1 - q * q); ember(glow, M[0] + Math.cos(an) * r, M[1] + 60 + Math.sin(an) * r * 0.8, 9, SUN, draw * (1 - seg(t, 2.42, 2.6)) * q, 0.6); } halo(glow, M[0], M[1] + 120, 210, SUN, 0.42 * draw * (0.8 + 0.2 * Math.sin(t * 60) * (t < 2.6 ? 1 : 0))); }
  else { const k = back(seg(u, 0, 0.22)); roaring(t, { x: M[0] + 4 * Math.sin(t * 63), y: M[1] + lerp(90, 0, k) + 4 * Math.sin(t * 71), s: 1.24 + 0.07 * u, rot: lerp(0.16, -0.03, k) }, seg(u, 0, 0.08)); }
  // (the ground, and the light on it; and everybody's shadow, which is the clock of the whole picture)
  const top = (x) => HY + 7 * Math.sin(x * 0.011) + 3 * Math.sin(x * 0.037), land = (c) => { c.beginPath(); c.moveTo(-500, 3000); for (let x = -500; x <= 1300; x += 20) c.lineTo(x, top(x)); c.lineTo(1300, 3000); c.fill(); }; mid.fillStyle = '#000'; land(mid); block(land); const lg = roar ? lerp(0.35, 1.0, seg(u, 0, 0.5)) : sat(D * 1.7); field(top, -300, 1100, 640, lg, [255, 196, 108]);
  const men = []; host(HY, (x, y, s, q, sd) => { const d = Math.hypot(x - M[0], (y - HY) * 1.5 + 260), hit = roar ? seg(reach, d, d + 420) : 0, late = roar ? Math.max(0, u - 0.40 - d / 2700) * 0.8 : 0; men.push([x, y, s, q, sd, hit, late]); });
  for (const [x, y, s, , sd, hit] of men) { const w = (x - sun[0]) * 0.0021, len = lerp(3.1, 0, io(hit)); if (len > 0.03) shade(x, y, lerp(w, w * 5 + (x < M[0] ? -1.5 : 1.5), hit), len, Math.min(1, lg * 1.5), (g) => shape(g, 0, 0, s, { sd, spear: 1 })); }
  for (const [x, y, s, q, sd, hit, late] of men) { const f = x < M[0] ? 1 : -1, fear = seg(t, 1.0 + 0.4 * rnd(sd), 1.6 + 0.4 * rnd(sd)), suck = draw * (roar ? 0 : 1), thrown = late * (0.5 + 0.7 * rnd(sd + 3)), X = x - f * (150 * hit * (0.3 + 0.7 * q) + 520 * thrown * thrown * (0.4 + q)) + f * 7 * suck, Y = y - (q > 0.25 ? 260 * thrown * (1 - 0.5 * thrown) * (0.4 + q) : 0); foe(mid, X, Y, s, { sd, go: sd + t * 5, moving: 0.12 + 0.7 * hit, up: 0.2 + 0.8 * fear + 0.5 * hit, lean: -0.10 * fear + 0.16 * suck - 0.55 * hit, rot: -f * 1.5 * thrown * (0.4 + rnd(sd + 6)), flip: f < 0, spear: 1 }); if (hit > 0 && q > 0.3) { glow.save(); glow.globalAlpha = 0.9 * hit * (1 - 0.5 * thrown); glow.strokeStyle = 'rgba(255,214,128,.9)'; glow.lineWidth = 3 * s; glow.lineCap = 'round'; const e = f * (13 * s); glow.beginPath(); glow.moveTo(X + e, Y - 146 * s); glow.quadraticCurveTo(X + e * 2.3, Y - 110 * s, X + e * 2.5, Y - 62 * s); glow.stroke(); glow.restore(); } }
  if (D > 0.1) motes(t, 360, 600, 760, 900, 26, 0.7);
  // (his voice: rings of it, over everything)
  if (roar) { glow.save(); for (let i = 0; i < 9; i++) { const r = 1500 * (u - i * 0.105) - 10; if (r < 40 || r > 1300) continue; const k = (1 - r / 1300) * (1 - 0.06 * i); for (const [w, al] of [[46, 0.16], [16, 0.42], [4.5, 0.9]]) { glow.lineWidth = w * (0.5 + r / 700); glow.strokeStyle = `rgba(255,${w < 5 ? 240 : 206},${w < 5 ? 190 : 108},${al * k})`; glow.beginPath(); for (let j = 0; j <= 160; j++) { const a1 = j / 160 * 2 * PI, q = r * (1 + 0.007 * Math.sin(a1 * 5 + i * 2 + t * 22)); j ? glow.lineTo(M[0] + Math.cos(a1) * q, M[1] + Math.sin(a1) * q * 0.94) : glow.moveTo(M[0] + q, M[1]); } glow.stroke(); } } glow.restore(); }
  // (his light, from the middle out)
  const R = 1750 * inn(seg(t, 3.72, 4.5)) + (t > 3.72 ? 60 * seg(t, 3.72, 3.8) : 0); if (R > 0) { burn(cam, ...M, R * 0.98); G.uFill = [...M, R, 1]; C.uShaft *= 1 - 0.9 * seg(R, 0, 500); C.uHaze *= 1 - 0.9 * seg(R, 0, 500); }
}

// ---- b. The sun's leap --------------------------------------------------------------------------------------------------------------------------------------------

const row = (t, Y, f, n = 17, s0 = 0.40) => { for (let r = 0; r < 2; r++) for (let i = 0; i < n; i++) { const sd = i * 7 + r * 90, s = s0 * (r ? 1.25 : 1) * (0.92 + 0.16 * rnd(sd)); f(-20 + (i + 0.5 * r) * (760 / n) + 12 * (rnd(sd) - 0.5), Y + r * 22, s, sd, i); } };
function b(t, G, C) {
  Object.assign(G, { uTexA: tex.plains }); mid.fillStyle = '#000';
  if (t < 1.36) { // across the whole night, and the day after him
    const Y = 1010, u = seg(t, -0.04, 1.36), X = lerp(-300, 930, u), bound = (t * 2.05 + 0.1) % 1, YY = 640 - 190 * Math.sin(bound * PI) * 0.55 - 60 * Math.sin(u * PI), cam = [360 + 26 * (u - 0.5), 640, 1.02, 0.012 * (u - 0.5)]; camAll(cam, 1);
    Object.assign(G, { uCam: cam, uSun: [360, Y + 60], uCell: 168, uLead: 4, uDawn: 0, uStar: 1, uDrag: [X - 40, 1], uLightR: 300, uAmb: 0.42 }); Object.assign(C, { uLightS: toScreen(cam, [X, YY - 150]), uShaft: 0.5, uHaze: 0.25 });
    // (the sun, on a rope of light behind him)
    const o = { x: X, y: YY + 260, s: 0.86, foot: [560, 800], rot: -0.22 * Math.cos(bound * PI), lit: 0.95 }; for (let i = 0; i < 26; i++) { const q = (t * 1.4 + rnd(i)) % 1; ember(glow, X - 60 - 700 * q, YY - 60 + 220 * (rnd(i + 3) - 0.5) + 60 * Math.sin(q * 5 + i), 16 * (1 - q) + 4, SUN, 0.8 * (1 - q), 2.6); } halo(glow, X + 190, YY - 90, 420, SUN, 0.34); frameOf(mid, 'lion-leap', 10, bound * 9.99, o); 
    mid.fillRect(-300, Y, 1400, 900); const flr = (g) => g.fillRect(-300, Y, 1400, 900); block(flr); glow.save(); glow.beginPath(); glow.rect(-300, Y, Math.max(0, X + 300 + 60), 400); glow.clip(); field(() => Y, -300, 1100, 210, 0.75, [255, 176, 100]); glow.restore();
    row(t, Y, (x, y, s, sd) => { const on = seg(X, x - 60, x + 120), f = X < x - 30, near1 = Math.exp(-Math.pow((X - x) / 260, 2)); if (on > 0.02) shade(x, y, (x - X) * 0.004, lerp(2.2, 0.8, near1), on, (g) => shape(g, 0, 0, s, { sd })); foe(mid, x, y, s, { sd, go: t * 4 + sd, moving: 0.14 + 0.3 * near1, up: 0.35 + 0.8 * near1, lean: (f ? 1 : 1) * (0.04 - 0.22 * near1), flip: f }); }); return;
  }
  if (t < 3.36) { // out of the sun, and at us; and he hangs there
    const u = t - 1.5, Y = 1120, SC = [360, 560], rise = out(seg(t, 1.36, 2.0)), hang = seg(t, 2.42, 3.02), fall = inn(seg(t, 3.02, 3.34)), s = t < 3.02 ? lerp(0.03, 0.55, 1 - Math.pow(1 - seg(t, 1.40, 2.44), 2.0)) + 0.025 * hang : lerp(0.575, 4.4, fall), cam = [360, 640 + 10 * hang, lerp(1.0, 1.05, io(seg(t, 1.5, 3.0))), 0]; camAll(cam);
    Object.assign(G, { uCam: cam, uSun: SC, uCell: 168, uLead: 4, uDawn: 0.50, uStar: 0, uRay: 0.8 * (1 - hang * 0.4), uLightR: 260, uAmb: 0.34, uDisc: [SC[0], SC[1], lerp(230, 352, rise), 1] }); Object.assign(C, { uLightS: toScreen(cam, SC), uShaft: 0.30, uHaze: 0.16 });
    row(t, Y, (x, y, sc, sd) => foe(mid, x, y, sc, { sd, go: sd, moving: 0.10 + 0.2 * fall, up: 1.15, lean: -0.16 - 0.10 * hang, flip: x > 360 })); mid.fillRect(-300, Y, 1400, 900); block((g) => g.fillRect(-300, Y, 1400, 900));
    field(() => Y, -300, 1100, 200, 0.42, [255, 186, 104]); row(t, Y, (x, y, sc, sd) => shade(x, y, (x - 360) * 0.002, 1.8, 0.9, (g) => shape(g, 0, 0, sc, { sd, up: 1 })));
    // (his paw comes first)
    const px = (t < 3.02 ? 352 - 236 * s : lerp(216, 330, fall)), py = t < 3.02 ? lerp(590, 900, sm(seg(t, 1.40, 2.5))) - 60 * Math.sin(seg(t, 1.40, 2.5) * PI) - 8 * hang : lerp(892, 940, fall); figure(mid, 'lion-roar', { x: px, y: py, s, foot: [1040, 1420], rot: lerp(-0.34, 0.0, seg(t, 1.40, 2.5)) + 0.10 * fall, lit: 0.42 * (1 - 0.6 * fall) * seg(t, 1.8, 2.4) }); if (fall > 0.72) { near.fillStyle = '#000'; near.globalAlpha = seg(fall, 0.72, 1); near.fillRect(-900, -900, 2600, 3600); near.globalAlpha = 1; } return;
  }
  // it lands: dark; a line of light; a pillar; everything
  const T = 3.46, u = t - T, Y = 1000, blow = u > 0 ? Math.exp(-3 * u) : 0, cam = [360 + 16 * blow * Math.sin(t * 91), 640 + 20 * blow * Math.sin(t * 73), lerp(1.10, 1.0, out(seg(u, 0, 0.5))), 0]; camAll(cam); const wide = u < 0 ? 0 : 5 + 60 * out(seg(u, 0, 0.12)) + 95 * seg(u, 0.12, 0.5) + 760 * inn(seg(u, 0.42, 0.98)), P = [360, Y - 6];
  Object.assign(G, { uCam: cam, uSun: P, uCell: 150, uLead: 4, uDawn: u > 0 ? 0.42 * out(seg(u, 0.02, 0.5)) : 0, uStar: 0, uTint: [1, 1, 1], uLightR: 260, uAmb: u > 0 ? 0.36 : 0.02, uRay: 0.8, uPillar: [P[0], wide, Y + 2, u > 0 ? 1 : 0] }); Object.assign(C, { uLightS: toScreen(cam, [360, 700]), uShaft: 0.28 * (1 - seg(u, 0.4, 0.8)), uHaze: 0.14 });
  mid.fillStyle = '#000'; mid.fillRect(-900, Y, 2600, 1600); block((g) => g.fillRect(-900, Y, 2600, 1600)); if (u > 0) { field(() => Y, -300, 1100, 420, 0.95, [255, 200, 112]); for (let i = 0; i < 3; i++) { const q = seg(u, i * 0.09, 0.5 + i * 0.09); if (q > 0 && q < 1) { glow.strokeStyle = `rgba(255,226,150,${0.8 * (1 - q)})`; glow.lineWidth = 12 * (1 - q) + 3; glow.beginPath(); glow.ellipse(360, Y + 14, 760 * out(q), 130 * out(q), 0, 0, 7); glow.stroke(); } } }
  // (the host, off its feet)
  host(Y, (x, y, s, q, sd) => { const f = x < 360 ? -1 : 1, d = Math.abs(x - 360), k = Math.max(0, u - d / 2400), v = 0.35 + 0.6 * rnd(sd), X = x + f * 620 * v * out(sat(k * 1.1)) * sat(k * 9), Yy = y - 900 * v * k * (1 - k * 0.75) * (k > 0 ? 1 : 0) * (0.35 + q); if (k <= 0) foe(mid, x, y, s, { sd, up: 1.1, moving: 0.15, go: sd, lean: -0.15, flip: f > 0 }); else foe(mid, X, Yy, s, { sd, up: 1.2, moving: 0.9, go: sd + t * 8, lean: -0.3, rot: f * 3.4 * k * v, flip: f > 0 }); }, 5, 1240);
  if (u > 0) for (let i = 0; i < 26; i++) { const k = u - 0.02 * (i % 5), a1 = -PI / 2 + (rnd(i) - 0.5) * 2.4, v = 900 * (0.4 + rnd(i + 3)), x = 360 + Math.cos(a1) * v * k, y = Y + Math.sin(a1) * v * k + 1100 * k * k, r = 10 + 26 * rnd(i + 7); if (k <= 0) continue; for (const c of [mid, glow]) { c.save(); if (c === glow) c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.translate(x, y); c.rotate(k * 7 * (rnd(i) - 0.5)); poly(c, [[-r, r * 0.6], [-r * 0.6, -r * 0.7], [r * 0.5, -r], [r, 0.2 * r], [r * 0.4, r]]); c.fill(); c.restore(); } }
  // (he, where he came down, black before it)
  if (u > -0.05) frameOf(mid, 'lion-land', 18, 9, { x: 360, y: Y + 26 + 5 * blow * Math.sin(t * 60), s: 0.66, foot: [512, 800], lit: 0.8 });
  const R = 1500 * inn(seg(u, 0.52, 1.02)); if (R > 0) { burn(cam, 360, Y - 260, R); G.uFill = [360, Y - 260, R * 1.02, 1]; }
}

export default {
  ...aurelan, glass: 'aurelancall', G0, C0, lands: ['plains'], pics: ['lion', 'lion-fur', 'lion-roar', 'lion-roar-face', 'lion-leap', 'lion-land'], ready() {},
  films: {
    a: { total: 4.8, fadeIn: 0.25, fadeOut: 0, draw: a, words: [[['AURELAN', 'the Lion of Dawn'], 0.45, 1.75, { name: true, y: 230 }]] },
    b: { total: 4.75, fadeIn: 0.2, fadeOut: 0, draw: b, words: [[['AURELAN', 'the Lion of Dawn'], 0.35, 2.3, { name: true, y: 1165 }]] },
  },
};
