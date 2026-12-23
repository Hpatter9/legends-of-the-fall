// VAELKHAR 1: "The Last Night". A sleeping field under a huge moon. What coils round the moon is him. He uncoils, and his wings put out the stars; he dives
// past us and breathes a river of black fire that eats the light itself, pane by pane and torch by torch, till one lamp is left in one man's hand. A held
// breath. The jaws close on it.

import { play, light, top, topGlow, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, img, tex, camAll, toScreen, poly, tree, banner, drawFrame } from '/kit/engine.js';
import { dragon, bust, VIOLET } from '/kit/dragon/dragon.js';
import { LOOK, NF, KIND, man, torch, blackFire, jaws, stars, blend } from '/kit/dragon/stage.js';

const WAKE = 0.95, LOOSE = 1.75, DIVE = 3.7, BREATH = 4.35, LAMP = 6.0, SNAP = 7.25, MOON = [372, 410, 178], GROUND = 1010;
const ROLL = (t) => GROUND - 0;
const hills = (x) => GROUND + 18 * Math.sin(x * 0.007 + 1) + 7 * Math.sin(x * 0.023);
/** The night's glass; panes of it go out from left to right by `gone` (0 to 1). */
function night(t, G, A, cam, o = {}) {
  const M = [MOON[0], MOON[1]]; Object.assign(G, { uTexA: tex.crystal, uTexB: tex.graveyard, uMix: 0.45, uCam: cam, uPat: 0, uCell: 84, uSkew: 0.2, uLead: 2.2, uSat: 0.95, uTint: [0.8, 0.82, 1.14], uPal0: [0.08, 0.12, 0.38], uPal1: [0.16, 0.24, 0.6], uPal2: [0.26, 0.2, 0.62], uPal3: [0.12, 0.34, 0.56], uPalMix: 0.82, uLight: M, uLightR: 470, uLightI: 0.7 * breath(t), uLightCol: [0.8, 0.86, 1], uAmb: 0.3, uDisc: [...MOON, 1.0], uDiscCol: [1.0, 1.0, 1.14] }, o);
  Object.assign(A, { uLightS: toScreen(cam, M), uHaze: 0.7, uShaft: 0.7, uWK: 6, uW: 0.22, uWCol: [0.7, 0.76, 1], uWind: [0.2, -0.2], uFarTint: [0.04, 0.05, 0.14] }); camAll(cam);
}
// (he lies round the moon with his head on his own tail; then the whole length of him comes away)
const COIL = Array.from({ length: 15 }, (_, i) => { const a = -2.62 + i * 0.47, r = 206 + 5.5 * i; return [MOON[0] + Math.cos(a) * r, MOON[1] + Math.sin(a) * r]; });
const RISE = [[150, 296], [200, 306], [256, 342], [312, 394], [366, 440], [424, 470], [488, 486], [552, 510], [600, 562], [608, 638], [568, 706], [498, 742], [420, 750], [350, 732], [292, 700]];
const STOOP = [[210, 640], [246, 590], [290, 536], [344, 478], [402, 424], [462, 374], [526, 330], [592, 290], [660, 250], [726, 206], [786, 156], [840, 100], [886, 40], [926, -24], [960, -90]];
function field(t, cam, lit) {
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-400, 1700); for (let x = -400; x <= 1120; x += 14) far.lineTo(x, 950 - 34 * Math.sin(x * 0.006 + 0.4) - 12 * Math.sin(x * 0.019)); far.lineTo(1120, 1700); far.fill(); { const w = 210, h = w * img.keep.height / img.keep.width; far.drawImage(img.keep, 486, 936 - h * 0.86, w, h); }
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-400, 1700); for (let x = -400; x <= 1120; x += 14) mid.lineTo(x, hills(x)); mid.lineTo(1120, 1700); mid.fill();
  for (const [x, w, h] of [[70, 130, 104], [250, 150, 122], [470, 136, 110], [640, 156, 126]]) { const y = hills(x) + 6; poly(mid, [[x - w / 2, y], [x - 8, y - h], [x + 8, y - h], [x + w / 2, y]]); mid.fill(); mid.fillRect(x - 2, y - h - 22, 4, 26); }
  // (the watch: two standing, the rest asleep by the fires)
  man(mid, 'knight', t * 2, 160, hills(160) + 6, 0.4, { spear: true }); man(mid, 'man', t * 2 + 1, 566, hills(566) + 6, 0.42, { flip: true, spear: true }); for (const x of [330, 384, 700, 20]) { mid.beginPath(); mid.ellipse(x, hills(x) - 6, 32, 12, 0, 0, 7); mid.ellipse(x - 30, hills(x) - 9, 10, 9, 0, 0, 7); mid.fill(); }
  TORCH.forEach(([x, y, s], i) => { mid.fillRect(x - 3, hills(x) - y, 6, y + 10); torch(cam, x, hills(x) - y, s, t, i, lit(x, i), 9); });
}
const TORCH = [[112, 96, 46], [212, 60, 38], [302, 110, 50], [420, 74, 40], [522, 104, 48], [606, 66, 40], [690, 98, 46]];
// ---- the coil, and the waking --------------------------------------------------------------------------------------------------------------
function sleep(t, G, A) {
  const wake = seg(t, WAKE, WAKE + 0.16), loose = io(seg(t, LOOSE, DIVE - 0.35)), stoop = inn(seg(t, DIVE - 0.45, DIVE + 0.35)), up = io(seg(t, LOOSE - 0.2, LOOSE + 1)), cam = [360, lerp(lerp(690, 640, io(seg(t, 0, 1.4))), 560, up), lerp(lerp(1.12, 1.0, io(seg(t, 0, 1.6))), 0.8, up) + 0.16 * stoop]; night(t, G, A, cam, { uAmb: 0.3 - 0.1 * loose, uDisc: [...MOON, 1.0 - 0.25 * stoop] }); stars(t, 90, 0.95);
  let sp = blend(COIL, RISE, loose); sp = blend(sp, STOOP, stoop); const wave = 12 * loose * (1 - stoop); sp = sp.map(([x, y], i) => [x + wave * Math.sin(t * 3 - i * 0.6) * (i / 14), y + wave * Math.cos(t * 2.6 - i * 0.7)]);
  const beat = Math.sin((t - LOOSE) * 5.2), op = io(seg(t, LOOSE + 0.1, LOOSE + 0.95)); field(t, cam, () => 1); dragon({ t, r: lerp(40, 70, loose) * (1 + 0.45 * stoop), spine: sp, sun: [MOON[0] - sp[5][0] - 1, MOON[1] - sp[5][1] - 1], rim: 0.6, rimCol: [0.62, 0.6, 1], lit: 0.4 + 0.6 * wake, eye: wake * (1 - 0.8 * hump(t, 1.25, 1.42)), jaw: 0.5 * hump(t, 2.3, 3.1) + 0.3 * stoop, fire: 0.8, nod: -0.1 * loose, wings: { open: op, lift: op < 0.05 ? 0.4 : lerp(0.35, 1, 0.5 + 0.5 * beat) * (1 - 0.4 * stoop), size: lerp(3.4, 5.6, op), turn: -0.35 * op - 0.3 * stoop, sweep: -0.25 }, legs: { grip: 0.5 } }); return 7;
}
// ---- the pass, and the breath ----------------------------------------------------------------------------------------------------------------
function pass(t, G, A) {
  const u = t - DIVE, run = sat((t - BREATH) / (LAMP - BREATH - 0.25)), gone = 0.02 + 1.1 * io(run), cam = [lerp(330, 392, io(sat(u / 2.3))), lerp(700, 660, io(sat(u / 2))), lerp(1.0, 1.1, io(sat(u / 2.3)))]; night(t, G, A, cam, { uLightI: 0.7 * (1 - 0.75 * run), uAmb: 0.3 - 0.2 * run, uDisc: [...MOON, 1.0 * (1 - seg(run, 0.72, 0.9))] }); stars(t, 90, 0.9 * (1 - run));
  // (the panes going out, one after another, as the fire goes by under them)
  behind.fillStyle = 'rgb(3,1,8)'; for (let c = 0; c < 9; c++) for (let r = 0; r < 12; r++) { const k = seg(gone * 1000, (c + 0.6 * rnd(c * 7 + r)) * 104 - 40, (c + 0.6 * rnd(c * 7 + r)) * 104 + 24); if (k > 0) { behind.globalAlpha = 0.95 * k; behind.fillRect(-100 + c * 104, -100 + r * 104, 105, 105); } } behind.globalAlpha = 1;
  const X = -60 + 900 * io(run); field(t, cam, (x) => (x < X - 20 ? 0 : 1)); TORCH.forEach(([x, y, s], i) => { const since = (X - 20 - x) / 480; if (since > 0) torch(cam, x, hills(x) - y, s, t, i, 0, since); });
  // (his head and neck, close, sweeping over the field from the left; the river out of his jaws)
  const come = out(sat(u / 0.62)), px = lerp(-560, 120, come) + 90 * io(run) + 8 * Math.sin(t * 4), py = lerp(60, 400, come) - 40 * hump(t, DIVE + 0.35, BREATH + 0.1) + 10 * Math.sin(t * 3), draw = hump(t, DIVE + 0.42, BREATH + 0.14), open = seg(t, BREATH - 0.1, BREATH + 0.08), ang = 0.32 - 0.3 * draw + 0.1 * Math.sin(t * 6) * open, F = [Math.cos(ang), Math.sin(ang)], U = [Math.sin(ang), -Math.cos(ang)];
  if (run > 0) { const m = [px + 262 * F[0] + 4, py + 262 * F[1] + 22]; blackFire(m, [m[0] + 640, m[1] + 560], out(sat((t - BREATH) / 0.42)), 34, 460, t, LOOK(120, 1, [0.62, 0.26, 1], [0.1, -1])); light(glow, ...m, 90, VIOLET, 0.6, 1); }
  mid.fillStyle = '#000'; for (const c of [mid, glow]) { c.save(); if (c === glow) c.globalCompositeOperation = 'destination-out'; c.fillStyle = '#000'; c.beginPath(); c.ellipse(px - 40, GROUND + 90, 400, 262, 0, 0, 7); c.fill(); c.restore(); }
  bust([px, py], F, U, 0.42, { t, jaw: 0.16 * draw + 0.95 * open, fire: 0.5 + 0.5 * open, heat: Math.max(draw, open), neck: -0.1 + 0.1 * draw }); return 9;
}
// ---- the last lamp ---------------------------------------------------------------------------------------------------------------------------
function lamp(t, G, A) {
  const u = t - LAMP, shut = seg(t, SNAP, SNAP + 0.16), cam = [360, 640, lerp(1, 1.12, io(sat(u / 1.4)))], hush = seg(t, LAMP + 0.5, LAMP + 0.8); night(t, G, A, cam, { uLight: [398, 690], uLightCol: [1, 0.62, 0.3], uLightR: 250, uLightI: 0.95 * (1 - shut), uAmb: 0.02, uDisc: [0, 0, 0, 0] }); A.uW = 0; A.uShaft = 0.2;
  mid.fillStyle = '#000'; mid.fillRect(-300, 836, 1400, 900); const shake = 1.6 * Math.sin(t * 41) * hush; if (shut < 1) { const who = (c) => man(c, 'man', 1, 344 + shake * 0.3, 846, 1.0, { rot: -0.05 * hush }); who(mid); const L = [404 + shake, 700]; mid.fillRect(L[0] - 2, L[1] - 30, 4, 30); poly(mid, [[L[0] - 17, L[1] + 34], [L[0] - 13, L[1] - 2], [L[0] + 13, L[1] - 2], [L[0] + 17, L[1] + 34]]); mid.stroke(); light(glow, L[0], L[1] + 16, 22, [1, 0.9, 0.6], 1, 0.9); light(glow, L[0], L[1] + 14, 74, [1, 0.6, 0.24], 0.4 * (0.9 + 0.1 * Math.sin(t * 19)), 1); light(glow, L[0], L[1] + 14, 190, [1, 0.46, 0.16], 0.09, 1); glow.save(); glow.globalCompositeOperation = 'destination-out'; who(glow); glow.fillRect(-300, 838, 1400, 700); glow.restore(); }
  // (over him, two eyes; then the teeth, that were there all the while)
  const e = out(seg(t, LAMP + 0.3, LAMP + 0.5)) * (1 - shut); for (const d of [-1, 1]) { const x = 360 + d * 168, y = 330; glow.save(); glow.translate(x, y); glow.rotate(d * -0.2); glow.scale(d, Math.max(0.02, e)); glow.fillStyle = 'rgba(255,206,70,1)'; glow.beginPath(); glow.moveTo(-74, 16); glow.quadraticCurveTo(-10, -50, 92, -30); glow.quadraticCurveTo(34, 34, -74, 16); if (e > 0.02) glow.fill(); glow.globalCompositeOperation = 'destination-out'; glow.beginPath(); glow.ellipse(8, -6, 6, 32, 0.1, 0, 7); glow.fill(); glow.restore(); light(glow, x, y, 130, [1, 0.7, 0.16], 0.11 * e, 1.2); }
  jaws(t, 0.2 * io(seg(t, LAMP + 0.35, LAMP + 1.05)) + 0.8 * inn(seg(t, SNAP - 0.05, SNAP + 0.14)), toScreen(cam, [404, 716]), 1 - shut); return 8;
}
function before(t, P) { const k = jolt(t, WAKE, 5, 5) + (t > DIVE - 0.2 && t < DIVE + 0.6 ? 8 : 0) + (t > BREATH && t < LAMP - 0.25 ? 6 : 0) + jolt(t, SNAP + 0.14, 40, 4.5); P.uKick = [0.6 * k * Math.sin(t * 73), k * Math.cos(t * 57)]; P.uFade = Math.max(1 - out(seg(t, 0, 0.16)), 0); }
play({ length: 8.8, fps: 24, rigs: {}, before, names: [{ name: 'Vaelkhar', under: 'the Dragon King', t0: 7.75, t1: 8.7, t2: 9, y: 960, px: 84, col: '#d9b8ff', sub: '#a98ad8' }], scenes: [[0, DIVE, sleep], [DIVE, LAMP, pass], [LAMP, 99, lamp]] });
