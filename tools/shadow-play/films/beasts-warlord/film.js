// BEASTS-WARLORD: "The Thundering Herd". It opens at a run and hardly stops: the packs over the harvest fields, the grass lying flat behind them in a
// line that points at the keep. They pour over a hill with a ruin on it. The hill opens an eye: it was his back, the ruin his crown.

import { play, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, img, tex, camAll, camSet, toScreen, poly, ember, mist, lock, shards, groundY, drawPuppet, drawFrame, at } from '/kit/engine.js';

const GOLD = [1, 0.66, 0.2];
const RIGS = {
  boar: { foot: [470, 1505], patch: 'M 262 352 L 640 340 L 640 520 L 250 520 Z M 700 560 L 850 560 L 850 900 L 700 900 Z M 200 430 L 820 420 L 800 900 L 700 1050 L 240 1010 L 190 700 Z', parts: {
    head: { poly: [[225, 0], [770, 0], [780, 150], [700, 250], [640, 330], [470, 385], [330, 385], [225, 330]], pivot: [580, 300], r: 96 },
    armL: { poly: [[110, 480], [235, 470], [205, 700], [175, 1015], [5, 1015], [5, 800], [60, 670]], pivot: [185, 520], r: 56 },
    armR: { poly: [[720, 590], [900, 560], [960, 640], [950, 800], [905, 1055], [700, 1050], [715, 860], [745, 740]], pivot: [835, 620], r: 70 },
    cloak: { poly: [[790, 1120], [930, 780], [1000, 560], [1024, 700], [1010, 1240], [850, 1340]], pivot: [900, 700], r: 0, keep: true, wave: { amp: 18, len: 520, speed: 2.0, axis: 'y', step: 6, lap: 9 } },
  } },
};
/** Grass: blades from a line, blown flat towards the left by `flat(x)` (0 standing, 1 down). */
function grass(c, y, h, n, seed, t, flat, scroll = 0, w = 7) {
  for (let i = 0; i < n; i++) { const span = 900, x = (((i + rnd(i + seed)) * span / n - scroll) % span + span) % span - 90, f = flat(x), b = y(x), hh = h * (0.6 + 0.7 * rnd(i * 3 + seed)), a = -0.25 - 1.15 * f + 0.16 * Math.sin(t * 6 + x * 0.02 + i) * (1 - 0.5 * f); const tx = x + Math.sin(a) * hh, ty = b - Math.cos(a) * hh; c.beginPath(); c.moveTo(x - w / 2, b + 8); c.quadraticCurveTo(x + Math.sin(a * 0.4) * hh * 0.5 - w / 2, b - hh * 0.55, tx, ty); c.quadraticCurveTo(x + Math.sin(a * 0.4) * hh * 0.5 + w / 2, b - hh * 0.5, x + w / 2, b + 8); c.fill(); }
}
function field(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.autumn, uTexB: tex.plains, uMix: 0.3, uCam: cam, uPat: 3, uCell: 58, uLead: 2, uSat: 1.35, uTint: [1.22, 0.86, 0.5], uPal0: [1, 0.62, 0.16], uPal1: [0.85, 0.34, 0.1], uPal2: [1, 0.82, 0.4], uPal3: [0.55, 0.2, 0.16], uPalMix: 0.42, uLight: L, uLightR: 360, uLightI: 1.25 * breath(t), uLightCol: [1, 0.72, 0.3], uAmb: 0.24, uDisc: [L[0], L[1], 118, 1.35], uDiscCol: [1.3, 0.86, 0.36] }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.62, uShaft: 0.95, uWK: 4, uW: 0.62, uWCol: [0.85, 0.36, 0.08], uWind: [3.4, 0.8], uFarTint: [0.2, 0.085, 0.03] }); camAll(cam);
}
const WOLVES = [[0, 'black', 0.98], [150, 'red', 0.86], [265, 'black', 0.9], [410, 'white', 1.05], [560, 'red', 0.92], [700, 'black', 1.0], [840, 'red', 0.88], [990, 'black', 0.95], [1130, 'white', 0.9], [1290, 'red', 1.0]];
/** The pack at the run, right to left; each bounds in its own time. */
function pack(c, x0, y, t, s = 1, pace = 1, from = 0, n = WOLVES.length) {
  for (let i = from; i < n; i++) { const [dx, k, sc] = WOLVES[i], x = x0 + dx * s, b = Math.sin(t * 11 * pace + i * 1.9); if (x < -170 || x > 890) continue; c.save(); c.translate(x, y(x) + 10 - 30 * s * Math.max(0, b)); c.rotate(0.12 * Math.cos(t * 11 * pace + i * 1.9)); drawFrame(c, img[k], 11, t * 19 * pace + i * 3, 0, 0, 0.72 * sc * s, true, 0.97); c.restore(); }
}
/** The run: over the fields, the camera with them. */
function run(t, G, A) {
  const L = [lerp(500, 440, seg(t, 0, 6)), 430], bob = 7 * Math.sin(t * 11), cam = [360, 640 + bob * 0.5, lerp(1.24, 1.0, io(seg(t, 2.6, 4.6)))]; field(t, G, A, cam, L); const sc = 620 * t;
  // (the land going by behind: ridges, poplars, a mill; the keep drawing nearer)
  far.fillStyle = '#000'; const ridge = (x) => 800 - 46 * Math.sin((x + sc * 0.12) * 0.006) - 20 * Math.sin((x + sc * 0.12) * 0.017); far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 10) far.lineTo(x, ridge(x)); far.lineTo(920, 1400); far.fill(); for (let i = 0; i < 9; i++) { const x = (((i * 137 - sc * 0.12) % 1100) + 1100) % 1100 - 180, y = ridge(x); far.beginPath(); far.ellipse(x, y - 34, 9 + 4 * rnd(i), 44 + 16 * rnd(i + 2), 0, 0, 7); far.fill(); }
  { const k = seg(t, 3.0, 6.6), s = lerp(0.1, 0.2, k), x = lerp(-60, 130, io(seg(t, 3.2, 5.4))), y = ridge(x); far.drawImage(img.keep, x - 414 * s, y - 640 * s, 828 * s, 880 * s); }
  const G1 = (x) => 985 - 26 * Math.sin((x + sc) * 0.0052) - 9 * Math.sin((x + sc) * 0.013), G2 = (x) => 1078 - 20 * Math.sin((x + sc * 1.25) * 0.0047 + 1); const x0 = lerp(330, 40, io(seg(t, 0, 1.4))) + 60 * Math.sin(t * 0.9);
  const flat = (x) => sat((x - x0 + 60) / 170); mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-200, 1500); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, G1(x)); mid.lineTo(920, 1500); mid.fill(); grass(mid, G1, 96, 120, 1, t, flat, sc % 900, 7); pack(mid, x0, G1, t);
  mid.beginPath(); mid.moveTo(-200, 1500); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, G2(x)); mid.lineTo(920, 1500); mid.fill(); grass(mid, G2, 74, 90, 7, t, (x) => flat(x + 60), (sc * 1.25) % 900, 8);
  nearRaw.fillStyle = '#000'; for (let i = 0; i < 10; i++) { const x = (((i * 173 - sc * 2.6) % 1300) + 1300) % 1300 - 260; lock(nearRaw, x, 1340, -2.3 + 0.4 * rnd(i), 420 + 160 * rnd(i + 3), 24, -0.5, t * 2, i, 1); }
  return 12;
}
/** The boar's head in profile, looking right in its own units; `up` lifts it, `open` its jaw. Grass and ruin while it sleeps, mane and crown when it wakes. */
function boarHead(c, g, up, open, t, awake) {
  c.save(); c.rotate(lerp(0.36, -0.2, up)); const tilt = 0.03 * Math.sin(t * 1.8) * awake; c.rotate(tilt);
  // (the skull, a hump of brow, the dished snout and its flat disc of a nose; the upper tusk curling out over the lip; the ear)
  c.fill(new Path2D('M -240 -130 C -120 -290 60 -330 220 -262 C 300 -226 318 -150 392 -120 C 430 -106 462 -110 484 -128 C 506 -142 530 -128 536 -96 C 548 -50 552 0 540 52 C 534 78 508 84 490 66 C 470 84 420 98 380 100 L 200 130 L 110 260 L -200 430 L -420 300 Z'));
  c.fill(new Path2D('M 356 88 C 372 120 420 132 452 96 C 484 58 482 -10 446 -66 C 530 -30 548 66 500 128 C 458 178 372 166 336 100 Z')); c.fill(new Path2D('M 10 -262 C -60 -340 -84 -420 -50 -490 C 30 -450 100 -380 124 -286 Z')); for (let i = 0; i < 4; i++) lock(c, -48 + i * 12, -480 + i * 22, -1.9 - 0.1 * i, 60, 9, -0.4, t * 2, i, 1);
  // (the ruin on the hilltop; the crown on his brow)
  for (const [x, y, w, h, b] of [[96, -262, 46, 118, 0], [150, -262, 38, 74, 1], [196, -250, 44, 150, 0], [246, -232, 34, 88, 1]]) { c.save(); c.translate(x, y); c.rotate(0.1); c.fillRect(-w / 2, -h, w, h + 40); if (b) { poly(c, [[-w / 2, -h], [-w * 0.1, -h - 26], [w * 0.1, -h + 8], [w / 2, -h - 10], [w / 2, -h + 20], [-w / 2, -h + 20]]); c.fill(); } else { for (const q of [-0.38, 0, 0.38]) c.fillRect(q * w - 6, -h - 16, 12, 20); } c.restore(); }
  c.save(); c.translate(190, 112); c.rotate(0.44 * open); c.translate(-190, -112); c.fill(new Path2D('M 120 70 L 300 108 L 420 104 C 470 112 476 150 440 180 C 380 236 260 280 150 250 L 20 330 L 10 160 Z')); c.fill(new Path2D('M 318 124 C 330 176 420 186 470 128 C 520 66 524 -40 476 -130 C 590 -60 606 80 536 172 C 470 250 336 232 290 134 Z')); for (let i = 0; i < 3; i++) { poly(c, [[230 + i * 48, 108], [246 + i * 48, 74], [262 + i * 48, 108]]); c.fill(); } for (let i = 0; i < 6; i++) lock(c, 80 + i * 56, 236 - i * 6, 1.7, 70 + 34 * (i % 2), 14, 0.5, t * 1.4, i, 1.2); c.restore();
  // (bristles down the neck: grass until he wakes)
  for (let i = 0; i < 30; i++) { const q = i / 29, x = lerp(20, -430, q), y = lerp(-290, 250, q * q * 0.9 + 0.1 * q) + 24, a = lerp(-2.35, -2.9, q) + (1 - awake) * 0.6 - 0.12 * open + 0.07 * Math.sin(t * 5 + i); lock(c, x, y, a, (54 + 60 * rnd(i)) * lerp(0.8, 1.7, awake), 13, -0.5, t * 1.5, i, 1); }
  const eye = at(c.getTransform(), [252, -128]), nose = at(c.getTransform(), [552, 10]), m = c.getTransform(); c.restore(); return { eye, nose, m };
}
/** The hill: they pour over it; it wakes. */
function hill(t, G, A) {
  const u = t - 6.4, wake = io(seg(t, 8.75, 9.6)), open = back(seg(t, 9.5, 9.75)) * (1 - 0.5 * seg(t, 10.3, 10.7)), trem = (0.4 * seg(t, 7.0, 8.7) + jolt(t, 7.05, 0.7, 4) + jolt(t, 7.75, 1, 4)) * (1 - wake); const L = [170, 300], cam = [lerp(360, 372, seg(t, 6.4, 10)), lerp(664, 640, wake) - 8 * open, lerp(1.0, 1.05, io(seg(t, 8, 8.7))) - 0.07 * wake]; field(t, G, A, cam, L, { uRipple: [170, 700, 1000 * seg(t, 9.5, 10.3), 1.2 * open] }); A.uWind = [lerp(2.6, -4.5 * 0 + 5.5, open), 0.7]; A.uW = 0.34 + 0.3 * open;
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 10) far.lineTo(x, 850 - 30 * Math.sin(x * 0.007)); far.lineTo(920, 1400); far.fill(); far.drawImage(img.keep, 40, 640, 150, 160);
  mid.fillStyle = '#000'; const G2 = (x) => 1092 - 10 * Math.sin(x * 0.008); const ox = 8 * trem * Math.sin(t * 47), oy = 5 * trem * Math.cos(t * 39); const top = (x) => { const q = (x - 660) / 560; return 1100 - 560 * Math.exp(-q * q * 2.1) - 60 * wake * Math.exp(-q * q * 4); };
  mid.save(); mid.translate(ox, oy); mid.beginPath(); mid.moveTo(150, 1500); for (let x = 150; x <= 1100; x += 10) mid.lineTo(x, top(x) + 30); mid.lineTo(1100, 1500); mid.fill();
  // (his head lies along the slope, looking left)
  mid.save(); mid.translate(lerp(548, 520, wake), lerp(800, 610, wake)); mid.scale(-0.72, 0.72); const p = boarHead(mid, glow, wake, open, t, sat(wake * 1.4)); mid.restore(); grass(mid, (x) => (x > 400 ? top(x) + 34 : 1500), 60, 70, 3, t, () => 0.35 - 0.5 * wake, 0, 7); mid.restore();
  // (the pack goes up over him; then off him in every direction)
  if (t < 9.6) { const x0 = 700 - 470 * u; const slope = (x) => Math.min(G2(x), top(x) + 46 - 90 * hump(x, 250, 560) * 0); pack(mid, x0 + 260, (x) => slope(x) - 330 * out(seg(t, 8.8, 9.4)) * seg(x, 330, 460) + 500 * inn(seg(t, 9.1, 9.6)) * seg(x, 330, 460), t, 0.72, 1, 0); }
  const k = back(seg(t, 8.35, 8.6)), blink = 1 - hump(t, 8.95, 9.1); if (k > 0) { ember(glow, p.eye[0], p.eye[1], 17 * k * (1 + 0.5 * open), GOLD, 1, 1.5 / Math.max(0.12, blink)); ember(glow, p.eye[0], p.eye[1], 44 * k * wake, [1, 0.4, 0.05], 0.3, 1.3); }
  if (t > 7) mist(glow, p.nose[0], p.nose[1], 1.5 + 1.4 * open, t, open > 0.3 ? 0.7 : 1.7, -1, [0.8, 0.52, 0.26]);
  // (earth and stones off his back)
  for (let i = 0; i < 44; i++) { const t0 = 8.8 + 0.7 * rnd(i), q = t - t0; if (q < 0 || q > 1.1) continue; const x = 380 + 420 * rnd(i + 2), y = 620 + 200 * rnd(i + 5) + 700 * q * q - 160 * q; mid.beginPath(); mid.arc(x - 90 * q * rnd(i + 7), y, 4 + 13 * rnd(i + 9), 0, 7); mid.fill(); }
  mid.beginPath(); mid.moveTo(-200, 1500); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, G2(x)); mid.lineTo(920, 1500); mid.fill(); grass(mid, G2, 70, 80, 5, t, () => 0.55 + 0.4 * open, 0, 8);
  nearRaw.fillStyle = '#000'; for (let i = 0; i < 8; i++) lock(nearRaw, i * 110 - 40, 1345, -1.9 + 0.3 * rnd(i) - 0.5 * open, 250 + 90 * rnd(i + 3), 20, -0.4, t * 2, i, 1); return 10;
}
/** On his feet, coming on; then before us, the packs past him to either side. */
function king(t, G, A) {
  const steps = [11.1, 11.6, 12.1], st = steps.reduce((a, b) => a + io(seg(t, b - 0.42, b)) / 3, 0), lift = steps.reduce((a, b) => a + hump(t, b - 0.42, b), 0), after = t - 12.1; const L = [250, 330], cam = [360, 640, lerp(1.08, 1, io(seg(t, 10.7, 12.1))) + 0.07 * io(seg(t, 12.4, 15.4))]; field(t, G, A, cam, L, { uRipple: [340, 1050, 1100 * seg(t, 12.1, 13), 1.1 * jolt(t, 12.1, 1, 3)], uDisc: [L[0], L[1], 150, 1.3 + 0.5 * jolt(t, 12.1, 1, 4)] }); A.uWind = [4.2, 0.8]; A.uW = 0.36;
  const sc = 620 * t; far.fillStyle = '#000'; far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 10) far.lineTo(x, 870 - 30 * Math.sin(x * 0.007)); far.lineTo(920, 1400); far.fill(); far.drawImage(img.keep, 34, 668, 150, 160); pack(far, 760 - ((sc * 0.55) % 1500), (x) => 900 - 24 * Math.sin(x * 0.007), t, 0.42, 1);
  mid.fillStyle = '#000'; const G2 = (x) => 1076 - 8 * Math.sin(x * 0.008), snort = jolt(t, 12.75, 1, 3), paw = hump(t, 13.3, 13.7) + hump(t, 13.8, 14.2);
  const m = drawPuppet(mid, RIGS.boar, { x: lerp(860, 420, st), y: 1092 - 34 * lift, scale: lerp(0.42, 0.56, st), rot: -0.09 * lift + 0.05 * jolt(t, 12.1, 1, 4) - 0.04 * snort, sy: 1 - 0.05 * steps.reduce((a, b) => a + jolt(t, b, 1, 9), 0), parts: { head: { rot: -0.16 * lift + 0.22 * snort * Math.sin(after * 9) + 0.05 * Math.sin(t * 1.9) - 0.1 * paw, dy: 24 * jolt(t, 12.1, 1, 6) }, armL: { rot: 0.5 * Math.sin(t * 6.3) * (1 - st) + 0.1 * Math.sin(t * 2) + 0.5 * paw }, armR: { rot: -0.5 * Math.sin(t * 6.3) * (1 - st) - 0.12 * Math.sin(t * 2) - 0.25 * paw }, cloak: { wave: 2.2 } } }, t);
  const [ex, ey] = at(m.head, [470, 152]); ember(glow, ex, ey, 10 * (1 + snort), GOLD, 0.95, 1.6); const [nx, ny] = at(m.head, [345, 215]); mist(glow, nx, ny, 1.1 + 1.2 * snort, t, 1.1, -1, [0.8, 0.52, 0.26]);
  mid.beginPath(); mid.moveTo(-200, 1500); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, G2(x)); mid.lineTo(920, 1500); mid.fill(); grass(mid, G2, 80, 100, 5, t, (x) => 0.45 + 0.5 * jolt(t, 12.1, 1, 2.5), 0, 8); for (const b of steps) for (let i = 0; i < 14; i++) { const q = t - b; if (q < 0 || q > 0.9) continue; const a = -PI / 2 + (rnd(i + b) - 0.5) * 2.2, v = 420 * (0.4 + rnd(i + 3)); mid.beginPath(); mid.arc(lerp(860, 420, (steps.indexOf(b) + 1) / 3) + Math.cos(a) * v * q, 1070 + Math.sin(a) * v * q + 620 * q * q, 4 + 9 * rnd(i), 0, 7); mid.fill(); }
  nearRaw.fillStyle = '#000'; pack(nearRaw, 1000 - ((sc * 1.7) % 2900), () => 1330, t, 1.7, 1, 0, 5); return 9;
}
function before(t, P) {
  const k = 3.2 * (t < 6.4 ? 1 : 0) + jolt(t, 7.05, 8, 5) + jolt(t, 7.75, 10, 5) + jolt(t, 8.9, 12, 3) + (t > 9.5 && t < 10.7 ? 6 : 0) + jolt(t, 11.1, 12, 7) + jolt(t, 11.6, 14, 7) + jolt(t, 12.1, 22, 5); P.uKick = [k * Math.sin(t * 73) * 0.8, k * Math.cos(t * 61)];
  P.uGustCol = [0.72, 0.36, 0.09]; P.uGust = t < 7 ? (t > 5.9 ? seg(t, 5.92, 6.92) : 0) : t > 10.2 && t < 11.2 ? seg(t, 10.22, 11.2) : 0; if (t >= 6.9 && t < 7) P.uGust = 0;
}
play({ length: 15, rigs: RIGS, before, words: { col: '#fff0cf' }, captions: [[['The grass lies flat.'], 0.8, 2.9, 3.3], [['It points at the keep.'], 3.7, 5.8, 6.2]],
  names: [{ name: 'Boar King', under: 'King of the Thundering Herd', t0: 12.2, t1: 14.6, t2: 15.2, y: 1176, px: 74, col: '#ffd27a' }], scenes: [[0, 6.4, run], [6.4, 10.7, hill], [10.7, 99, king]] });
