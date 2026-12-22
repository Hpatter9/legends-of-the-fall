// OGRES-WARLORD: the figures, the glass and the scenes; `film.js` plays them, and the army's fall (`films/ogres-fall`) borrows them.

import { light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, img, tex, camAll, toScreen, poly, ember, mist, lock, limb, fire, ground, groundY, drawPuppet, drawFrame, at } from '/kit/engine.js';


export const FIRE = [1, 0.52, 0.14];
export const RIGS = {
  ogre: { foot: [490, 1510], patch: 'M 330 560 L 700 420 L 790 620 L 760 1000 L 460 1080 L 430 1300 L 372 1520 L 160 1530 L 170 1420 L 250 1300 L 260 1000 L 300 800 Z M 200 330 L 420 260 L 420 620 L 290 620 Z', parts: {
    club: { poly: [[60, 350], [250, 320], [330, 480], [290, 640], [330, 760], [250, 900], [330, 1050], [470, 1280], [470, 1460], [300, 1480], [170, 1250], [150, 980], [50, 880], [30, 640], [0, 620], [0, 540], [60, 500]], pivot: [205, 420], r: 92 },
    head: { poly: [[340, 0], [790, 0], [790, 190], [710, 270], [650, 330], [500, 290], [440, 190], [350, 170]], pivot: [570, 290], r: 84 },
    armR: { poly: [[810, 360], [930, 370], [950, 600], [1010, 720], [1010, 990], [870, 1000], [850, 800], [800, 700], [790, 480]], pivot: [850, 430], r: 50 },
  } },
};
export const FEET = [0.9, 1.8, 2.6, 3.3, 3.9]; const foot = (t, f) => FEET.reduce((a, b, i) => a + (0.35 + 0.18 * i) * jolt(t, b, 1, f), 0);
export function wall(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.snow, uTexB: tex.ruins, uMix: 0.45, uCam: cam, uPat: 2, uCell: 92, uK: [0.86, 1.15], uWarp: 34, uLead: 3.4, uSat: 1.0, uTint: [0.92, 0.94, 1.06], uPal0: [0.24, 0.32, 0.46], uPal1: [0.4, 0.46, 0.55], uPal2: [0.6, 0.6, 0.62], uPal3: [0.5, 0.34, 0.26], uPalMix: 0.6, uLight: L, uLightR: 250, uLightI: 1.35 * (1 + 0.06 * Math.sin(t * 15) + 0.05 * Math.sin(t * 27)), uLightCol: [1, 0.55, 0.22], uAmb: 0.3 }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.6, uShaft: 0.55, uWK: 1, uW: 0.7, uWCol: [0.8, 0.88, 1], uWind: [0.6, 1], uFarTint: [0.055, 0.075, 0.12] }); camAll(cam);
}
/** A cauldron: its rim's middle at (x, y). */
export function pot(c, x, y, s, r) { c.save(); c.translate(x, y); c.rotate(r); c.scale(s, s); c.fill(new Path2D('M -78 0 C -108 60 -76 132 0 134 C 76 132 108 60 78 0 Z')); c.fillRect(-92, -12, 184, 18); for (const q of [-46, 0, 46]) { poly(c, [[q - 9, 118], [q + 9, 118], [q + 4, 156], [q - 4, 156]]); c.fill(); } c.lineWidth = 7; c.beginPath(); c.arc(0, 2, 84, PI, 0); c.stroke(); c.restore(); }
/** A giant's arm come down from (0, 0) at the knuckles: his own, from the painting. */
export function hand(c, k) { limb(c, 90, -1500, PI / 2 + 0.05, 860, 300, 236, 0.05); c.save(); c.scale(1.75, 1.75); c.rotate(0.1 - 0.12 * k); c.translate(-934, -990); c.beginPath(); for (const [x, y] of [[838, 610], [880, 560], [960, 580], [1015, 700], [1015, 1010], [860, 1010], [850, 850], [838, 720]]) c.lineTo(x, y); c.clip(); c.drawImage(img.ogre, 0, 0); c.restore(); for (let i = 0; i < 12; i++) lock(c, -130 + i * 26, -640 - 20 * (i % 2), PI / 2 + 0.5 * (rnd(i) - 0.5), 120, 30, 0.4, 0, i, 1); }
/** Supper. */
export function supper(t, G, A) {
  const hop = foot(t, 6), grab = back(seg(t, 4.45, 4.7)), come = io(seg(t, 3.95, 4.5)), up = inn(seg(t, 4.72, 5.3)); const cam = [360, 640 - 60 * up, lerp(1.16, 1.0, io(seg(t, 2.2, 4)))], L = [360, 960]; wall(t, G, A, cam, L, { uRipple: FEET.reduce((a, b) => (t > b ? [-60, 1100, 900 * (t - b), 0.9 * Math.exp(-2.2 * (t - b))] : a), [0, 0, 0, 0]), uLightI: 1.4 * (1 - 0.45 * up) * (1 + 0.06 * Math.sin(t * 15)) });
  // (his legs, in the snow behind: one, then the other)
  far.fillStyle = '#000'; for (const [t0, x0, i] of [[3.3, 130, 0], [3.9, 610, 1]]) { const k = inn(seg(t, t0 - 0.5, t0)); if (k <= 0) continue; far.save(); far.translate(x0 + (1 - k) * -150, 1010 - 500 * (1 - k)); far.scale(i ? -1 : 1, 1); far.fill(new Path2D('M -70 -1100 L 130 -1100 L 104 -480 C 116 -420 120 -330 96 -250 L 92 -110 C 150 -90 190 -40 190 6 L -104 6 C -110 -60 -96 -120 -84 -160 L -108 -260 C -120 -360 -90 -440 -92 -520 Z')); for (let j = 0; j < 12; j++) lock(far, -110 + j * 19, -300 + 14 * (j % 3), PI / 2 + 0.4 * (rnd(j) - 0.5), 96, 24, 0.3, t, j, 1); far.restore(); }
  // (the fire, the tripod, the pot on its chain)
  const px = 360 + 70 * hop * Math.sin(t * 9) * (1 - grab), py = 850 - 34 * hop; mid.fillStyle = '#000'; const drop = seg(t, 4.75, 5.1); for (const [a, b] of [[250, 1092], [470, 1092], [350, 1096]]) { mid.save(); mid.translate(360, 640 + 420 * inn(drop)); mid.rotate((a - 360) * 0.003 * drop * 3); poly(mid, [[-6, -8], [6, -8], [a - 360 + 7, b - 640], [a - 360 - 7, b - 640]]); mid.fill(); mid.restore(); }
  if (grab < 0.5) { mid.lineWidth = 4; mid.beginPath(); mid.moveTo(360, 645); mid.lineTo(px, py - 84); mid.stroke(); } const lift = 1150 * up, sway = 30 * hump(t, 4.7, 5.2); pot(mid, px + sway, py - lift, 1, 0.16 * hop * Math.sin(t * 9) + 0.12 * up);
  for (let i = 0; i < 14; i++) { const b = FEET[i % 5], q = t - b - 0.02 * i; if (q > 0 && q < 0.8) light(glow, px - 50 + 100 * rnd(i) + 120 * (rnd(i + 3) - 0.5) * q, py - 10 - (240 + 160 * rnd(i + 5)) * (0.5 + 0.13 * (i % 5)) * q + 620 * q * q, 7, [1, 0.8, 0.45], 0.9 * (1 - q), 1); }
  for (let i = 0; i < 4; i++) { const q = (t * 0.5 + i / 4) % 1; light(glow, px + 20 * Math.sin(t + i * 2), py - lift - 30 - 170 * q, 34 + 40 * q, [0.7, 0.5, 0.36], 0.16 * Math.sin(q * PI), 1); }
  const [fx, fy] = toScreen(cam, [360, 1086]); fire(glow, fx, fy, 150 * (1 - 0.4 * hop) * (1 - 0.5 * up), t, 1, FIRE); for (let i = 0; i < 5; i++) { mid.save(); mid.translate(330 + i * 15, 1088); mid.rotate(-0.5 + 0.25 * i); mid.fillRect(-46, -7, 92, 14); mid.restore(); }
  // (the watch: at ease, then not)
  const G2 = (x) => groundY(x, 1086, 10, 3); for (const [x0, s, f, k, t0] of [[150, 'knight', false, 8, 2.75], [560, 'ranger', true, 5, 3.0], [648, 'knight', true, 8, 2.9]]) { const run = Math.max(0, t - t0 - 0.35), away = run > 0, x = x0 + (away ? 330 * run * (x0 < 300 ? 1.25 : 1) : 0) + 4 * Math.sin(t * 2 + x0), y = G2(x) + 6 - 46 * hop * (0.6 + 0.4 * rnd(x0)) - 40 * hump(t, t0, t0 + 0.3); if (x < 860) drawFrame(mid, img[s], k, away ? t * 16 : t * 2.2, x, y, 0.62, away ? false : f, 0.97); }
  if (come > 0) { mid.save(); mid.translate(px + sway + 6, lerp(-300, py - 66, come) - lift); mid.rotate(0.05 * Math.sin(t * 3)); mid.fillStyle = '#000'; hand(mid, grab); mid.restore(); }
  mid.fillStyle = '#000'; ground(mid, 1086, 10, 3); // (snow shaken from the wall)
  for (let i = 0; i < 50; i++) { const b = FEET[1 + (i % 4)], q = t - b - 0.15 * rnd(i + 2); if (q > 0 && q < 1.2) ember(glow, 720 * rnd(i), 60 + 260 * rnd(i + 4) + 420 * q * q + 100 * q, 5 + 8 * rnd(i + 6), [0.75, 0.85, 1], 0.55 * (1 - q / 1.2), 1); }
  return 9;
}
/** His head in profile, looking right; `open` drops the jaw, `tip` throws the head back. */
export function head(c, g, x, y, s, open, tip, t) {
  c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#000'; c.beginPath(); c.moveTo(-1100, 1500); c.bezierCurveTo(-900, 560, -620, 330, -330, 270); c.lineTo(120, 330); c.bezierCurveTo(300, 420, 420, 640, 440, 1500); c.fill(); for (let i = 0; i < 24; i++) { const q = i / 33; lock(c, lerp(-760, 380, q), 470 - 250 * Math.sin(q * PI * 0.86) + 60 * q, -PI / 2 + lerp(-0.9, 0.9, q) + 0.2 * (rnd(i) - 0.5), 130 + 80 * rnd(i + 3), 42, 0.5, t * 1.3, i, 1); }
  c.rotate(-0.5 * tip + 0.03 * Math.sin(t * 1.7)); c.fill(new Path2D('M -250 360 C -330 260 -310 100 -250 -60 C -196 -226 -40 -292 104 -264 C 166 -252 206 -216 228 -180 C 268 -166 276 -130 250 -108 C 238 -94 242 -82 264 -64 C 304 -32 328 2 316 28 C 306 50 272 54 246 54 C 264 68 264 88 244 102 L 120 112 L 96 360 Z'));
  c.fill(new Path2D('M 70 -160 C -80 -140 -250 -214 -282 -380 C -298 -476 -250 -566 -184 -622 C -206 -512 -186 -424 -112 -364 C -50 -314 40 -296 100 -276 Z')); c.fill(new Path2D('M 120 -236 C 212 -256 284 -326 292 -430 C 296 -492 270 -542 236 -576 C 356 -534 408 -420 376 -318 C 344 -218 242 -166 150 -176 Z')); for (let i = 0; i < 7; i++) lock(c, -10 + i * 24, -272, -1.7 + 0.06 * i, 60 + 20 * (i % 2), 18, 0.5, t, i, 1);
  c.save(); c.translate(10, 70); c.rotate(0.42 * open); c.translate(-10, -70); c.fill(new Path2D('M -60 40 L 110 106 L 236 110 C 296 98 330 122 324 156 C 328 200 294 240 238 254 C 150 296 40 270 -50 230 Z')); c.fill(new Path2D('M 226 122 C 220 66 240 10 276 -22 C 294 30 292 92 276 130 Z')); c.fill(new Path2D('M 170 116 C 168 92 176 70 188 58 C 200 78 202 100 196 118 Z')); for (let i = 0; i < 9; i++) lock(c, 20 + i * 32, 256 - 5 * Math.abs(i - 4), PI / 2 + 0.34 - 0.05 * i, 84 + 30 * (i % 2), 30, 0.12, t * 1.2, i, 1); c.restore();
  const eye = at(c.getTransform(), [196, -98]), lip = at(c.getTransform(), [270, 96]), nose = at(c.getTransform(), [318, 34]); c.restore(); return { eye, lip, nose };
}
/** He drinks it; he throws it away; he says his piece. */
export function drinks(t, G, A) {
  const tip = io(seg(t, 5.3, 5.75)) * (1 - io(seg(t, 6.6, 6.95))), toss = seg(t, 6.75, 7.3), talk = t > 7.2 && t < 9 ? 0.32 * Math.abs(Math.sin(t * 7.3)) * (0.5 + 0.5 * Math.sin(t * 3.1)) : 0, burp = hump(t, 6.95, 7.35); const L = [560, 520], cam = [lerp(352, 366, seg(t, 5.3, 9)), 620, lerp(1.0, 1.1, seg(t, 5.3, 9))]; wall(t, G, A, cam, L, { uLightR: 330, uLightI: 1.15 * breath(t), uLight2: [600, 1180], uLight2R: 300, uLight2I: 0.8, uLight2Col: [1, 0.45, 0.12] }); A.uW = 0.42;
  const gulp = tip * Math.max(0, Math.sin(t * 9)) * 7; const p = head(mid, glow, 214, 620 + gulp, 0.8, 0.25 * tip + talk + 0.7 * burp, tip, t); const inv = mid.getTransform().inverse(), lp = inv.transformPoint(new DOMPoint(p.lip[0], p.lip[1]));
  if (toss < 1) { const q = toss; const X = lp.x + 26 + 66 * seg(t, 6.6, 6.8) + 600 * q, Y = lp.y - 46 - 420 * q + 700 * q * q; pot(mid, X, Y, 0.95, -1.25 * tip - 7 * q - 0.2); if (t < 6.95) { const k = 1 - seg(t, 6.75, 6.95); mid.save(); mid.translate(X + 112, Y + 104); mid.rotate(0.35 - 0.2 * k); mid.beginPath(); mid.ellipse(0, 0, 58, 74, 0.4, 0, 7); mid.fill(); for (let i = 0; i < 4; i++) limb(mid, -46, -56 + i * 34, PI + 0.3, 92, 40, 26, 0.5); limb(mid, 0, 30, 0.95, 760, 130, 220, 0.12); mid.restore(); } }
  for (let i = 0; i < 12; i++) { const q = (t * 1.5 + rnd(i)) % 1; if (tip > 0.6) ember(glow, p.lip[0] + 6 * Math.sin(i) - 40 * q, p.lip[1] + 10 + 420 * q * q, 7, [1, 0.8, 0.45], 0.8 * (1 - q), 1); }
  const wide = 1 - 0.75 * tip; ember(glow, p.eye[0], p.eye[1], 17 * (1 - hump(t, 7.9, 8.05)), FIRE, 1 * wide, 1.7); if (t > 6.9) mist(glow, p.nose[0], p.nose[1], 1.4 + 2 * burp, t, 1.4, 1); if (burp > 0) mist(glow, p.lip[0], p.lip[1], 3 * burp, t, 0.5, 1); return 9;
}
/** The wall. */
export function through(t, G, A) {
  const st = [9.3, 9.9], walk = io(seg(t, 8.95, 9.3)) * 0.5 + io(seg(t, 9.5, 9.9)) * 0.5, wind = io(seg(t, 10.0, 10.5)), sw = inn(seg(t, 10.55, 10.8)), rest = io(seg(t, 11.3, 12.1)), aft = t - 10.8, sh = jolt(t, 10.8, 1, 3); const L = [500, 480], cam = [360, 640, lerp(1.06, 1, walk) + 0.07 * io(seg(t, 11.4, 14.6))];
  wall(t, G, A, cam, L, { uLightR: 300, uLightI: 1.2 * breath(t) + 1.5 * sh, uAmb: 0.32, uHole: aft > 0 ? [520, 500, 60 + 340 * out(sat(aft / 0.7)), 1.1] : [0, 0, 0, 0], uHoleCol: [1, 0.6, 0.24], uRipple: aft > 0 ? [520, 500, 1100 * aft, 1.2 * Math.exp(-2 * aft)] : [0, 0, 0, 0] });
  // (the clans come on behind the broken wall)
  if (aft > 0) for (const [k, x, s, p] of [['clan', 620, 0.72, 0], ['shaman', 470, 0.6, 1.4], ['clan', 330, 0.6, 2.6]]) { const q = out(seg(t, 11.0 + 0.15 * p, 12.4 + 0.15 * p)), b = Math.abs(Math.sin((t - 11.6) / 0.7 * PI + p * 2)); const w = img[k].width * s, h = img[k].height * s; far.drawImage(img[k], x - w / 2, 1040 - h - 16 * b + 260 * (1 - q), w, h); } far.fillStyle = '#000'; ground(far, 1010, 20, 9);
  const Y = 1086; drawPuppet(mid, RIGS.ogre, { x: lerp(90, 262, walk) + 16 * sw * (1 - rest), y: Y - 26 * (hump(t, 8.95, 9.3) + hump(t, 9.5, 9.9)), scale: 0.565, rot: 0.05 * Math.sin((t - 8.95) * 5.2) * (1 - seg(t, 9.7, 10)) - 0.1 * wind * (1 - sw) + 0.09 * sw * (1 - rest), sy: 1 - 0.05 * jolt(t, 9.3, 1, 8) - 0.05 * jolt(t, 9.9, 1, 8) - 0.05 * wind * (1 - sw), parts: { head: { rot: 0.05 * Math.sin(t * 1.6) + 0.12 * wind * (1 - sw) - 0.14 * sw * (1 - rest) }, club: { rot: 0.1 * Math.sin(t * 2) * (1 - wind) + 0.9 * wind * (1 - sw) - 1.5 * sw * (1 - rest) - 0.12 * rest, dy: -40 * sw * (1 - rest) }, armR: { rot: -0.1 * Math.sin(t * 2.2) - 0.45 * wind * (1 - sw) + 0.35 * sw * (1 - rest) } } }, t);
  mid.fillStyle = '#000'; ground(mid, Y - 4, 12, 3); if (aft > 0) for (let i = 0; i < 46; i++) { const a = rnd(i) * 7, r0 = 180 * rnd(i + 1), v = 520 * (0.3 + rnd(i + 3)), z = 1 + 1.6 * aft * rnd(i + 5); const X = 520 + Math.cos(a) * (r0 + v * aft), YY = 500 + Math.sin(a) * (r0 + v * aft) + 900 * aft * aft, sz = (16 + 34 * rnd(i + 7)) * z; if (YY > 1500) continue; const c = i % 4 ? mid : nearRaw; c.fillStyle = '#000'; c.save(); c.translate(X, YY); c.rotate(a + 5 * aft * (rnd(i + 9) - 0.5)); poly(c, [[-sz, -sz * 0.5], [-sz * 0.3, -sz * 0.75], [sz * 0.9, -sz * 0.5], [sz, sz * 0.4], [sz * 0.1, sz * 0.7], [-sz * 0.9, sz * 0.45]]); c.fill(); c.restore(); }
  for (let i = 0; i < 12; i++) { const X = 420 + 30 * i, w = 24 + 34 * rnd(i), k = seg(t, 11.3 + 0.04 * i, 11.7 + 0.04 * i); if (k > 0) { mid.beginPath(); mid.ellipse(X, Y - 2 - 60 * (1 - k) * (1 - k), w, w * 0.6, rnd(i), 0, 7); mid.fill(); } }
  return 9;
}
export function before(t, P) {
  const k = 16 * foot(t, 7) + jolt(t, 9.3, 12, 7) + jolt(t, 9.9, 14, 7) + jolt(t, 10.8, 26, 4) + jolt(t, 11.6, 5, 7) + jolt(t, 12.3, 5, 7) + jolt(t, 13.0, 5, 7) + jolt(t, 7.0, 5, 6); P.uKick = [k * 0.3 * Math.sin(t * 71), k * Math.cos(t * 47)];
  P.uFade = 1 - out(seg(t, 0, 0.4)); P.uGustCol = [0.62, 0.7, 0.82]; P.uGust = t > 4.86 && t < 5.74 ? seg(t, 4.86, 5.74) : t > 8.5 && t < 9.4 ? seg(t, 8.5, 9.4) : 0;
}
