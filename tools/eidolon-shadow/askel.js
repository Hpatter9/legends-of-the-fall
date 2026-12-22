// EIDOLON-SHADOW: Askel, the Cinderhound. His glass is a hide of banked coal, its leading molten, and everything in his films RUNS. Three films, one
// story: he sleeps under the Rookery's floor and wakes; a lesser wolf tries on his collar; the bell is rung and he comes home.
// His own surprise: the glass itself is him. The cracked, breathing window under the floor has an eye in it, and it opens.
import { arches, bell, brazier, summoner } from './hall.js';
import { W, H, PI, sat, lerp, seg, io, out, inn, sm, back, rnd, wob, key, far, mid, near, glow, img, tex, camSet, camAll, toScreen, poly, ember, halo, block, flame, FIRE, figure, frameOf, rig, drawRig } from './kit.js';

const GOLD = [1, 0.72, 0.28];
let head, mane, jaws;
const HEAD = {
  skull: { poly: [[1010, 905], [820, 800], [640, 560], [560, 420], [600, 0], [1600, 0], [1600, 1100], [1240, 1010]], cut: [[1130, 830], [900, 700], [720, 520], [600, 420], [600, 0], [1600, 0], [1600, 1100], [1330, 990]], pivot: [800, 640], r: 210 },
  earN: { poly: [[600, 60], [820, 60], [880, 330], [780, 430], [620, 440]], pivot: [745, 410], r: 60, on: 'skull' },
  earF: { poly: [[1000, 90], [1180, 90], [1150, 380], [1060, 380], [985, 300]], pivot: [1075, 345], r: 40, on: 'skull' },
};
const MANE = {
  skull: { poly: [[270, 0], [640, 0], [690, 120], [560, 300], [430, 330], [330, 290], [270, 200]], pivot: [460, 285], r: 85 },
  armL: { poly: [[0, 330], [120, 330], [215, 480], [265, 560], [230, 660], [120, 700], [0, 640]], pivot: [262, 590], r: 60 },
  armR: { poly: [[1024, 330], [880, 330], [840, 500], [720, 520], [690, 600], [760, 680], [900, 720], [1024, 640]], pivot: [705, 560], r: 60 },
};

/** His head, near: `open` the eyes, `ear` [near, far], `nod` the skull's turn. */
function hound(c, o) {
  const p = drawRig(c, head, { foot: [800, 1600], ...o, parts: { skull: { rot: o.nod ?? 0 }, earN: { rot: o.ear?.[0] ?? 0 }, earF: { rot: o.ear?.[1] ?? 0 } } });
  // (the lids: what is cut away from the light over each eye)
  const g = glow, k = o.open ?? 1; g.save(); g.setTransform(c.getTransform()); for (const [x, y, rx, ry, a] of [[988, 572, 92, 74, 0.16], [1195, 580, 42, 66, 0.1]]) { const [ex, ey] = p('skull', [x, y]); g.save(); g.translate(ex, ey); g.rotate((o.rot ?? 0) + (o.nod ?? 0)); g.scale(o.s * (o.flip ? -1 : 1), o.s); g.globalCompositeOperation = 'destination-out';
    if (k < 1) { g.beginPath(); g.ellipse(0, 0, rx, ry, a, 0, 7); g.moveTo(rx, 0); g.ellipse(0, 6, rx * 1.02, Math.max(0.01, ry * k * 0.62), a, 0, 7); g.fill('evenodd'); if (k <= 0.02) { g.beginPath(); g.ellipse(0, 0, rx, ry, a, 0, 7); g.fill(); } }
    g.restore(); if (k > 0.05) halo(g, ex, ey, rx * o.s * (1.0 + 1.6 * k), FIRE, 0.5 * k * (o.lit ?? 1)); else if (k <= 0.05) { g.save(); g.translate(ex, ey); g.rotate((o.rot ?? 0) + (o.nod ?? 0)); g.scale(o.s * (o.flip ? -1 : 1), o.s); g.strokeStyle = 'rgba(255,110,30,.5)'; g.lineWidth = 7; g.beginPath(); g.moveTo(-rx * 0.6, 4); g.quadraticCurveTo(0, 26, rx * 0.6, 12); g.stroke(); g.restore(); } } g.restore();
  return p;
}
/** Running: the painting's own six poses of a gallop. `s` 1 is 768 to a cell. */
const run = (c, t, o) => frameOf(c, 'askel-run', 6, t * (o.fps ?? 13), { foot: [384, 590], ...o });
const howl = (c, k, t, o) => frameOf(c, 'askel-howl', 9, k < 1 ? k * 5 : 5 + Math.floor(t * 6) % 4, { foot: [500, 836], ...o });
const ridge = (x, y0, a, sd) => y0 + a * (0.6 * Math.sin(x * 0.0042 + sd) + 0.28 * Math.sin(x * 0.013 + sd * 2.1) + 0.12 * Math.sin(x * 0.037 + sd * 3.3));
function hill(c, y0, a, sd, x0, x1, bottom = 4000) { c.beginPath(); c.moveTo(x0, bottom); for (let x = x0; x <= x1 + 12; x += 12) c.lineTo(x, ridge(x, y0, a, sd)); c.lineTo(x1, bottom); c.closePath(); c.fill(); }
/** A bare tree of the autumn hills. */
function tree(c, x, y, h, sd) { const br = (x, y, a, l, w, d) => { const ex = x + Math.cos(a) * l, ey = y + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke(); if (d < 4) for (const s of [-1, 1]) br(ex, ey, a + s * (0.3 + 0.3 * rnd(sd + d + s)), l * 0.7, w * 0.62, d + 1); }; br(x, y, -PI / 2 + 0.2 * (rnd(sd) - 0.5), h * 0.34, h * 0.05, 0); }
/** The kennel collar: iron, as wide as a cartwheel, seen from a little above; `sq` how open its ring looks. Its back half and its front half
 *  are drawn apart, so a neck can stand in it. */
function collar(c, x, y, r, sq, half, hot, turn = 0) {
  c.save(); c.translate(x, y); c.rotate(turn); const a0 = half === 'back' ? PI : 0, a1 = half === 'back' ? 2 * PI : PI, th = r * 0.13;
  c.lineCap = 'butt'; c.lineWidth = th; c.beginPath(); c.ellipse(0, 0, r, r * sq, 0, a0, a1); c.stroke(); c.lineWidth = th * 1.15; c.beginPath(); c.ellipse(0, th * 0.7, r, r * sq, 0, a0, a1); c.stroke();
  for (let i = 0; i <= 8; i++) { const a = a0 + (a1 - a0) * i / 8; c.beginPath(); c.arc(Math.cos(a) * r * 1.02, Math.sin(a) * r * sq + th * 0.35, th * 0.34, 0, 7); c.fill(); }
  if (half === 'front') { const by = r * sq + th * 0.35; c.fillRect(-r * 0.2, by - th * 1.15, r * 0.4, th * 2.5); }
  c.restore();
  if (hot > 0) { const g = glow; g.save(); g.translate(x, y); g.rotate(turn); g.lineCap = 'butt'; g.lineWidth = th * 0.22; g.strokeStyle = `rgba(255,120,30,${0.7 * hot})`; g.beginPath(); g.ellipse(0, th * 0.35, r, r * sq, 0, a0, a1); g.stroke();
    if (half === 'front') { const by = r * sq + th * 0.35; g.lineWidth = r * 0.022; g.strokeStyle = `rgba(255,196,90,${hot})`; g.strokeRect(-r * 0.15, by - th * 0.75, r * 0.3, th * 1.75); g.fillStyle = `rgba(255,170,60,${hot})`; for (const i of [-1, 0, 1]) g.fillRect(i * r * 0.07 - r * 0.02, by - th * 0.45, r * 0.04, th * 1.0); g.fillRect(-r * 0.09, by + th * 0.35, r * 0.18, th * 0.24); } g.restore(); }
}

const G0 = { uCell: 96, uLead: 3.2, uTint: [1, 1, 1], uLight: [360, 560], uLightR: 460, uLightI: 1, uAmb: 0.16, uLightCol: [1.0, 0.72, 0.42], uHeat: 0.5, uMolten: 0.6, uSwell: 0, uPulse: [0, 0, 0, 0], uReach: [0, 0, 1e6, 1], uMelt: 0, uBreath: [0, 0, 0, 0], uBreathB: [0, 0, 0, 0], uBlast: [0, 0, 0, 0] };
const C0 = { uDusk: [1, 1.45, 2], uEmber: 0.4, uWind: [0.2, 1], uWarp: 0.5, uFarTint: [0.055, 0.014, 0.012], uEdge: [0.10, 0.02, 0.0] };

// ---- 1. The Hearth Below -------------------------------------------------------------------------------------------------------------------------

function prologue(t, G, C) {
  if (t < 10.35) { // the hall, and what lies under it
    const breath = Math.sin((t - 1.2) * 2 * PI / 3.4), b01 = 0.5 + 0.5 * breath, wake = seg(t, 8.2, 9.2), rise = inn(seg(t, 9.55, 10.35));
    const z = key(t, [[0, 1.24], [3.1, 1.14, sm], [6.9, 0.36], [9.6, 0.375, sm], [10.35, 0.62, inn]]), cam = [key(t, [[0, 388], [3.1, 360, sm], [10.35, 420]]), key(t, [[0, 560], [3.1, 600, sm], [6.9, 1890], [9.5, 1870, sm], [10.35, 1960]]), z, 0];
    const shake = 0.006 * (seg(t, 8.3, 8.6) - seg(t, 8.9, 9.4)) + 0.012 * seg(t, 9.5, 9.8); cam[0] += 700 * shake * Math.sin(t * 61); cam[1] += 700 * shake * Math.sin(t * 73 + 1); camAll(cam);
    const under = seg(t, 3.2, 6.2); Object.assign(G, { uTexA: tex.volcano, uCam: cam, uCell: 118, uLead: 4.6, uRect: [-900, -200, 2500, 3600], uLight: [lerp(300, 700, under), lerp(300, 1750, under)], uLightR: lerp(520, 1050, under), uLightI: lerp(1.15, 0.85 + 0.45 * b01, under) + rise * 1.6, uAmb: 0.14 + 0.1 * under, uHeat: lerp(0.42, 0.2 + 0.32 * b01, under) + 0.5 * wake + 1.4 * rise, uMolten: lerp(0.16 + 0.12 * b01, 0.75 + 0.55 * b01, under) + 0.7 * wake + rise, uLight2: [420, 2300], uLight2R: 900, uLight2I: 0.7 * (0.5 + 0.5 * b01) * under + rise * 2, uLight2Col: [1, 0.34, 0.08], uPulse: [500, 1900, ((t * 0.55) % 1.6) * 1500, 0.5 * under] });
    Object.assign(C, { uLightS: toScreen(cam, [lerp(300, 640, under), lerp(300, 1700, under)]), uEmber: 0.25 + 0.4 * under + rise, uShaft: 0.8, uWarp: 0.3 + 1.0 * under, uFlash: rise * rise * 1.5, uFlashCol: [1, 0.42, 0.09] });
    // (the hall: she listens; the braziers lean to the floor as it breathes in)
    arches(far, 905, -783, 10, 330, 760, 30); arches(mid, 905, -1440, 7, 720, 980, 74);
    const hear = io(seg(t, 1.5, 2.3)); summoner(mid, [[0, 'rest'], [1.9, 'reach'], [8.55, 'shield']], t, { x: 372, y: 905, s: 0.36, rot: 0.03 * Math.sin(hear * PI) - 0.05 * wake * (1 - 0.3 * Math.sin(t * 9)) });
    for (const [x, sd] of [[96, 1], [648, 2], [-560, 3], [1230, 4]]) brazier(mid, x, 905, 1.05, t, sd, 0.85 + 0.25 * b01 + 0.5 * wake, 0.10 * breath);
    // (the floor, a slab in section; his heat finds its joints)
    poly(mid, [[-1700, 900], [2400, 900], [2400, 1010], [1900, 1050], [1500, 1018], [1090, 1060], [820, 1022], [520, 1046], [180, 1018], [-260, 1064], [-700, 1024], [-1200, 1050], [-1700, 1012]]); mid.fill();
    glow.lineWidth = 3.5; for (let i = 0; i < 17; i++) { const x = -900 + i * 158 + 40 * rnd(i), a = (0.15 + 0.75 * b01) * (0.4 + 0.6 * rnd(i + 3)) * (seg(t, 0.9, 1.8) + wake); glow.strokeStyle = `rgba(255,${Math.round(90 + 60 * b01)},24,${sat(a)})`; glow.beginPath(); glow.moveTo(x, 903); glow.lineTo(x + 18 * (rnd(i + 1) - 0.5), 936); glow.lineTo(x + 34 * (rnd(i + 2) - 0.5), 968); glow.lineTo(x + 50 * (rnd(i + 5) - 0.5), 1012); glow.stroke(); }
    for (let i = 0; i < 9; i++) { const x = -1000 + i * 330, h = 90 + 170 * rnd(i + 20); poly(mid, [[x - 46, 1000], [x + 46, 1000], [x + 14, 1000 + h * 0.6], [x + 4, 1000 + h], [x - 10, 1000 + h * 0.55]]); mid.fill(); }
    // (dust shaken from the vault as he stirs)
    for (let i = 0; i < 16; i++) { const k = t - 8.35 - 0.5 * rnd(i); if (k > 0 && k < 1.3) ember(glow, -500 + 1700 * rnd(i + 9), 1050 + 620 * k * k, 7 + 9 * rnd(i), [0.9, 0.35, 0.1], 0.55 * (1 - k / 1.3)); }
    // (him: the hide's cracks breathing, then an ear, then the eye, and it finds her)
    const o = { x: 194, y: 3420 - 900 * rise + 10 * breath * (1 - wake), s: 1.5 * (1 + 0.006 * breath) * (1 + 0.5 * rise), rot: lerp(0.10, 0, io(wake)) - 0.12 * rise, nod: lerp(0.11, -0.10, io(seg(t, 8.9, 9.6))) + 0.008 * breath, open: t < 8.55 ? 0 : key(t, [[8.55, 0], [8.8, 0.35], [8.95, 0.12], [9.25, 1]]), ear: [key(t, [[7.2, -0.02], [7.35, 0.2, out], [7.55, -0.03, sm], [7.9, 0.0], [8.05, 0.24, out], [8.4, -0.10, sm], [9.6, -0.05]]), key(t, [[8.0, 0], [8.15, -0.16, out], [8.5, 0.04, sm]])], lit: 0.42 + 0.3 * b01 + 0.45 * wake };
    if (under > 0) { mid.save(); mid.translate(0, -900 * rise); poly(mid, [[-1700, 5200], [-1700, 2500], [-1250, 2560], [-760, 2720], [-300, 3080], [500, 3330], [1050, 3390], [1500, 3230], [2500, 3150], [2500, 5200]]); mid.fill(); mid.restore(); hound(mid, o); }
    return;
  }
  if (t < 13.35) { // under the hills: he runs, and the hills go by over him
    const u = t - 10.35, sp = 1050, X = u * sp, cam = [360 + X, 660 + 6 * wob(t * 3), key(t, [[10.35, 1.3], [11.1, 1.0, out], [13.35, 0.94, sm]]), 0.02 * Math.sin(t * 1.1)]; camAll(cam);
    Object.assign(G, { uTexA: tex.volcano, uCam: [360 + X * 0.55, cam[1], cam[2], cam[3]], uRect: [-200, 0, 2200, 1300], uCell: 88, uLead: 3.6, uLight: [420 + X * 0.55, 740], uLightR: 420, uLightI: 1.25, uAmb: 0.13, uHeat: 0.42, uMolten: 1.1, uPulse: [260 + X * 0.55, 760, (t * 900) % 1100, 0.45] });
    Object.assign(C, { uLightS: toScreen(cam, [430 + X, 740]), uEmber: 0.9, uWind: [2.4, 0.35], uWarp: 1.4, uFlash: 1.5 * inn(1 - seg(u, 0, 0.42)), uFlashCol: [1, 0.42, 0.09] });
    // (over him the hills, their trees and a village asleep; under him the rock)
    const x0 = X - 500, x1 = X + 1250; mid.beginPath(); mid.moveTo(x0, 60); for (let x = x0; x <= x1; x += 14) mid.lineTo(x, ridge(x, 330, 60, 1.7)); for (let x = x1; x >= x0; x -= 14) mid.lineTo(x, ridge(x, 505, 54, 6.1) + 26 * Math.abs(Math.sin(x * 0.021))); mid.closePath();
    mid.save(); mid.beginPath(); mid.moveTo(x0, ridge(x0, 320, 46, 1.7)); for (let x = x0; x <= x1; x += 14) mid.lineTo(x, ridge(x, 320, 46, 1.7)); for (let x = x1; x >= x0; x -= 14) mid.lineTo(x, ridge(x, 470, 40, 6.1) + 34 * Math.pow(Math.abs(Math.sin(x * 0.017)), 3)); mid.closePath(); mid.fill(); mid.restore();
    for (let i = Math.floor(x0 / 190); i < x1 / 190; i++) { const x = i * 190 + 80 * rnd(i), y = ridge(x, 320, 46, 1.7) + 6; if (rnd(i + 50) < 0.62) tree(mid, x, y, 130 + 90 * rnd(i + 2), i); else { mid.fillRect(x - 26, y - 40, 52, 46); poly(mid, [[x - 36, y - 38], [x, y - 78], [x + 36, y - 38]]); mid.fill(); mid.fillRect(x + 12, y - 78, 9, 30); glow.fillStyle = 'rgba(255,190,90,.9)'; glow.fillRect(x - 9, y - 28, 9, 13); } }
    hill(mid, 985, 16, 3.0, x0, x1);
    for (let i = Math.floor(x0 / 520); i < x1 / 520 + 1; i++) { const x = (i * 520 - X) * 1.0 + X, h = 120 + 90 * rnd(i + 7); poly(far, [[x - 60, 1200], [x - 24, 985 - h], [x + 10, 985 - h * 1.15], [x + 50, 1200]]); far.fill(); }
    // (rock close by, gone in a blink)
    for (let i = -1; i < 5; i++) { const x = i * 1500 - X * 0.85 + X + 500; poly(near, [[x - 130, -200], [x + 130, -200], [x + 44, 260 + 160 * rnd(i + 4)], [x + 6, 420 + 160 * rnd(i + 4)], [x - 40, 240]]); near.fill(); poly(near, [[x + 560, 1700], [x + 620, 1120], [x + 660, 1080], [x + 740, 1140], [x + 830, 1700]]); near.fill(); }
    // (him, and the fire he leaves on the rock)
    const hx = 318 + X + 40 * Math.sin(u * 1.7), gy = 985; for (let i = 0; i < 15; i++) { const q = i / 15, x = hx - 150 - q * 620, a = 1 - q; flame(glow, x + 14 * rnd(i), ridge(x, 985, 16, 3.0) + 8, 74 * a + 12, 210 * Math.pow(a, 0.7) * (0.75 + 0.5 * rnd(Math.floor(t * 9) + i)), t, i, 1, -0.55); }
    halo(glow, hx - 260, gy - 130, 420, FIRE, 0.22); run(mid, u, { x: hx, y: gy + 8 - 16 * Math.abs(Math.sin(u * 13 / 6 * PI)), s: 0.92, lit: 1.15, rot: -0.015 }); return;
  }
  // the crest: out of the hill, and the howl
  const u = t - 13.35, cam = [360, key(t, [[13.35, 690], [16, 640, out]]), key(t, [[13.35, 1.12], [16.6, 0.98, out]]), 0]; camAll(cam); const land = out(seg(u, 0, 0.42)), hk = seg(u, 0.5, 1.15);
  Object.assign(G, { uTexA: tex.volcano, uCam: cam, uCell: 92, uLead: 3.4, uLight: [430, 470], uLightR: 470, uLightI: 0.95 + 0.45 * hk, uAmb: 0.15, uHeat: 0.32 + 0.4 * hk, uMolten: 0.75 + 0.45 * hk, uPulse: [452, 330, 1100 * ((u - 0.9) * 0.8 % 1), u > 0.9 ? 0.75 : 0] });
  Object.assign(C, { uLightS: toScreen(cam, [430, 470]), uEmber: 0.85, uWind: [0.5, 1.4], uWarp: 0.8, uFlash: 0.9 * inn(1 - seg(u, 0, 0.3)), uFlashCol: [1, 0.42, 0.09] });
  hill(far, 800, 60, 2.2, -200, 1000); for (let i = 0; i < 7; i++) tree(far, 40 + i * 120, 800, 130 + 60 * rnd(i), i + 30);
  hill(mid, 992, 20, 0.6, -200, 1000); for (let i = 0; i < 9; i++) flame(glow, 30 + i * 84 + 20 * rnd(i), 1000, 52, 90 + 90 * rnd(i + 3), t, i, seg(u, 0.1 + 0.05 * i, 0.7));
  if (u < 0.42) run(mid, 0.05 + 0.1 * land, { x: lerp(-260, 330, land), y: 1000 - 150 * Math.sin(land * PI * 0.9), s: 1.12, lit: 1.1 }); else howl(mid, hk, t, { x: 372, y: 1000, s: 0.86 * (1 + 0.05 * Math.sin(seg(u, 0.42, 0.75) * PI)), sy: 1 - 0.07 * Math.sin(seg(u, 0.42, 0.72) * PI), flip: true, lit: 0.95 + 0.25 * hk });
}

// ---- 2. The Kennel Fires ------------------------------------------------------------------------------------------------------------------------

/** A burnt kennel: two leaning frames and the beam between them, still alight after three hundred years. */
function kennel(x, y, s, t, sd) {
  const c = mid; c.lineWidth = 15 * s; for (const [a, b, d, e] of [[-120, 0, -52, -190], [16, 0, -52, -190], [104, 0, 160, -170], [214, 8, 160, -170], [-74, -196, 186, -166 - 30 * rnd(sd)]]) { c.beginPath(); c.moveTo(x + a * s, y + b * s + 10); c.lineTo(x + d * s, y + e * s); c.stroke(); }
  c.lineWidth = 8 * s; for (const q of [0.25, 0.5, 0.75]) { const px = x + lerp(-52, 160, q) * s, py = y + lerp(-190, -170, q) * s; c.beginPath(); c.moveTo(px, py); c.lineTo(px + 6 * s, y); c.stroke(); }
  for (let i = 0; i < 5; i++) flame(glow, x + (-90 + i * 66) * s, y + 4, 66 * s, (150 + 130 * rnd(sd + i)) * s, t, sd + i, 1, -0.12); flame(glow, x + 52 * s, y - 172 * s, 46 * s, 120 * s, t, sd + 9, 1, -0.2); halo(glow, x + 50 * s, y - 90 * s, 300 * s, FIRE, 0.24);
}
function wolf(c, t, x, y, s, flip, sd = 0, eye = 1) { frameOf(c, 'wolf', 11, t * 14 + sd, { x, y, s, flip, foot: [220, 350] }); if (eye) ember(glow, x + (flip ? -1 : 1) * s * 118, y - 268 * s, 10 * s, GOLD, eye); }

function part(t, G, C) {
  const K = 2900, cx = key(t, [[0, 260], [3.9, 2520, (x) => 1 - Math.pow(1 - x, 1.7)], [5.2, 2660, sm], [9.6, 2670, sm], [14, 2650, sm]]), push = io(seg(t, 11.3, 14.2)), cam = [cx, lerp(key(t, [[0, 640], [4.4, 610, sm], [14, 640]]), 800, push), key(t, [[0, 1.0], [4.0, 1.0], [5.4, 0.92], [9.2, 0.95, sm], [10.2, 0.88]]) * lerp(1, 1.42, push), 0];
  const clang = Math.exp(-6 * Math.max(0, t - 8.72)) * (t > 8.72 ? 1 : 0); cam[1] += 16 * clang * Math.sin(t * 70); camAll(cam, 0.45); const Y = 985, gy = (x) => ridge(x, Y, 18, 0.9);
  const shade = io(seg(t, 9.2, 10.3)), gone = seg(t, 12.3, 13.4), roar = seg(t, 6.75, 7.0) * (1 - seg(t, 8.0, 8.3));
  Object.assign(G, { uTexA: tex.autumn, uCam: [360 + (cam[0] - 360) * 0.4, cam[1], cam[2], 0], uRect: [-100, -50, 1700, 1300], uCell: 84, uLead: 3.0, uLight: [430 + (cam[0] - 360) * 0.4, 900], uLightR: 560, uLightI: 1.35 + 0.5 * roar + 0.2 * shade, uAmb: 0.15 + 0.05 * shade, uHeat: 0.62 + 0.3 * roar, uMolten: 0.42 + 0.5 * roar + 0.2 * shade, uPulse: [560 + (cam[0] - 360) * 0.4, 560, 1300 * ((t - 6.8) * 1.1 % 1), 0.9 * roar] });
  Object.assign(C, { uLightS: [430, 900], uEmber: 0.7, uWind: [lerp(1.1, 0.35, seg(t, 3.0, 5.0)), 0.9], uWarp: 1.0, uHaze: 0.9, uShaft: 0.9, uFarTint: [0.085, 0.022, 0.016] });
  // (the hills behind; the smoke, and what stands in it)
  hill(far, 880, 70, 4.0, -300, 3600); for (let i = 0; i < 22; i++) tree(far, i * 150 + 60 * rnd(i), ridge(i * 150 + 60 * rnd(i), 880, 70, 4.0) + 8, 200 + 130 * rnd(i + 5), i);
  if (shade > 0) { const lx = 360 + (2660 - 360) * 0.45; far.globalAlpha = 1; hound(far, { x: lx + 20, y: 1190 - 270 * shade + 8 * Math.sin(t * 1.9) + 150 * gone, s: 0.68, flip: true, rot: 0.03, nod: lerp(-0.16, 0.10, io(seg(t, 10.0, 11.4))), ear: [0.05 * wob(t * 2), 0], open: key(t, [[9.75, 0], [10.05, 1, out], [11.7, 1], [12.0, 0.5], [13.2, 0.45]]), lit: 0.52 * shade * (1 - 0.6 * gone) * (0.85 + 0.15 * Math.sin(t * 7)) }); }
  hill(mid, Y, 18, 0.9, -400, 3800); block((g) => hill(g, Y, 18, 0.9, -400, 3800));
  for (let i = 0; i < 9; i++) if (i !== 7) kennel(120 + i * 372, gy(120 + i * 372) + 4, 0.9 + 0.5 * rnd(i + 2), t, i * 7);
  for (let i = 0; i < 8; i++) { const x = i * 640 + 200 - (cam[0] - 260) * 0.7; near.lineWidth = 1; poly(near, [[x - 26 + cam[0] - 260, 1500], [x - 14 + cam[0] - 260, 1010 - 130 * rnd(i)], [x + 10 + cam[0] - 260, 990 - 130 * rnd(i)], [x + 24 + cam[0] - 260, 1500]]); if (t < 5) near.fill(); }
  // (red wolves, with ash in their fur: they run with us, and circle the collar)
  const cr = 2670; for (let i = 0; i < 5; i++) { const g = seg(t, 3.0, 4.4), x0 = 340 + 700 * t + (i - 2) * 165 + 40 * Math.sin(t * 2 + i), a = (t - 3.2) * 0.9 + i * 1.257, x1 = cr + 420 * Math.cos(a), x = lerp(Math.min(x0, 2900 + i * 10), x1, io(g)), scat = seg(t, 9.8, 10.8); const X = x + (x > cr ? 1 : -1) * scat * 330, behind = g > 0.5 && Math.sin(a) < 0;
    if (t > 4.7 && i > 2) continue; wolf(mid, t * (g < 0.5 ? 1.7 : 1) * (scat > 0 && scat < 1 ? 1.6 : 1), X, gy(X) + (behind ? -6 : 14), 0.44 * (behind ? 0.88 : 1.05), g > 0.5 && Math.cos(a + PI / 2) < 0, i * 3); }
  // (the Ash-Mane: he comes, stoops, lifts the hound's collar over his own head, and it falls straight past him)
  const walk = seg(t, 4.5, 5.7), stoop = io(seg(t, 5.65, 6.0)) * (1 - io(seg(t, 6.1, 6.55))), lift = key(t, [[6.0, 0], [6.6, 1, sm], [8.25, 1], [8.72, 0, inn]]), drop = seg(t, 8.25, 8.72), down = t > 8.72;
  const mx = lerp(3260, cr, 1 - Math.pow(1 - walk, 1.5)), step = Math.sin(walk * PI * 4) * (walk < 1 ? 1 : 0), cower = io(seg(t, 10.1, 10.7)), face = lerp(1, -1, io(seg(t, 9.7, 10.05))), hy = gy(cr);
  const cR = 232, cSq = lerp(0.26, 0.3, lift), top = hy - 640, rest = hy - 14, cy = lerp(rest, top, lift) + 130 * stoop * lift - (down ? 26 * Math.abs(Math.sin((t - 8.72) * 11)) * Math.exp(-3.5 * (t - 8.72)) : 0), tilt = down ? 0.10 * Math.sin((t - 8.72) * 15) * Math.exp(-2.6 * (t - 8.72)) : 0.05 * Math.sin(t * 9) * roar, hot = 0.55 + 0.25 * Math.sin(t * 2.4) + 0.8 * push;
  if (t > 3.0 || true) collar(mid, cr, cy, cR, cSq, 'back', hot, tilt);
  if (walk > 0) { const headUp = roar, look = down ? lerp(-1.25, -0.35, io(seg(t, 9.55, 10.0))) : -0.75 - 0.25 * stoop + 0.0; mid.save(); mid.translate(mx, gy(mx) + 8 + 10 * Math.abs(step)); mid.transform(face, 0, 0, 1, 0, 0);
    const raise = Math.max(0, lift) * (down ? 0 : 1); const find = drawRig(mid, mane, { x: 0, y: 0, s: 0.5, foot: [520, 1500], sy: (1 - 0.13 * stoop) * (1 - 0.1 * cower) * (1 + 0.025 * Math.sin(t * 3) + 0.05 * roar), rot: 0.05 * step - 0.16 * stoop + 0.05 * cower + 0.015 * roar * Math.sin(t * 40), lit: 0,
      parts: { skull: { rot: lerp(look, 0.08, headUp) + 0.03 * Math.sin(t * 2.6) }, armL: { rot: lerp(-0.35 - 0.7 * stoop, 0.75, sat(raise)) + 0.12 * step + (down ? -0.3 * cower : 0) }, armR: { rot: lerp(0.35 + 0.6 * stoop, -0.75, sat(raise)) - 0.12 * step + (down ? 0.3 * cower : 0) } } }); mid.restore();
    const e = find('skull', [388, 150]); ember(glow, mx + face * e[0], gy(mx) + 8 + e[1], 15, [1, 0.62, 0.12], 1); }
  collar(mid, cr, cy, cR, cSq, 'front', hot, tilt);
  // (his claws, closed over its rim: it hangs from his hands, and does not float over them)
  if (!down && lift > 0.72) for (const d of [-1, 1]) { const hx = cr + d * 166, hy2 = cy + 0.70 * cR * cSq + d * 166 * tilt; for (let i = 0; i < 4; i++) { const fx = hx + (i - 1.5) * 19, lean2 = d * 0.12 + (i - 1.5) * 0.10, P = [[-9, 46], [-10, 2], [-8, -22], [-2, -40], [7, -52], [6, -30], [10, 0], [9, 46]].map(([a, b]) => [fx + a * d + b * lean2, hy2 + b + 3 * Math.abs(i - 1.5)]); poly(mid, P); mid.fill(); block((g) => { poly(g, P); g.fill(); }); } }
  if (clang > 0.02) for (let i = 0; i < 18; i++) { const u = t - 8.72, a = -PI * rnd(i), v = 260 + 420 * rnd(i + 7); ember(glow, cr + (rnd(i + 3) - 0.5) * 460 + Math.cos(a) * v * u, hy + Math.sin(a) * v * u + 700 * u * u, 12, GOLD, clang); }
  halo(glow, cr, hy - 10, 330, FIRE, 0.14 * hot + 0.2 * push);
}

// ---- 3. The binding ----------------------------------------------------------------------------------------------------------------------------------

/** The ember of his heart: a coal that beats. */
function heart(x, y, s, t, k) { const p = Math.pow(Math.max(0, Math.sin(t * 4.2)), 6) + 0.6 * Math.pow(Math.max(0, Math.sin(t * 4.2 - 0.7)), 6); const c = mid; c.save(); c.translate(x, y); c.scale(s * (1 + 0.07 * p), s * (1 + 0.07 * p)); poly(c, [[0, 46], [-30, 26], [-52, -4], [-54, -32], [-36, -54], [-14, -52], [-1, -34], [14, -54], [38, -56], [55, -34], [52, -6], [30, 24]]); c.fill(); const g = glow, m = c.getTransform(); c.restore(); g.save(); g.setTransform(m); g.lineWidth = 5; g.strokeStyle = `rgba(255,${Math.round(120 + 100 * p)},40,${k * (0.65 + 0.35 * p)})`; for (const L of [[[-50, -26], [-24, -18], [-6, 2], [0, 42]], [[-24, -18], [-20, -48]], [[-6, 2], [18, -14], [26, -52]], [[18, -14], [48, -16]], [[-6, 2], [-30, 18]]]) { g.beginPath(); L.forEach(([a, b], i) => (i ? g.lineTo(a, b) : g.moveTo(a, b))); g.stroke(); } g.restore(); halo(glow, x, y - 8, 150 * s * (1 + 0.3 * p), FIRE, k * (0.3 + 0.35 * p)); }

function binding(t, G, C) {
  const Y = 905, rung = seg(t, 5.05, 5.15), since = Math.max(0, t - 5.1), here = seg(t, 9.55, 10.2), touch = io(seg(t, 11.3, 11.9)), home = io(seg(t, 12.1, 13.4));
  const cam = [key(t, [[0, 420], [2.6, 350, sm], [4.6, 300, sm], [6.2, 380], [9.6, 384], [11.5, 384, sm], [16, 386]]), key(t, [[0, 700], [4.4, 640, sm], [6.2, 600], [9.4, 590, sm], [10.4, 640, out], [16, 640]]), key(t, [[0, 1.5], [2.6, 1.22, sm], [4.6, 1.1, sm], [6.2, 0.8], [9.2, 0.77, sm], [9.75, 0.76, out], [16, 0.80, sm]]), 0];
  const thud = t > 9.62 ? Math.exp(-5 * (t - 9.62)) : 0; cam[1] += 20 * thud * Math.sin(t * 66); camAll(cam);
  Object.assign(G, { uTexA: tex.volcano, uCam: cam, uRect: [-300, -300, 1400, 1700], uCell: 104, uLead: lerp(3.0, 3.8, home), uLight: [lerp(360, 470, here), lerp(620, 470, here)], uLightR: 480 + 260 * home, uLightI: 0.95 + 0.25 * rung + 0.35 * here + 0.55 * home, uAmb: 0.13 + 0.1 * home, uHeat: 0.36 + 0.12 * rung + 0.2 * here + 0.34 * home, uMolten: 0.1 + 0.55 * rung + 0.5 * here - 0.25 * home, uLightCol: [1, 0.72, lerp(0.42, 0.5, home)], uPulse: [300, 560, since * 760, 1.3 * rung * Math.exp(-since * 0.7)] });
  Object.assign(C, { uLightS: toScreen(cam, [400, 520]), uEmber: 0.2 + 0.6 * rung, uWind: [0.3, 1], uWarp: 0.25 + 0.7 * rung, uFlash: 1.3 * Math.exp(-5.5 * Math.abs(t - 9.62)), uFlashCol: [1, 0.44, 0.10] });
  // (beyond the arches, the hills; and along them, twice, each time nearer, something running)
  hill(far, 705, 26, 5.0, -900, 1700, 910);
  const p1 = seg(t, 6.2, 7.5), p2 = seg(t, 7.8, 8.95), p3 = seg(t, 9.05, 9.7); const G1 = glow;
  if (p1 > 0 && p1 < 1) { const x = lerp(-190, 960, p1), y = ridge(x, 705, 26, 5.0) + 4; run(mid, t, { x, y, s: 0.44, fps: 15, lit: 1.3 }); for (let i = 0; i < 12; i++) flame(G1, x - 90 - i * 40, y + 2, 30, 96 * (1 - i / 12), t, i, 1, -0.5); }
  if (p2 > 0 && p2 < 1) { const x = lerp(1120, -420, p2), y = 800; hill(mid, 806, 10, 1.0, -900, 1700, 910); run(mid, t, { x, y: y + 8, s: 0.8, flip: true, fps: 14, lit: 1.2 }); for (let i = 0; i < 11; i++) flame(G1, x + 150 + i * 66, y + 8, 50, 190 * (1 - i / 11), t, i, 1, 0.5); }
  block((g) => arches(g, Y, -720, 4, 720, 1100, 70)); arches(mid, Y, -720, 4, 720, 1100, 70); arches(far, Y, -555, 7, 330, 800, 24);
  // (the ring of fire, out from the altar both ways)
  const reach = 760 * out(seg(t, 5.5, 6.7)); for (let i = 0; i < 26; i++) { const x = 402 + (i % 2 ? 1 : -1) * (190 + Math.floor(i / 2) * 58), d = Math.abs(x - 402) - 160, on = seg(reach - d, 0, 70); if (on > 0) flame(glow, x, Y + 6, 46, (74 + 60 * rnd(i) + 70 * Math.exp(-Math.pow((reach - d - 60) / 90, 2))) * lerp(1, 0.62, home), t, i, on, 0); }
  const lean = 0.5 * Math.sin(Math.min(1, since * 1.6) * PI); for (const [x, sd] of [[-90, 1], [830, 2]]) brazier(mid, x, Y, 1.1, t, sd, 0.8 + 0.5 * rung, x < 360 ? lean : -lean);
  // (him)
  if (t > 9.05 && t < 9.64) { const k = p3; run(mid, t, { x: lerp(1500, 340, k), y: Y + 10 - 330 * Math.sin(k * PI), s: 1.5, flip: true, rot: lerp(0.28, -0.2, k), fps: 9, lit: 1.2 }); }
  if (t >= 9.64) { const breath = Math.sin((t - 10) * 1.9), dn = key(t, [[9.6, -1], [10.35, 0, back], [11.0, 0.12, sm], [11.75, 1], [16, 1]]);
    hound(mid, { x: lerp(858, 838, dn), y: lerp(880, 1092, dn) + 5 * breath + (dn < 0 ? -140 * -dn : 0), s: 0.64, flip: true, rot: 0.02 * breath * (1 - touch) - 0.02, nod: lerp(-0.2, 0.05, sat(dn)) + 0.05 * touch * Math.sin(seg(t, 12.6, 13.4) * PI) + 0.008 * breath, open: key(t, [[9.6, 1], [11.6, 1], [12.0, 0.42], [12.9, 0.3], [13.1, 0.0, out], [13.35, 0.38], [16, 0.32]]), ear: [key(t, [[10.6, 0], [10.8, 0.18, out], [11.0, 0], [11.7, 0], [12.2, 0.3, sm], [14.2, 0.26], [14.4, 0.05, out], [14.8, 0.28]]), key(t, [[11.7, 0], [12.2, 0.22, sm]])], lit: lerp(1.0, 0.8, home) });
    // (his collar, closing on his neck)
    const cl = seg(t, 12.0, 12.35), hot = 1 - 0.4 * seg(t, 12.4, 13.4); if (cl > 0) { const kx = lerp(402, 772, io(cl)), ky = lerp(700, 772, io(cl)) - 130 * Math.sin(cl * PI); collar(mid, kx, ky + 5 * breath, lerp(110, 226, io(cl)), 0.32, 'front', hot, lerp(0, 0.5, io(cl))); if (cl === 1) halo(glow, kx - 60, ky + 60, 260, GOLD, 0.6 * Math.exp(-4 * (t - 12.35))); } }
  // (the altar, its three pieces lit as they are named)
  const n1 = seg(t, 0.8, 1.3), n2 = seg(t, 1.6, 2.1), n3 = seg(t, 2.4, 2.9); const slab = (c) => { c.fillRect(256, 765, 290, 28); c.fillRect(274, 790, 254, 120); c.fillRect(260, 880, 282, 30); }; slab(mid); block(slab);
  if (t < 12.0) { const a = seg(t, 9.55, 9.7); mid.save(); mid.lineWidth = 21; mid.beginPath(); mid.arc(402, 652, 104, 0, 7); mid.stroke(); mid.fillRect(370, 742, 64, 26); mid.restore(); glow.lineWidth = 4; glow.strokeStyle = `rgba(255,130,40,${0.2 + 0.75 * n2})`; glow.beginPath(); glow.arc(402, 652, 104, 0, 7); glow.stroke(); glow.strokeStyle = `rgba(255,205,110,${n2})`; glow.strokeRect(383, 745, 38, 18); }
  const melt = 1 - seg(t, 9.4, 9.7); if (melt > 0) heart(306, 742, 0.72, t, (0.3 + 0.7 * n1) * melt);
  const up = io(seg(t, 3.9, 4.6)), put = io(seg(t, 6.6, 7.2)), sw = since > 0 ? 1.0 * Math.exp(-2.2 * since) * Math.sin(since * 13) : -0.5 * io(seg(t, 4.65, 5.05)); const hand = [246, 560], bx = lerp(502, hand[0], up * (1 - put)), by = lerp(698, hand[1] + 6, up * (1 - put)) - 90 * Math.sin(up * PI) * (up < 1 ? 1 : 0) - 60 * Math.sin(put * PI);
  bell(mid, bx, by, 0.8, sw, 0.35 + 0.65 * n3); if (n3 > 0 && t < 4) halo(glow, bx, by + 50, 90, GOLD, 0.4 * Math.sin(n3 * PI));
  for (let i = 0; i < 4; i++) { const k = since - i * 0.16; if (k > 0 && k < 1.5) { glow.strokeStyle = `rgba(255,214,140,${0.75 * Math.pow(1 - k / 1.5, 1.5)})`; glow.lineWidth = 5 - i; glow.beginPath(); glow.arc(hand[0], hand[1] + 50, 60 + 620 * out(k / 1.5), 0, 7); glow.stroke(); } }
  // (she stands her ground; the fire blows her robe back; then her hand is on his muzzle)
  const flinch = seg(t, 9.55, 9.75) * (1 - seg(t, 10.7, 11.2)); const pose = [[0, 'rest'], [3.6, 'reach'], [7.35, 'rest'], [9.6, 'shield'], [10.95, 'reach']];
  summoner(mid, pose, t, { x: 95, y: Y, s: 0.36, rot: -0.07 * flinch + 0.03 * touch + 0.016 * home * Math.sin(t * 2.6), skew: 0.05 * flinch });
  // (the floor, over his chest: a black step the hall stands on)
  glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = '#000'; glow.fillRect(-1500, Y + 12, 4000, 900); glow.restore(); mid.fillRect(-1500, Y, 4000, 1200);
  halo(glow, 420, 560, 520, GOLD, 0.10 * home);
}

// ---- The call: his breath --------------------------------------------------------------------------------------------------------------------------------
// (docs/notes/askel-shadow-call.md: the attack itself, seen in the fight in place of the board, and no sound of its own. An eye opens in the coals; he comes
// down on them; he takes the light out of the glass; and gives it back. Its last six frames are fire from edge to edge, going from left to right, for the board to come
// back out of. Its foes are nobody's army: a helm, a cloak, a spear.)

/** A foe of no army in particular, 150 high: `go` its running (radians), `lean`, `up` how far its head is thrown back; `rot` for one that has left the ground. */
export function shape(g, x, y, s, { go = 0, moving = 0, lean = 0, up = 0, rot = 0, flip = false, sd = 0, spear = 1 }) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(flip ? -s : s, s); const st = (px, ph) => { const a = 0.75 * moving * Math.sin(go + ph); poly(g, [[px - 9, -60], [px + 9, -60], [px + 7 + 30 * Math.sin(a), -26], [px + 9 + 62 * Math.sin(a), 0], [px - 9 + 62 * Math.sin(a), 0], [px - 7 + 24 * Math.sin(a), -28]]); g.fill(); }; st(-8, 0); st(9, PI); g.rotate(lean);
    if (spear) { g.save(); g.translate(16, -88); g.rotate(0.2 - 1.1 * moving + 0.25 * (rnd(sd) - 0.5) + up * 0.5); g.fillRect(-2.6, -118, 5.2, 190); poly(g, [[-8, -114], [0, -146], [8, -114]]); g.fill(); g.restore(); }
    g.beginPath(); g.moveTo(-14, -122); g.quadraticCurveTo(-34 - 26 * moving, -84, -32 - 44 * moving, -34 + 8 * Math.sin(go * 2)); g.lineTo(-10 - 20 * moving, -44); g.lineTo(18, -42); g.quadraticCurveTo(26, -92, 14, -122); g.closePath(); g.fill(); g.beginPath(); g.ellipse(20, -82, 17, 24, 0.1, 0, 7); g.fill();
    g.save(); g.translate(1, -122); g.rotate(-0.55 * up); g.beginPath(); g.arc(0, -12, 15, 0, 7); g.fill(); if (rnd(sd + 4) < 0.55) { poly(g, [[-15, -14], [-22, -36], [-6, -25], [0, -34], [6, -25], [22, -36], [15, -14]]); g.fill(); } else { poly(g, [[-16, -10], [0, -42], [16, -10]]); g.fill(); } g.restore(); g.restore(); }
export function foe(c, x, y, s, o) { shape(c, x, y, s, o); block((g) => shape(g, x, y, s, o)); }

/** The head that breathes: the leaping painting, turned to face right. `gape` how much further the jaw drops. Hands back a point finder. */
const JAWS = { jaw: { poly: [[316, 490], [350, 514], [395, 507], [450, 480], [490, 446], [560, 440], [570, 530], [455, 546], [425, 566], [330, 584], [306, 530]], pivot: [505, 446], r: 34, cut: [[316, 490], [350, 514], [395, 507], [450, 480], [486, 452], [520, 470], [500, 524], [446, 540], [425, 566], [330, 584], [306, 530]] } };
const breather = (o) => drawRig(mid, jaws, { foot: [600, 900], flip: true, ...o, parts: { jaw: { rot: -(o.gape ?? 0) } } });
const scrap = [0, 1].map(() => new OffscreenCanvas(560, 560).getContext('2d'));
/** A foe in the breath: lit on the side it comes from, then eaten away from that side, its edges burning (`k` 0 to 1), then not there. */
function burnt(x, y, s, k, o) {
  const [a, b] = scrap, eat = (c, q) => { c.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 34; i++) { const cx = 150 + 260 * rnd(i + o.sd), cy = 90 + 330 * rnd(i * 3 + o.sd), born = 0.75 * (cx - 150) / 260 + 0.2 * rnd(i + 8), r = 84 * Math.max(0, q * 1.25 - born); if (r > 0) { c.beginPath(); c.arc(cx, cy, r, 0, 7); c.fill(); } } c.globalCompositeOperation = 'source-over'; };
  for (const c of [a, b]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 560, 560); c.fillStyle = c === a ? '#000' : '#ff7418'; } const S = { ...o, rot: 0 }; shape(a, 280, 420, 2, S); shape(b, 280, 420, 2, S); if (k > 0) { eat(a, k); eat(b, k - 0.10); }
  const put = (c, pic, dx, al = 1) => { c.save(); c.translate(x, y); c.rotate(o.rot ?? 0); c.scale(s / 2, s / 2); c.globalAlpha = al; c.drawImage(pic.canvas, -280 + dx, -420); c.restore(); }; put(mid, a, 0); put(glow, b, -7, 0.75); block((g) => put(g, a, 0));
}

function call(t, G, C) {
  Object.assign(G, { uTexA: tex.volcano, uCell: 90, uLead: 3.6 }); C.uDusk = [1, 1, 1];
  if (t < 0.8) { // coals under black paper; an eye; and the light goes out from it along the lead
    const o = key(t, [[0.12, 0], [0.24, 0.35, out], [0.30, 0.12], [0.44, 1, out]]), go = seg(t, 0.36, 0.8), cam = [360, 640, lerp(1.0, 1.07, t / 0.8), 0]; camAll(cam); const E = [402, 560];
    Object.assign(G, { uCam: cam, uLight: E, uLightR: 300, uLightI: 1.0 + 0.5 * go, uAmb: 0.10, uHeat: 0.22 + 0.42 * go, uMolten: 0.55 + 0.9 * go, uReach: [E[0], E[1], 60 + 1050 * out(go), 0.035], uPulse: [E[0], E[1], 1000 * go, 0.9 * (go > 0 ? 1 : 0)] }); Object.assign(C, { uLightS: E, uEmber: 0.25 + 0.5 * go, uWind: [0.1, 0.6], uWarp: 0.5 });
    hound(mid, { x: 268, y: 1560, s: 0.94, nod: 0.03 - 0.05 * o, rot: 0, open: o, ear: [-0.03 - 0.08 * go, 0.03 + 0.06 * go], lit: 0.10 + 0.75 * go * go + 0.12 * o }); return;
  }
  if (t < 1.62) { // down the slope at them, and at us
    const u = (t - 0.8) / 0.82, tilt = 0.40, cam = [360 + 7 * Math.sin(t * 60) * u, 640 + 9 * Math.sin(t * 71) * u, 1, 0]; camAll(cam); const g1 = (x) => 560 + (x - 40) * 0.72;
    Object.assign(G, { uCam: [cam[0], cam[1], 1 + 0.25 * u, 0.18], uLight: [lerp(120, 380, u), lerp(420, 700, u)], uLightR: 440, uLightI: 1.35, uAmb: 0.15, uHeat: 0.55 + 0.25 * u, uMolten: 1.25, uPulse: [100, 400, 1500 * u, 0.6] }); Object.assign(C, { uLightS: [lerp(120, 380, u), lerp(420, 700, u)], uEmber: 1, uWind: [1.8, -1.4], uWarp: 1.3 });
    poly(far, [[-300, 300], [120, 520], [420, 800], [900, 1010], [900, 1700], [-300, 1700]]); far.fill(); for (let i = 0; i < 4; i++) tree(far, -10 + i * 120, 470 + i * 92, 150 + 40 * rnd(i), i + 3); poly(mid, [[-400, g1(-400) + 30], [-100, g1(-100)], [330, g1(330) + 26], [560, 960], [1100, 1050], [1100, 2000], [-400, 2000]]); mid.fill(); block((g) => { poly(g, [[-400, g1(-400) + 30], [-100, g1(-100)], [330, g1(330) + 26], [560, 960], [1100, 1050], [1100, 2000], [-400, 2000]]); g.fill(); });
    const rk = [[430, 930, 1.0, 1], [505, 955, 1.15, 6], [590, 985, 1.3, 11], [668, 1015, 1.42, 4]]; const jump = 0.42;
    if (u < jump) { const q = u / jump, S = lerp(0.42, 0.92, q * q), x = lerp(-40, 270, q); for (let i = 1; i < 13; i++) { const xx = x - i * 40 * S; flame(glow, xx, g1(xx) + 24, 100 * S, 300 * S * (1 - i / 15), t, i, 1, -0.4); } run(mid, t, { x, y: g1(x) + 26, s: S, rot: tilt, lit: 1.2, fps: 16 }); }
    else { const q = (u - jump) / (1 - jump), S = lerp(0.46, 1.75, q * q); halo(glow, lerp(300, 420, q), 700, 500, FIRE, 0.3); breather({ x: lerp(250, 150, q), y: lerp(840, 1330, q * q) - 120 * Math.sin(q * PI), s: S, rot: lerp(0.16, -0.08, q), gape: 0.18 * q, lit: 1.15 }); }
    rk.forEach(([x, y, s, sd], i) => { const h = u - (0.52 + i * 0.075); if (h < 0) foe(mid, x, y, s, { flip: true, up: 0.5 * seg(u, 0.2, 0.5), lean: -0.10 - 0.18 * seg(u, 0.3, 0.6), sd }); else { const p = h * 0.82; foe(mid, x + p * (700 + 300 * rnd(sd)), y - 60 - (1500 + 500 * rnd(sd + 2)) * p + 1700 * p * p, s * (1 + 1.6 * p), { rot: (4 + 5 * rnd(sd)) * p, sd, moving: 0.8, go: sd, spear: i % 2 }); ember(glow, x, y - 100, 120, FIRE, Math.exp(-9 * p)); } }); return;
  }
  const Y = 1015, LINE = [[396, 1.08, 3], [448, 1.22, 7], [504, 1.14, 12], [562, 1.30, 1], [622, 1.18, 9], [690, 1.26, 16]];
  if (t < 2.55) { // he takes the light out of the glass
    const u = (t - 1.62) / 0.93, inh = io(seg(u, 0.05, 0.62)), hush = seg(u, 0.62, 0.7), cam = [lerp(352, 344, u), 660, lerp(0.94, 1.02, sm(u)), 0]; camAll(cam); const f = u < 0.62 ? Math.floor(lerp(0, 10.9, seg(u, 0.02, 0.62))) : 11 + Math.floor((t * 7) % 2), M = [lerp(415, 312, inh), lerp(450, 312, inh)], T = [lerp(200, 285, inh), lerp(760, 470, inh)];
    Object.assign(G, { uCam: cam, uLight: [M[0], M[1] + 60], uLightR: lerp(460, 300, inh), uLightI: lerp(1.3, 0.9, inh), uAmb: lerp(0.15, 0.10, inh), uHeat: lerp(0.55, 0.30, inh), uMolten: lerp(1.2, 0.8, inh), uReach: [M[0], M[1], lerp(1500, 250, inh) + 8 * Math.sin(t * 9) * hush, lerp(1, 0.13, inh)], uPulse: [M[0], M[1], lerp(1100, 60, (u * 2.2) % 1), 1.1 * (1 - hush)] });
    Object.assign(C, { uLightS: M, uEmber: 0.6 * (1 - inh), uWind: [-1.6 * (1 - hush), 0.3], uWarp: 0.5 * (1 - hush), uShaft: 0.6 });
    // (what is loose in the air goes in to him: sparks, leaves, the glow of the lead)
    for (let i = 0; i < 46; i++) { const q = (u * 1.9 + rnd(i)) % 1, k = q * q, a = (rnd(i + 3) - 0.5) * 2.0, r = lerp(620 + 240 * rnd(i + 5), 8, k), x = M[0] + Math.cos(a) * r, y = M[1] + Math.sin(a + 0.6 * (1 - k)) * r * 0.8; ember(glow, x, y, 9 * (1 - 0.5 * k), GOLD, (1 - hush) * Math.min(1, q * 4) * 0.95, 1 + 2.4 * k); }
    mid.fillRect(-300, Y, 1400, 900); block((g) => g.fillRect(-300, Y, 1400, 900)); glow.fillStyle = `rgba(255,120,40,${0.30 * (1 - 0.3 * inh)})`; glow.fillRect(-300, Y - 1, 1400, 2.5);
    frameOf(mid, 'askel-inhale', 18, f, { foot: [500, 836], x: 112, y: Y + 4, s: 1.02 * (1 + 0.03 * inh), flip: true, lit: lerp(1.0, 0.62, inh) }); halo(glow, T[0], T[1], 170, FIRE, 0.12 + 0.42 * inh + 0.10 * hush * Math.sin(t * 21)); ember(glow, T[0] + 6, T[1], 90, [1, 0.62, 0.2], 0.55 * inh + 0.15 * hush); ember(glow, M[0], M[1], 34 + 26 * hush, [1, 0.8, 0.4], 0.3 * inh + 0.6 * hush);
    // (their cloaks and their shadows pulled towards him)
    LINE.forEach(([x, s, sd], i) => { const pull = inh * (1 + 0.12 * Math.sin(t * 16 + sd)) * (1 - 0.45 * hush); foe(mid, x + 5 * Math.sin(t * 25 + i) * inh * (1 - hush), Y + 8, s, { flip: false, lean: -0.24 * pull, moving: 0.62 * pull, go: 0.5 * PI, up: 0.2 * hush, sd }); glow.save(); glow.globalCompositeOperation = 'destination-out'; const L = 260 * pull; poly(glow, [[x - 16, Y], [x + 16, Y], [x - L, Y + 34], [x - L - 40, Y + 26]]); glow.fill(); glow.restore(); }); return;
  }
  // the breath: out of the throat, along the line of them; and round, to us
  const u = seg(t, 2.55, 3.85), v = seg(t, 3.78, 4.45), open = out(seg(t, 2.55, 2.66)), swing = key(t, [[2.55, -0.20], [2.72, -0.06, out], [3.0, 0.02, sm], [3.65, 0.17, sm], [3.95, 0.04]]), shake = (0.5 + 0.8 * v) * open, cam = [lerp(338, 462, sm(seg(t, 2.62, 3.55))) + 7 * shake * Math.sin(t * 63), lerp(690, 672, u) + 8 * shake * Math.sin(t * 77), key(t, [[2.55, 1.16], [2.72, 1.08, out], [3.7, 1.02, sm], [4.3, 1.12]]), 0.012 * Math.sin(t * 31) * shake]; camAll(cam);
  const hx = lerp(104, 112, u) - 14 * open - 1300 * Math.pow(v, 1.9), hy = 1130 + 10 * Math.sin(t * 40) * open, hs = 0.80 * (1 + 0.10 * u + 0.7 * inn(v));
  const o = { x: hx, y: hy, s: hs, rot: swing * 0.9 + 0.02 * Math.sin(t * 47) * open, gape: 0.30 * open + 0.03 * Math.sin(t * 52), lit: 1.15 + 0.35 * open };
  // (where his throat is, before the rest is laid: the fire comes from it)
  const c0 = Math.cos(o.rot), s0 = Math.sin(o.rot), mx = -(395 - 600) * hs, my = (478 - 900) * hs, M = [hx + mx * c0 - my * s0, hy + mx * s0 + my * c0];
  Object.assign(G, { uCam: cam, uLight: [M[0] + 180, M[1]], uLightR: 520, uLightI: lerp(0.5, 0.95, open), uAmb: 0.08, uHeat: 0.24 + 0.16 * open + 0.16 * u, uMolten: 0.5 + 0.55 * open, uMelt: 1.5 * sm(seg(t, 2.8, 3.9)), uReach: [M[0], M[1], 190 + 1050 * open, 0.30], uBreath: [M[0], M[1], swing * 1.15 + 0.13, 60 + 1250 * out(seg(t, 2.55, 2.95))], uBreathB: [46 + 26 * u, lerp(0.60, 1.0, sm(u)) + 0.5 * v, open, 0] });
  if (v > 0) G.uBlast = [lerp(M[0] + 40, 150, v), lerp(M[1], 660, v), 30 + 2400 * Math.pow(v, 1.5), Math.min(1, v * 5)];
  Object.assign(C, { uLightS: toScreen(cam, [M[0] + 120, M[1]]), uEmber: 1, uWind: [3.2, 0.25], uWarp: 1.6 * open, uShaft: 1.0 * (1 - v), uHaze: 0.22 });
  C.uShaft = 0.4 * (1 - v); const floor = 1 - v; if (floor > 0) { mid.fillRect(-300, Y + 900 * v * v, 1500, 900); block((g) => g.fillRect(-300, Y + 900 * v * v, 1500, 900)); }
  LINE.forEach(([x, s, sd], i) => { const at = 0.16 + i * 0.115, h = (t - 2.55) - at; // (shields up; then off their feet; then not there)
    if (h < 0.34) { const b = seg(h, -0.1, 0.05); burnt(x + 14 * inn(seg(h, 0, 0.34)), Y + 8, s, 0.16 * seg(h, 0.12, 0.34), { lean: 0.05 + 0.26 * b, up: -0.6 * b, moving: 0.45 * b, go: -0.5 * PI, sd }); }
    else if (h < 0.95) { const q = h - 0.34; burnt(x + 14 + q * (10 + 60 * rnd(sd)), Y + 8 - 620 * q * (0.7 + 0.6 * rnd(sd + 3)) + 300 * q * q, s, 0.16 + 0.95 * seg(q, 0.08, 0.6), { lean: 0.3, rot: q * (1.2 + 1.6 * rnd(sd + 1)), moving: 0.8, go: sd + q * 6, sd, spear: i % 2 }); for (let j = 0; j < 9; j++) ember(glow, x + 40 + q * (260 + 500 * rnd(j + sd)), Y - 90 - 520 * q * rnd(j) - 100 * rnd(j + 5) + 70 * Math.sin(q * 9 + j), 11, GOLD, 1 - q * 1.4, 1.8); } });
  // (shards of the panes carried in it, and sparks)
  for (let i = 0; i < 26; i++) { const q = (t * (1.5 + rnd(i)) + rnd(i + 9)) % 1, r = 60 + 950 * q, a = swing * 1.15 + 0.13 + (rnd(i + 4) - 0.5) * 0.62, x = M[0] + Math.cos(a) * r, y = M[1] + Math.sin(a) * r, z = (7 + 13 * rnd(i + 2)) * (0.5 + q), w = q * 14 + i; if (open < 1 || v > 0.5) continue; if (i % 3) ember(glow, x, y, z * 0.8, [1, 0.85, 0.5], 0.9 * (1 - q), 2.2); else { poly(mid, [[x + z * Math.cos(w), y + z * Math.sin(w)], [x + z * 0.6 * Math.cos(w + 2), y + z * 0.6 * Math.sin(w + 2)], [x + z * 0.8 * Math.cos(w + 4), y + z * 0.8 * Math.sin(w + 4)]]); mid.fill(); } }
  if (v < 0.8) breather(o); halo(glow, M[0], M[1], 150 + 60 * u, [1, 0.55, 0.18], 0.38 * open * (1 - v)); ember(glow, M[0] - 10, M[1] - 4, 52, [1, 0.8, 0.45], 0.8 * open * (1 - v), 1.6);
}
// ---- the long call: the same attack with all of it in (docs/notes/eidolon-calls.md). Its last two thirds of a second are the call's own, picture for picture: the board's landing is joined to them.

const LONG = 100 / 24;
/** They see it: a camp under a hill, and what gets up behind the hill. */
function seen(t, G, C) {
  const u = seg(t, 0.95, 1.80), Y = 880, up = io(seg(u, 0, 0.8)), cam = [360 + 4 * up * Math.sin(t * 53), 650 + 5 * up * Math.sin(t * 61), lerp(1.08, 0.98, u), 0]; camAll(cam); const E = [410, lerp(980, 640, up)];
  Object.assign(G, { uCam: cam, uLight: E, uLightR: 520, uLightI: lerp(0.8, 1.35, up), uAmb: 0.10, uHeat: lerp(0.3, 0.6, up), uMolten: 1.1, uReach: [E[0], E[1], 1200, 0.2], uPulse: [E[0], E[1], 900 * ((t * 1.6) % 1), 0.7] }); Object.assign(C, { uLightS: E, uEmber: 0.7, uWind: [0.3, -1.2], uWarp: 0.7, uHaze: 0.35 });
  hound(mid, { x: 268, y: lerp(2000, 1610, up), s: 0.94, nod: 0.02 - 0.05 * up, rot: 0, open: 1, ear: [-0.10 * up, 0.08 * up], lit: lerp(0.5, 1.0, up) });
  for (const [c, y, a, sd] of [[mid, Y, 26, 4]]) { hill(c, y, a, sd, -300, 1100, 2400); block((g) => hill(g, y, a, sd, -300, 1100, 2400)); }
  for (const [x, i] of [[150, 1], [420, 2], [610, 3]]) { const y = ridge(x, Y, 26, 4) + 6; flame(glow, x, y, 46, 120 + 20 * Math.sin(t * 17 + i), t, i, 1, 0.25 * up); halo(glow, x, y - 40, 170, FIRE, 0.35); }
  for (let i = 0; i < 13; i++) { const sd = i * 5 + 2, x0 = 40 + i * 52 + 14 * rnd(sd), turn = 0.12 + 0.35 * rnd(sd + 1), flee = Math.max(0, u - turn - 0.12), x = x0 + (rnd(sd + 2) < 0.75 ? 1 : 0) * 260 * flee, y = ridge(x, Y, 26, 4) + 8; foe(mid, x, y, 0.72 + 0.2 * rnd(sd + 3), { sd, flip: u < turn, go: t * 15 + sd, moving: flee > 0 ? 0.85 : 0.08, up: u > turn ? 0.9 * (1 - seg(flee, 0, 0.12)) : -0.2, lean: flee > 0 ? 0.2 : -0.14 * seg(u, turn, turn + 0.1), spear: i % 3 ? 1 : 0 }); }
}
/** Along the flat, through the first two ranks of them. */
function ranks(t, G, C) {
  const u = seg(t, 1.80, 2.50), Y = 960, cam = [370 + 8 * Math.sin(t * 60), 640 + 10 * Math.sin(t * 71), lerp(1.12, 0.98, u), 0.03 * Math.sin(t * 23)], hx = lerp(-80, 270, out(u)), S = 1.32; camAll(cam);
  Object.assign(G, { uCam: [cam[0] + 1500 * u, cam[1], cam[2], cam[3]], uLight: [hx + 120 + 1500 * u, 640], uLightR: 460, uLightI: 1.35, uAmb: 0.13, uHeat: 0.55, uMolten: 1.2, uPulse: [hx + 1500 * u, 800, 1100 * ((u * 2) % 1), 0.7] }); Object.assign(C, { uLightS: [hx + 120, 640], uEmber: 1, uWind: [-3.4, -0.4], uWarp: 1.2 });
  mid.fillRect(-400, Y, 1700, 900); block((g) => g.fillRect(-400, Y, 1700, 900)); glow.fillStyle = 'rgba(255,120,40,.45)'; glow.fillRect(-400, Y - 1, 1700, 3);
  for (let i = 1; i < 15; i++) flame(glow, hx - i * 46, Y + 6, 104, 330 * (1 - i / 17), t, i, 1, -0.5); run(mid, t, { x: hx, y: Y + 6 - 16 * Math.abs(Math.sin(t * 13)), s: S, rot: 0.02 * Math.sin(t * 20), lit: 1.2, fps: 16 });
  for (let i = 0; i < 16; i++) { const sd = i * 3 + 1, w = 560 + (i < 8 ? 0 : 720) + (i % 8) * 62, x = w - 1750 * u, meet = (w - hx - 150) / 1750, h = (u - meet) * 0.70, s = 0.95 + 0.3 * rnd(sd); if (h < 0) foe(mid, x, Y + 4, s, { flip: true, up: 0.7, lean: -0.22 * seg(u, 0.1, 0.4), sd, moving: 0.2, spear: 1 }); else { const x1 = hx + 190 + h * (2600 * rnd(sd + 2) - 500), y1 = Y - 90 - (500 + 2300 * rnd(sd + 1)) * h + 1500 * h * h; burnt(x1, y1, s * (1 + 1.3 * h), 0.12 + 0.8 * seg(h, 0.12, 0.42), { sd, rot: (5 + 7 * rnd(sd)) * h, moving: 0.8, go: sd, spear: i % 2 }); ember(glow, hx + 170, Y - 130, 130, FIRE, Math.exp(-12 * h) * 0.7); } }
}
/** He stops. The ground takes the heat of him. */
function stopped(t, G, C) {
  const u = seg(t, 3.32, 3.92), Y = 900, hit = out(seg(u, 0, 0.34)), sh = 16 * Math.exp(-6 * u), cam = [360 + sh * Math.sin(t * 77), 640 + sh * Math.sin(t * 91), lerp(1.12, 1.0, out(u)), 0]; camAll(cam); const X = lerp(-560, -20, hit), P = [X + 330, Y + 6];
  Object.assign(G, { uCam: cam, uLight: [P[0], 620], uLightR: 480, uLightI: 1.2, uAmb: 0.12, uHeat: 0.55, uMolten: 1.2, uPulse: [P[0], P[1], 1200 * out(u), 1.2] }); Object.assign(C, { uLightS: P, uEmber: 1, uWind: [2.6 * (1 - u), -0.6], uWarp: 0.9 });
  mid.fillRect(-400, Y, 1700, 1200); block((g) => g.fillRect(-400, Y, 1700, 1200));
  // (the floor opening in red lines from under his feet, and the light coming up through them)
  const g = glow; g.lineCap = 'round'; for (let i = 0; i < 13; i++) { let x = P[0] - 130 + 260 * rnd(i + 2), y = Y + 8, a = lerp(0.06, PI - 0.06, (i + 0.5) / 13); const n = Math.floor(13 * out(seg(u, 0.10 + 0.05 * rnd(i), 0.85))); for (let j = 0; j < n; j++) { const l = 44 + 30 * rnd(i * 7 + j), x1 = x + Math.cos(a) * l, y1 = y + Math.sin(a) * l * 0.72, k = 1 - 0.05 * j; for (const [w, c] of [[17, `rgba(255,70,10,${0.30 * k})`], [6 * k + 1, `rgba(255,150,50,${0.95 * k})`], [2.2, `rgba(255,240,190,${k})`]]) { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x1, y1); g.stroke(); } x = x1; y = y1; a += (rnd(i * 5 + j * 3) - 0.5) * 0.9; } }
  halo(g, P[0], Y + 20, 460, FIRE, 0.5 * hit); frameOf(mid, 'askel-inhale', 18, 0, { foot: [500, 836], x: X, y: Y + 10, s: 1.75, flip: true, lit: 1.15 });
  for (let i = 0; i < 44; i++) { const a = -PI * (0.04 + 0.5 * rnd(i)), v = 500 + 1000 * rnd(i + 4), q = u * 0.6; ember(g, P[0] + Math.cos(a) * v * q, Y + Math.sin(a) * v * q + 900 * q * q, 11, GOLD, 1.2 * (1 - u), 1.8); }
  for (let i = 0; i < 18; i++) { const r = (12 + 26 * rnd(i)) * (1 - 0.4 * u), a = -PI * (0.05 + 0.4 * rnd(i + 7)), v = 600 + 900 * rnd(i + 1), q = u * 0.6; mid.save(); mid.translate(P[0] + Math.cos(a) * v * q, Y + Math.sin(a) * v * q + 1100 * q * q); mid.rotate(q * 12 + i); poly(mid, [[-r, -r * 0.4], [r * 0.2, -r * 0.8], [r, r * 0.1], [0, r * 0.7]]); mid.fill(); mid.restore(); }
}
/** The breath over the whole host of them, away to the horizon; and the window running. */
function over(t, G, C) {
  const u = seg(t, 6.20, 7.55), HY = 660, sw = lerp(-0.10, 1.10, sm(u)), sh = 5, cam = [360 + sh * Math.sin(t * 63), 640 + sh * Math.sin(t * 77), lerp(1.06, 0.98, u), 0]; camAll(cam); const hs = 0.70, hx = -10, hy = 890 + 7 * Math.sin(t * 40), rot = sw * 0.46, c0 = Math.cos(rot), s0 = Math.sin(rot), mx = 205 * hs, my = -422 * hs, M = [hx + mx * c0 - my * s0, hy + mx * s0 + my * c0], A = sw + 0.04;
  Object.assign(G, { uCam: cam, uLight: [M[0] + 200, M[1] + 200 * sw], uLightR: 600, uLightI: 1.0, uAmb: 0.10, uHeat: 0.34 + 0.16 * u, uMolten: 1.1, uMelt: 1.5 * sm(seg(u, 0.1, 1)), uReach: [M[0], M[1], 1300, 0.34], uBreath: [M[0], M[1], A, 1400], uBreathB: [48 + 12 * u, 0.72, 1, 0] }); Object.assign(C, { uLightS: [M[0] + 200, M[1]], uEmber: 1, uWind: [3.4, 0.5], uWarp: 1.7, uShaft: 0.4, uHaze: 0.25 });
  for (let r = 0; r < 8; r++) { const q = r / 7, y = lerp(HY + 26, 1300, Math.pow(q, 1.7)), s = lerp(0.16, 1.35, Math.pow(q, 1.5)), step = 66 * s + 9, n = Math.ceil(640 / step); for (let i = 0; i <= n; i++) { const sd = r * 41 + i * 3, x = 150 + i * step + 12 * s * rnd(sd) + (r % 2) * step * 0.5, a = Math.atan2(y - 90 * s - M[1], x - M[0]), h = (sw - a + 0.16) / 0.50 + 0.25 * u; const o = { sd, go: sd, moving: 0.15, up: 0.4, lean: -0.08, spear: 1 };
      if (h < 0) foe(mid, x, y, s, { ...o, lean: 0.10 + 0.10 * Math.sin(t * 20 + sd), moving: 0.45 }); else if (h < 0.85) { const f = Math.max(0, h - 0.18); burnt(x + 240 * f * (0.4 + rnd(sd)), y - 300 * f * rnd(sd + 2), s, 1.05 * seg(h, 0.05, 0.85), { ...o, lean: 0.3, moving: 0.7, up: -0.5, rot: f * (1 + 1.5 * rnd(sd)) }); if (sd % 2) ember(glow, x + 60 + 420 * f, y - 120 * s - 260 * f, 9, GOLD, 1 - h, 1.6); } else if (sd % 4 === 0) ember(glow, x, y - 6, 16 * s + 3, FIRE, 0.7); } }
  for (let i = 0; i < 40; i++) { const q = (t * (1.7 + rnd(i)) + rnd(i + 9)) % 1, r = 60 + 1050 * q, a = A + (rnd(i + 4) - 0.5) * 0.55; ember(glow, M[0] + Math.cos(a) * r, M[1] + Math.sin(a) * r, 5 + 9 * rnd(i + 2), [1, 0.85, 0.5], 0.9 * (1 - q), 2.2); }
  breather({ x: hx, y: hy, s: hs, rot, gape: 0.31 + 0.03 * Math.sin(t * 52), lit: 1.4 }); halo(glow, M[0], M[1], 190, [1, 0.55, 0.18], 0.38); ember(glow, M[0] - 10, M[1] - 4, 48, [1, 0.8, 0.45], 0.8, 1.6);
}
function calllong(t, G, C) {
  if (t < 0.95) return call(key(t, [[0, 0.15], [0.22, 0.36], [0.95, 0.799]], (x) => x), G, C); if (t < 1.80) { Object.assign(G, { uTexA: tex.volcano, uCell: 90, uLead: 3.6 }); return seen(t, G, C); } if (t < 2.50) { Object.assign(G, { uTexA: tex.volcano, uCell: 90, uLead: 3.6 }); return ranks(t, G, C); } if (t < 3.32) return call(0.8 + (t - 2.50), G, C); if (t < 3.92) { Object.assign(G, { uTexA: tex.volcano, uCell: 90, uLead: 3.6 }); return stopped(t, G, C); }
  if (t < 5.42) { // the breath drawn, longer: and every fire there is leans in to him, and goes out
    const q = key(t, [[3.92, 1.66], [5.02, 2.19], [5.42, 2.549]], (x) => x), inh = io(seg(t, 3.95, 4.95)), gone = seg(t, 4.75, 5.02); call(q, G, C); G.uTime = C.uTime = t; const Yy = 1015; if (gone < 1) for (const [x, w, h] of [[430, 44, 130], [505, 30, 96], [590, 52, 150], [672, 40, 120]]) { flame(glow, x - 26 * inh, Yy + 2, w * (1 - 0.6 * gone), (h + 110 * inh) * (1 - gone), t, x, 1, -1.5 * inh); halo(glow, x - 20 * inh, Yy - 40, 150, FIRE, 0.35 * (1 - gone)); for (let i = 0; i < 9; i++) { const k = (t * 1.5 + rnd(i + x)) % 1, X0 = lerp(x, 330, k * k), Y0 = lerp(Yy - 80, 400, k) + 60 * Math.sin(k * PI) * (rnd(i) - 0.5); ember(glow, X0, Y0, 13 * (1 - 0.6 * k), GOLD, inh * (1 - gone) * (1 - 0.5 * k), 2); } } return; }
  if (t < 6.20) { call(lerp(2.55, 3.28, seg(t, 5.42, 6.20)), G, C); return; } if (t < 7.55) { Object.assign(G, { uTexA: tex.volcano, uCell: 90, uLead: 3.6 }); return over(t, G, C); }
  if (t < 3.78 + LONG) return call(lerp(3.42, 3.78, seg(t, 7.55, 3.78 + LONG)), G, C);
  const q = t - LONG; G.uTime = C.uTime = q; C.uSeed = Math.round(q * 24) % 251; call(q, G, C);
}
/** The short call: the breath drawn, the breath, the fire. */
const callshort = (t, G, C) => call(key(t, [[0, 1.92], [0.42, 2.55], [1.12, 3.72], [1.6, 4.45]], (x) => x), G, C);

export default {
  glass: 'askel', ink: '#ffe3bd', G0, C0, lands: ['volcano', 'forge', 'autumn', 'temple'],
  pics: ['askel-head', 'askel-jaws', 'askel-inhale', 'askel-run', 'askel-howl', 'summoner-rest', 'summoner-reach', 'summoner-shield', 'ashmane', 'wolf', 'keep'],
  ready() { head = rig('askel-head', HEAD); mane = rig('ashmane', MANE); jaws = rig('askel-jaws', JAWS); },
  films: {
    prologue: { total: 16.5, draw: prologue, words: [[['The Hearth Below'], 0.7, 3.0, { title: true, y: 236 }], [['Under the Rookery floor,', 'something breathes.'], 4.3, 7.9], [['He has been running', 'ever since.'], 10.9, 13.0], [['ASKEL', 'the Cinderhound'], 14.3, 16.3, { name: true, y: 1120 }]] },
call: { total: 4.45, fadeIn: 0, fadeOut: 0, draw: call, words: [[['ASKEL', 'the Cinderhound'], 0.42, 1.45, { name: true, y: 230 }]] },
    calllong: { total: 4.45 + LONG, fadeIn: 0, fadeOut: 0, draw: calllong, words: [[['ASKEL', 'the Cinderhound'], 0.42, 1.65, { name: true, y: 230 }]] },
    callshort: { total: 1.6, fadeIn: 0, fadeOut: 0, draw: callshort, words: [] },
    part: { total: 14.5, draw: part, words: [[['The Kennel Fires'], 0.6, 3.2, { title: true, y: 236 }], [['\u201cThe fire\u2019s kennel', 'is mine.\u201d'], 6.6, 8.6], [['An iron collar, warm', 'as a hearth-stone.'], 11.0, 13.7]] },
    binding: { total: 16.5, draw: binding, words: [[['The heart. The collar.', 'The bell.'], 0.8, 3.7], [['She rings it, once.'], 4.7, 7.4], [['BOUND', 'The Cinderhound has come home.'], 13.0, 16.2, { name: true, y: 1080, px: 84 }]] },
  },
};
