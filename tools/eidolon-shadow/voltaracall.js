// EIDOLON-SHADOW: Voltara's attack, Overload, told two ways for the owner to choose between (docs/notes/eidolon-calls.md). `a`, the current: three strikes, and she is
// nearer at each; her hand closes on the leading, and what is in it goes down the wires and through the whole line of them; then the bolt. It ends with the wire of the
// window burning from edge to edge. `b`, the spear: she stands as tall as the storm and takes every bolt in the sky into one hand, till it is dark; and throws it. It ends
// with the panes burning.
import { GLASSES } from './gl.js';
import { shape, foe } from './askel.js';
import voltara, { bolt, goddess, hand, cloud, rain, sparks, again, env, G0 as VG, C0 as VC } from './voltara.js';
import { PI, sat, lerp, seg, io, out, inn, sm, rnd, wob, key, far, mid, near, glow, tex, camAll, toScreen, poly, ember, halo, block, figure } from './kit.js';

const HOT = [0.35, 0.62, 1.0], WHITE = [0.85, 0.93, 1.0];
GLASSES.voltaracall = GLASSES.voltara.replace('void main(){', `
// (uBlast: the panes taken one after another, outward from a place: x, y, how far, how strong. uBlaze: every wire of the window white hot)
uniform vec4 uBlast; uniform float uBlaze;
void main(){`).replace(/ {2}o = vec4\(c, 1\.0\);\s*\}$/, `
  if(uBlast.w > 0.0){ float dd = uBlast.z - length(cw - uBlast.xy) + (r1 - 0.5)*150.0; float on = smoothstep(0.0, 26.0, dd), heat = exp(-max(dd, 0.0)/300.0); vec3 p = mix(hue*0.45 + vec3(0.07, 0.24, 0.85)*(0.45 + 0.8*r1), vec3(0.66, 0.90, 1.15), clamp(0.02 + 0.55*r2*r2*r2 + 1.0*heat + 0.42*uBlaze*smoothstep(1100.0, 0.0, length(cw - uBlast.xy)), 0.0, 1.0))*(0.55 + 0.42*tex2)*(0.70 + 0.45*r1 + 0.9*heat); p *= 0.92 + 0.14*sin(uTime*23.0 + r1*40.0); p *= smoothstep(w*0.35, w*1.5, bd); c = mix(c, p, on*uBlast.w); c += uHot*line*on*uBlast.w*(0.25 + heat); }
  if(uBlaze > 0.0){ float jit = 0.70 + 0.55*vn(g*0.035 + uTime*vec2(9.0, -7.0)); float core = smoothstep(w*1.35 + 1.5*px, w*0.35, bd); c += (vec3(0.85, 0.95, 1.05)*core*1.15 + uHot*exp(-bd/(w*2.6))*0.95 + uHot*exp(-bd/(w*8.0))*0.38)*uBlaze*jit; }
  o = vec4(c, 1.0);
}`);
const G0 = { ...VG, uBlast: [0, 0, 0, 0], uBlaze: 0 }, C0 = { ...VC };

/** One of them with the current in him: black paper, and a blue-white edge round it. */
function struck(x, y, s, k, o) { foe(mid, x, y, s, o); if (k <= 0) return; glow.save(); glow.fillStyle = `rgba(120,185,255,${Math.min(1, k)})`; for (const [dx, dy] of [[-4, -3], [4, -3], [0, 4]]) shape(glow, x + dx * s, y + dy * s, s, o); glow.restore(); glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = '#000'; shape(glow, x, y, s, o); glow.restore(); }
/** Where the point of his spear is, his spear held up. */
const tip = (x, y, s) => [x + 34 * s, y - 232 * s];
/** Her face, nearer than a face should be: the painting's own mask, its eyes lit. */
function mask(c, X, Y, s, rot, k, t) {
  figure(c, 'voltara-mask', { x: X, y: Y, s, foot: [1100, 1500], rot, alpha: 1, lit: 1.0 * k, block: 0 }); const at = (ex, ey) => { const dx = (ex - 1100) * s, dy = (ey - 1500) * s; return [X + dx * Math.cos(rot) - dy * Math.sin(rot), Y + dx * Math.sin(rot) + dy * Math.cos(rot)]; };
  const g = glow; g.save(); const [hx, hy] = at(1032, 590); g.lineCap = 'round'; for (const [r, lw] of [[690, 18], [520, 7]]) for (let i = 0; i < 3; i++) for (let j = 0; j < 9; j++) { const a = t * 1.5 + i * 2.094; g.strokeStyle = `rgba(255,${150 + 8 * j},${70 + 10 * j},${0.10 * j * k})`; g.lineWidth = lw * s; g.beginPath(); g.arc(hx, hy, r * s, a + j * 0.075, a + (j + 1) * 0.075); g.stroke(); } g.restore();
  return at;
}
const EYES = [[1119, 640, 62], [1362, 700, 42]];
function eyes(at, s, rot, k) { for (const [ex, ey, w] of EYES) { const [x, y] = at(ex, ey), W2 = w * s; glow.save(); glow.translate(x, y); glow.rotate(rot + 0.24); glow.fillStyle = `rgba(220,238,255,${k})`; glow.beginPath(); glow.moveTo(-W2, 3); glow.quadraticCurveTo(0, -W2 * 0.6, W2, 0); glow.quadraticCurveTo(0, W2 * 0.55, -W2, 3); glow.fill(); glow.restore(); halo(glow, x, y, 190 * s, HOT, 0.7 * k); } }

// ---- a. The current ----------------------------------------------------------------------------------------------------------------------------------------------

const T = [0.42, 1.20, 1.98], BOLT = 3.92, THUNDER = 4.36;
function a(t, G, C) {
  Object.assign(G, { uTexA: tex.crystal, uCell: 118 });
  if (t < 2.72) { // dark; and she is nearer
    const n = t < T[0] ? -1 : t < T[1] - 0.04 ? 0 : t < T[2] - 0.04 ? 1 : 2, u = n < 0 ? 0 : t - T[n], k = n < 0 ? 0 : env(u, 1.15), grip = n === 2 ? io(seg(t, 2.30, 2.52)) : 0, cam = [360 + 7 * k * Math.sin(t * 71), 640 + 9 * k * Math.sin(t * 83), 1 + 0.05 * (n < 0 ? 0 : seg(u, 0, 0.8)), 0]; camAll(cam);
    const L = [[360, 400], [360, 380], [330, 330], [300, 420]][n + 1]; Object.assign(G, { uCam: cam, uLight: L, uLightR: 640, uLightI: 0.12, uAmb: 0.055, uStrike: 1.05 * k, uWire: 0.16 + 0.9 * grip, uPulse: [510, 760, 1500 * seg(t, 2.46, 2.86), 2.2 * seg(t, 2.44, 2.5)] }); Object.assign(C, { uLightS: L, uFlash: 0.10 * k, uHaze: 0.5, uShaft: 0.6 * k, uWind: [1.5, 1] });
    if (n === 0) { const Y = 1010; goddess(far, t, { x: 372, y: 780, s: 0.27, skirt: true, alpha: sat(k * 2.6), lit: 0.9 * sat(k * 2), block: 0, arms: [0.1, -0.1], nod: 0.10 }); cloud(far, 360, Y + 20, 1500, 110, 5, 11); mid.fillRect(-300, Y, 1400, 900); block((c) => c.fillRect(-300, Y, 1400, 900)); }
    if (n === 1) goddess(far, t, { x: 372, y: 1250, s: 0.78, skirt: true, alpha: sat(k * 2.6), lit: 1.1 * sat(k * 2), block: 0, arms: [lerp(0.25, 0.08, out(seg(u, 0, 0.6))), -0.10], nod: 0.14 * out(seg(u, 0, 0.6)) });
    if (n < 2) { // (them, along the foot of the picture, their spears up: small)
      for (let i = 0; i < 15; i++) { const s = 0.40 + 0.10 * rnd(i + 2), x = 40 + i * 46 + 14 * rnd(i); foe(mid, x, 1030 + 26 * rnd(i + 7), s, { sd: i, go: i, moving: 0.15, up: 0.7 * seg(t, 0.5, 0.9), lean: -0.10 * seg(t, 0.5, 1.3), spear: 1 }); } mid.fillRect(-300, 1040, 1400, 700); block((c) => c.fillRect(-300, 1040, 1400, 700)); }
    else { const s = lerp(0.80, 0.90, sm(seg(u, 0, 0.74))), rot = 0.05, hold = Math.max(k, 0.55), at = mask(far, 230, 1050, s, rot, Math.min(1, hold * 1.3), t); eyes(at, s, rot, sat(u * 8));
      // (her hand on the lead between us and her; and it closes)
      const hs = 1.05, hx = 470 - 6 * grip, hy = 1000; hand(mid, hx, hy, hs, -0.10 - 0.05 * grip, 0.10 + 1.25 * grip, 1); glow.save(); glow.globalCompositeOperation = 'destination-out'; hand(glow, hx, hy, hs, -0.10 - 0.05 * grip, 0.10 + 1.25 * grip, 1); glow.restore();
      if (grip > 0) { for (let i = 0; i < 5; i++) { const an = -PI * 0.5 + (i - 2) * 0.62; bolt([500 + 40 * Math.cos(an), 740 + 40 * Math.sin(an)], [500 + 620 * Math.cos(an + 0.1), 740 + 620 * Math.sin(an + 0.1)], again(t, i * 7), grip * 0.75, 0.8, 2); } ember(glow, 500, 740, 130 * grip, HOT, grip); } }
    rain(t, k * 0.6, 60); return;
  }
  // down the wire, and along them: hand to hand
  const Y = 1000, run = seg(t, 2.72, 3.52), die = seg(t, 3.56, 3.70), dark = t >= 3.70 && t < BOLT, k1 = t >= BOLT ? env(t - BOLT, 0.42) * (t < 4.24 ? 1 : 0) : 0, thunder = t >= THUNDER ? 1 : 0, w = seg(t, THUNDER, 4.8), shake = (thunder ? 26 * Math.exp(-5 * (t - THUNDER)) + 5 : 0) + 20 * k1 + 5 * run * (1 - die);
  const N = 17, X = (i) => 70 + i * 128, front = lerp(-0.6, N, run), panX = lerp(330, 1180, sm(run)), cam = [panX + shake * Math.sin(t * 71), 530 + shake * Math.sin(t * 87), key(t, [[2.72, 1.18], [3.1, 1.06, sm], [3.52, 0.92, sm], [3.9, 0.92], [4.8, 0.98]]), 0.008 * shake * 0.1 * Math.sin(t * 40)]; camAll(cam);
  const on = (1 - die), S = [X(front), 660]; Object.assign(G, { uCam: cam, uLight: dark ? [panX, 500] : [Math.min(X(front), panX + 260), 520], uLightR: 520, uLightI: 0.10 + 0.55 * on * (t < BOLT ? 1 : 0), uAmb: 0.05, uWire: t < BOLT ? 0.9 * on + 0.03 : 0, uPulse: [S[0], S[1], 260 * ((t * 3) % 1), 0.7 * on * (t < BOLT ? 1 : 0)], uStrike: 1.5 * k1, uBlaze: thunder ? lerp(0.85, 1.35, w) : 0.5 * k1, uBlast: thunder ? [panX, Y, 1500, 0.16 + 0.10 * w] : [0, 0, 0, 0] }); Object.assign(C, { uLightS: toScreen(cam, [panX, 420]), uFlash: 0.30 * k1 + (thunder ? 0.20 * Math.exp(-6 * (t - THUNDER)) : 0), uHaze: 0.4, uShaft: 0.5 * on, uWind: [1.5, 1] });
  if (thunder) { for (let i = 0; i < 40; i++) { const u = t - THUNDER, an = rnd(i) * PI * 2, d = 300 + (300 + 1500 * rnd(i + 5)) * u; ember(glow, panX + Math.cos(an) * d, 530 + Math.sin(an) * d, 9, WHITE, 0.9 * (1 - w), 1.5); } return; }
  // (she stands over all of it, as big as the night)
  goddess(far, t, { x: panX + 20, y: 1130, s: 0.86, skirt: true, alpha: 1, lit: (0.25 + 0.55 * on) * (t < BOLT ? 1 : 0) + 1.2 * k1, block: 0, eyes: dark ? 1.6 : 1.2, arms: [0.10 + 0.05 * run, -0.12 - 0.05 * run], nod: 0.13 });
  if (run < 1 && t < 2.98) { const q = seg(t, 2.72, 2.80); bolt([X(0) - 90, 100], tip(X(0), Y, 1), again(t, 3), q * (1 - seg(t, 2.90, 2.98)), 1.6, 3); }
  for (let i = 0; i < N; i++) { const h = front - i, k = h > 0 ? (0.55 + 0.45 * Math.exp(-h * 0.8)) * on : 0, s = 1.0 + 0.14 * rnd(i), jolt = h > 0 ? Math.min(1, h * 3) : 0, limp = seg(t, 3.60, 3.80), fell = k1 > 0 || t > BOLT;
    if (t > BOLT + 0.02 && t < 4.24) { const q = t - BOLT; struck(X(i) + (rnd(i) - 0.5) * 900 * q, Y - 900 * q * (0.4 + rnd(i + 3)) + 1500 * q * q, s, k1, { sd: i, go: i, moving: 0.8, up: 1, rot: (rnd(i + 6) - 0.5) * 12 * q, spear: 1 }); continue; }
    struck(X(i) + 5 * jolt * on * Math.sin(t * 90 + i), Y, s, k, { sd: i, go: i * 2, moving: 0.12 + 0.35 * jolt, up: 1.1 * jolt * (1 - 0.8 * limp), lean: lerp(-0.05, -0.20, jolt) + 0.34 * limp, spear: 1 });
    if (h > 0 && i < N - 1 && on > 0 && h < 7) bolt([X(i) + 22, Y - 92 * s], [lerp(X(i), X(i + 1), Math.min(1, h)) + 6, Y - 96 * s], again(t, i * 5), on * (0.5 + 0.5 * Math.exp(-h * 0.6)), 0.62, 1); if (h > 0) { ember(glow, X(i) + 22, Y - 92 * s, 20, WHITE, on * Math.exp(-h * 0.5)); if (h < 1.4) sparks(X(i) + 20, Y - 100, h * 0.35, 9, i * 13, 420, HOT); } }
  mid.fillRect(-900, Y - 2, 4000, 900); block((c) => c.fillRect(-900, Y - 2, 4000, 900)); if (t < BOLT) { glow.fillStyle = `rgba(120,180,255,${0.5 * on})`; glow.fillRect(-900, Y - 3, 900 + X(Math.max(0, front)), 3); }
  if (k1 > 0) { bolt([panX + 60, -300], [panX - 10, Y + 6], again(t, 1), k1, 6.5, 7); bolt([panX + 10, -300], [panX - 10, Y + 6], again(t, 4), k1, 3, 4); halo(glow, panX - 10, Y - 60, 460, HOT, k1); block((c) => c.fillRect(-900, Y + 8, 4000, 900)); }
  rain(t, 0.5 * on * (t < BOLT ? 1 : 0) + k1, 60);
}

// ---- b. The spear of the storm ------------------------------------------------------------------------------------------------------------------------------------

const GY = 2060, SHE = { x: 520, y: 1500, s: 0.86 }, HIT = 3.34;
/** The spear: all the lightning there was, held straight. */
function spear(x, y, an, len, w, k, t) {
  if (k <= 0) return; const g = glow; halo(g, x, y, len * 0.62, HOT, 0.55 * k); g.save(); g.translate(x, y); g.rotate(an); for (const [m, col] of [[3.2, `rgba(60,120,255,${0.22 * k})`], [1.9, `rgba(90,160,255,${0.55 * k})`], [1, `rgba(245,250,255,${Math.min(1, k)})`]]) { g.fillStyle = col; const W = w * m, j = (i) => W * 0.35 * Math.sin(t * 60 + i * 2.1); poly(g, [[len * 0.5 + W, 0], [len * 0.33, -W * 1.7], [len * 0.30, -W * 0.6], [0.1 * len, -W * 0.55 + j(1)], [-0.2 * len, -W * 0.45 + j(2)], [-len * 0.5 - W, 0], [-0.2 * len, W * 0.45 + j(3)], [0.1 * len, W * 0.55 + j(4)], [len * 0.30, W * 0.6], [len * 0.33, W * 1.7]]); g.fill(); } g.restore();
  for (let i = 0; i < 3; i++) { const q = [0.42, 0.1, -0.35][i], c = Math.cos(an), s = Math.sin(an), p = [x + c * len * q, y + s * len * q], a2 = an + (rnd(again(t, i)) - 0.5) * 5; bolt(p, [p[0] + Math.cos(a2) * w * 7, p[1] + Math.sin(a2) * w * 7], again(t, i * 3), 0.7 * k, 0.5, 1); }
}
function b(t, G, C) {
  Object.assign(G, { uTexA: tex.crystal, uCell: 124 });
  if (t < 2.86) { // from their feet, up the whole of her, to the hand
    const u = io(seg(t, 0.25, 1.95)), hush = seg(t, 2.0, 2.24), cast = inn(seg(t, 2.70, 2.86)), back1 = io(seg(t, 2.42, 2.70)), arm = lerp(-0.45, 0.42, io(seg(t, 0.5, 1.7))) - 0.14 * back1 + 1.1 * cast;
    const cam = [lerp(360, 316, u) + 3 * (1 - hush) * u * Math.sin(t * 57), lerp(1690, 560, u) + 3 * (1 - hush) * u * Math.sin(t * 69), key(t, [[0, 1.0], [0.9, 0.80, sm], [1.95, 0.80, sm], [2.7, 0.86, sm]]), 0]; camAll(cam);
    const show = 0.30 + 0.5 * u; cloud(far, 360, 2300, 1900, 300, 3, 9);
    const h = goddess(mid, t, { ...SHE, skirt: true, alpha: 1, lit: lerp(0.65, 1.0, u) * (1 - 0.6 * hush), eyes: 1.1 + 0.4 * hush, arms: [arm, -0.35 - 0.25 * u + 0.4 * cast], nod: key(t, [[0, 0.16], [1.5, 0.02, sm], [2.42, 0.0], [2.7, 0.14, sm]]) }), F = [h.hands[0][0] + 10, h.hands[0][1] + 40];
    const have = seg(t, 0.7, 2.0), beat = 0.5 + 0.5 * Math.sin(t * 26);
    Object.assign(G, { uCam: cam, uLight: [lerp(420, F[0], sm(seg(t, 0.4, 1.3))), lerp(1500, F[1], sm(seg(t, 0.4, 1.3)))], uLightR: lerp(720, 330, hush), uLightI: lerp(lerp(0.34, 0.80, have), 0.50, hush), uAmb: lerp(0.11, 0.018, seg(t, 1.0, 2.2)), uWire: lerp(0.30, 0.02, seg(t, 1.2, 2.2)), uStrike: 0.30 * (1 - hush) * have * beat * 0.6, uPulse: [F[0], F[1], lerp(1300, 40, (t * 1.6) % 1), 1.2 * have * (1 - hush)], uTint: [1, 1, 1] }); Object.assign(C, { uLightS: toScreen(cam, F), uHaze: 0.5, uShaft: 0.7, uWind: [1.5, 1] });
    // (every bolt there is, from every side of the sky, into the one hand; fewer, and then none)
    if (have > 0 && hush < 1) for (let i = 0; i < 9; i++) { const at0 = 0.62 + i * 0.13, k = sat((t - at0) * 9) * (1 - seg(t, at0 + 0.42 + 0.04 * i, at0 + 0.62 + 0.04 * i)) * (1 - hush); if (k <= 0) continue; const an = -PI * (0.02 + 0.96 * ((i * 0.618 + 0.2) % 1)), R = 1250; bolt([F[0] + Math.cos(an) * R, F[1] + Math.sin(an) * R * 0.8 + 60], F, again(t, i * 11), k * 0.9, 1.5, 5); }
    const grow = out(seg(t, 1.0, 2.1)); spear(F[0], F[1], lerp(-1.2, -0.62, back1) + 1.5 * cast + 0.03 * Math.sin(t * 40) * (1 - hush), 200 + 560 * grow, 7 + 13 * grow, grow * (0.85 + 0.15 * beat * (1 - hush)), t);
    if (grow > 0) { mid.save(); mid.lineCap = 'round'; mid.translate(F[0], F[1]); mid.rotate(lerp(-1.2, -0.62, back1) + 1.5 * cast); mid.fillStyle = '#000'; const fist = (c) => { c.beginPath(); c.ellipse(0, 30, 58, 34, 0, 0, 7); c.fill(); for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(-42 + i * 27, 4 - 5 * Math.sin(i), 15, 48, 0.10, 0, 7); c.fill(); } }; fist(mid); mid.restore(); glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.translate(F[0], F[1]); glow.rotate(lerp(-1.2, -0.62, back1) + 1.5 * cast); fist(glow); glow.restore(); }
    // (them, at the hem of her)
    for (let i = 0; i < 26; i++) { const q = rnd(i + 5), x = -60 + i * 33; foe(mid, x, GY + 40 * q, 0.44 + 0.16 * q, { sd: i, go: i, moving: 0.15, up: 0.9, lean: -0.12, spear: 1 }); if (i % 7 === 3) { ember(glow, x + 6, GY + 40 * q - 128, 13, [1, 0.6, 0.25], 0.9); halo(glow, x, GY + 40 * q - 110, 90, [1, 0.55, 0.2], 0.25); } } mid.fillRect(-900, GY + 24, 2800, 900); block((c) => c.fillRect(-900, GY + 24, 2800, 900));
    rain(t, 0.3 * (1 - hush), 40); return;
  }
  // from where they stand: it comes; and the window goes, pane by pane, outward
  const Y = 960, fall = seg(t, 2.86, HIT), hit = t >= HIT, w = t - HIT, R = 1450 * Math.pow(seg(t, HIT, 4.22), 0.85), P = [350, Y + 20], sh = hit ? 30 * Math.exp(-4 * w) + 4 : 3 + 9 * fall, cam = [360 + sh * Math.sin(t * 77), 640 + sh * Math.sin(t * 91), hit ? lerp(1.10, 1.0, out(seg(t, HIT, 3.9))) : lerp(0.98, 1.08, inn(fall)), 0]; camAll(cam); const S = [lerp(690, P[0], fall * fall), lerp(-260, P[1] - 150, fall * fall)], end = seg(t, 4.0, 4.8);
  Object.assign(G, { uCam: cam, uLight: hit ? P : S, uLightR: 420, uLightI: hit ? 1.2 : lerp(0.25, 1.0, fall), uAmb: 0.03, uWire: hit ? 0.9 : 0.05, uHot: HOT, uBlast: hit ? [P[0], P[1], R, 1] : [0, 0, 0, 0], uPulse: hit ? [P[0], P[1], R + 40, 3.0] : [0, 0, 0, 0], uBlaze: hit ? 0.35 + 0.95 * end : 0, uStrike: 0 }); Object.assign(C, { uLightS: toScreen(cam, hit ? P : S), uFlash: hit ? 0.62 * Math.exp(-6 * w) + 0.08 * end : 0, uHaze: hit ? 0.2 : 0.5, uShaft: hit ? 0.4 : 0.9, uWind: [1, 1] });
  // (she is behind it, all the height of the picture, only an edge and two eyes; then black against it)
  const gone = seg(t, 4.02, 4.16); if (gone < 1) goddess(far, t, { x: 420, y: 1010, s: 0.60, skirt: true, alpha: 1 - gone, lit: (hit ? 0.8 : 0.35 + 0.4 * fall) * (1 - gone), eyes: 1.5, block: 0, arms: [0.9, -0.30], nod: 0.16 });
  const ga = 1 - seg(t, HIT + 0.22, HIT + 0.38); if (ga > 0) { const gr = (c) => { c.save(); c.globalAlpha = ga; poly(c, [[-600, Y], ...Array.from({ length: 40 }, (_, i) => [-600 + i * 50, Y + 6 * rnd(i) + (hit ? 60 * Math.exp(-Math.pow((-600 + i * 50 - P[0]) / 110, 2)) * out(seg(w, 0, 0.12)) : 0)]), [1500, Y], [1500, 2400], [-600, 2400]]); c.fill(); c.restore(); }; gr(mid); block(gr); }
  if (!hit) { const an = Math.atan2(P[1] - 150 + 260, P[0] - 690); for (let i = 1; i < 8; i++) halo(glow, S[0] - Math.cos(an) * i * 90, S[1] - Math.sin(an) * i * 90, 130 - i * 8, HOT, 0.4 * (1 - i / 8)); spear(S[0], S[1], an, 640 + 200 * fall, 17 + 12 * fall, 1, t); }
  else { const k = Math.exp(-5.5 * w); bolt([P[0] + 90, -300], P, again(t, 2), k * 1.2, 7, 6); halo(glow, P[0], P[1] - 120, 640, WHITE, 0.8 * k); if (ga > 0.5) block((c) => c.fillRect(-600, Y + 66, 2400, 1400)); for (let i = 0; i < 12; i++) { const an = PI + PI * (i + 0.5) / 12 + 0.1 * (rnd(i) - 0.5), r0 = Math.max(60, R * 0.55), r1 = Math.max(100, R * 1.02); bolt([P[0] + Math.cos(an) * r0, P[1] + Math.sin(an) * r0], [P[0] + Math.cos(an) * r1, P[1] + Math.sin(an) * r1], again(t, i * 3), sat(1.3 - w * 1.5), 1.6, 3); } sparks(P[0], P[1], w * 0.9, 50, 4, 1100, WHITE); }
  for (let i = 0; i < 19; i++) { const q = rnd(i + 5), x = 40 + ((i * 0.618) % 1) * 640, s = lerp(0.62, 1.25, Math.pow(i / 18, 1.2)), y = Y + 20 + 110 * (i / 18), d = Math.hypot(x - P[0], y - P[1]), h = hit ? w - d / 2600 : -1; const o = { sd: i, go: i + t * 3, moving: 0.2 + 0.4 * fall, up: 1.0, lean: -0.10 - 0.16 * fall, flip: x > P[0], spear: i % 3 ? 1 : 0 };
    if (h < 0) struck(x, y, s, hit ? 0 : 0.5 * fall * fall, o); else { const dir = Math.sign(x - P[0]) || 1, sc = s * (1 + 2.2 * h), a1 = 1 - seg(h, 0.62, 0.74); if (a1 > 0) { mid.save(); mid.globalAlpha = a1; shape(mid, x + dir * (240 + 1000 * q) * h, y - (700 + 900 * rnd(i + 2)) * h + 900 * h * h, sc, { ...o, rot: dir * (4 + 7 * q) * h, moving: 0.8 }); mid.restore(); } } }
  if (hit) for (let i = 0; i < 34; i++) { const an = PI * (1.02 + 0.96 * rnd(i)), v = 700 + 1500 * rnd(i + 4), r = (12 + 40 * rnd(i + 8)) * (1 + w), a1 = 1 - seg(w, 0.6, 0.8); if (a1 <= 0) break; mid.save(); mid.globalAlpha = a1; mid.translate(P[0] + Math.cos(an) * v * w, P[1] + Math.sin(an) * v * w + 700 * w * w); mid.rotate(rnd(i) * 6 + w * 9); poly(mid, [[-r, -r * 0.4], [r * 0.2, -r * 0.8], [r, r * 0.1], [0, r * 0.7]]); mid.fill(); mid.restore(); }
  if (!hit) rain(t, 0.4 * fall, 50);
}

export default {
  glass: 'voltaracall', ink: '#e8e6ff', G0, C0, lands: ['crystal'], pics: ['voltara', 'voltara-mask'], ready: () => voltara.ready(),
  films: {
    a: { total: 4.8, fadeIn: 0, fadeOut: 0, draw: a, words: [[['VOLTARA', 'the Copper Goddess'], 0.10, 1.15, { name: true, y: 1150 }]] },
    b: { total: 4.8, fadeIn: 0, fadeOut: 0, draw: b, words: [[['VOLTARA', 'the Copper Goddess'], 0.12, 1.05, { name: true, y: 1150 }]] },
  },
};
