// THE LONG ROAD: the party walk, and do not stop. Each waystone they pass turns the window into another land's: the harvest, the wood, the maze, the
// shrine, the forge, and what was beaten there stands off in the haze. Then we draw back, and the road is the lead that holds the glass, up out of sight.

import { play, light, top, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, hideBehindMid, img, tex, camAll, toScreen, poly, limb, lock, branch, tree, drawFrame } from '/kit/engine.js';

const STONE = [4.55, 5.75, 6.95, 8.15, 9.35], V = 250, HOME = 330, RUNE = [0.5, 0.85, 1];
// (each land's glass: textures, pattern, size, warp, palette, tint, weather)
const LAND = [
  { a: 'crystal', pat: 0, cell: 84, k: [1, 1], warp: 30, pal: [[0.1, 0.16, 0.42], [0.18, 0.28, 0.58], [0.34, 0.3, 0.6], [0.9, 0.62, 0.26]], tint: [0.86, 0.9, 1.15], col: [0.8, 0.82, 1], far: [0.06, 0.07, 0.16], w: 6, wc: [1, 0.76, 0.36] },
  { a: 'autumn', pat: 3, cell: 62, k: [1, 1], warp: 0, pal: [[1, 0.62, 0.16], [0.85, 0.34, 0.1], [1, 0.82, 0.4], [0.55, 0.2, 0.16]], tint: [1.2, 0.88, 0.55], col: [1, 0.75, 0.36], far: [0.2, 0.085, 0.03], w: 4, wc: [0.85, 0.36, 0.08] },
  { a: 'forest', pat: 0, cell: 66, k: [1.25, 0.7], warp: 70, pal: [[0.24, 0.5, 0.12], [0.75, 0.72, 0.16], [0.42, 0.78, 0.26], [0.8, 0.45, 0.1]], tint: [0.9, 1.05, 0.62], col: [0.95, 0.95, 0.5], far: [0.055, 0.11, 0.035], w: 6, wc: [0.75, 0.95, 0.3] },
  { a: 'temple', pat: 6, cell: 64, k: [1, 1], warp: 0, pal: [[0.86, 0.6, 0.32], [0.6, 0.38, 0.2], [0.98, 0.8, 0.5], [0.34, 0.5, 0.5]], tint: [1.12, 0.94, 0.74], col: [1, 0.76, 0.42], far: [0.17, 0.1, 0.05], w: 5, wc: [0.7, 0.5, 0.28] },
  { a: 'shrine', pat: 3, cell: 80, k: [1, 1], warp: 0, rings: 3, pal: [[0.16, 0.2, 0.52], [0.26, 0.3, 0.66], [0.52, 0.34, 0.7], [0.8, 0.2, 0.24]], tint: [0.95, 0.85, 1.15], col: [1, 0.74, 0.86], far: [0.09, 0.05, 0.17], w: 4, wc: [0.95, 0.45, 0.58] },
  { a: 'forge', pat: 4, cell: 86, k: [1, 1], warp: 0, pal: [[0.56, 0.3, 0.12], [0.85, 0.48, 0.16], [0.95, 0.7, 0.3], [0.3, 0.16, 0.14]], tint: [1.12, 0.8, 0.56], col: [1, 0.6, 0.26], far: [0.13, 0.06, 0.03], w: 3, wc: [1, 0.46, 0.08] },
];
/** A waystone, its rune alight by `k`. */
function stone(c, x, y, s, k, t) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-40, 12); c.lineTo(-33, -150); c.quadraticCurveTo(-26, -186, 4, -192); c.quadraticCurveTo(30, -186, 34, -146); c.lineTo(42, 12); c.fill(); poly(c, [[-62, 14], [-50, -14], [52, -14], [64, 14]]); c.fill(); c.restore(); if (k <= 0) return; glow.save(); glow.translate(x, y); glow.scale(s, s); glow.globalCompositeOperation = 'lighter'; for (const [w, a] of [[16, 0.28], [6, 0.95]]) { glow.strokeStyle = `rgba(140,215,255,${a * k})`; glow.lineWidth = w; glow.lineCap = 'round'; glow.beginPath(); glow.moveTo(0, -166); glow.lineTo(0, -44); glow.moveTo(-17, -132); glow.lineTo(0, -148); glow.lineTo(17, -132); glow.moveTo(-15, -84); glow.lineTo(0, -98); glow.lineTo(15, -84); glow.stroke(); } glow.restore(); light(glow, x, y - 105 * s, 130 * s, RUNE, 0.17 * k * (1 + 0.1 * Math.sin(t * 5)), 1); }
const G2 = (x, sc) => 1072 - 13 * Math.sin((x + sc) * 0.0052) - 5 * Math.sin((x + sc) * 0.017);
/** What stands off in the haze in each land. */
function relic(i, x, t) {
  const y = 1010; far.fillStyle = '#000'; far.strokeStyle = '#000';
  if (i === 1) { far.beginPath(); far.moveTo(x - 300, y + 60); far.quadraticCurveTo(x - 230, y - 250, x, y - 270); far.quadraticCurveTo(x + 240, y - 250, x + 340, y + 60); far.fill(); for (let j = 0; j < 26; j++) lock(far, x - 190 + j * 17, y - 236 + Math.abs(j - 12) * 7, -PI / 2 + (j - 12) * 0.05, 40 + 30 * rnd(j), 12, 0.3, t, j, 1); for (const [q, h] of [[-90, 96], [-54, 130], [-20, 74]]) far.fillRect(x + q, y - 250 - h, 28, h + 30); }
  if (i === 2) { for (const [d, s] of [[-250, 3], [240, 9]]) tree(far, x + d, y + 30, 760, 46, s, t, 0, 1); far.drawImage(img.lord, x - 190, y - 540, 390, 585); for (let j = 0; j < 4; j++) branch(far, x - 90 + j * 48, y - 510, -2.2 + j * 0.42, 100, 17, j * 5 + 2, t, 0); }
  if (i === 3) { for (let j = 0; j < 6; j++) { const h = 330 + 160 * rnd(j); far.fillRect(x - 330 + j * 118, y - h, 58, h + 60); } far.fillRect(x - 330, y - 300, 650, 30); far.drawImage(img.mino, x - 130, y - 330, 300, 450); }
  if (i === 4) { for (const d of [-1, 1]) { poly(far, [[x + d * 190, y - 520], [x + d * 226, y - 520], [x + d * 244, y + 60], [x + d * 204, y + 60]]); far.fill(); } far.fillRect(x - 290, y - 440, 580, 30); far.beginPath(); far.moveTo(x - 340, y - 566); far.quadraticCurveTo(x, y - 500, x + 340, y - 566); far.lineTo(x + 326, y - 512); far.quadraticCurveTo(x, y - 456, x - 326, y - 512); far.fill(); }
  if (i === 5) { far.drawImage(img.titan, x - 200, y - 340, 400, 600); for (const [d, r, q, n] of [[-230, 130, -330, 16], [220, 110, -400, 14]]) { far.save(); far.translate(x + d, y + q); far.rotate(t * 0.3 * (d < 0 ? 1 : -1)); far.beginPath(); for (let j = 0; j < n; j++) for (const [u, k] of [[0, 1], [0.12, 1.13], [0.4, 1.13], [0.52, 1]]) { const b = (j + u * 1.3) / n * 2 * PI; far.lineTo(Math.cos(b) * r * k, Math.sin(b) * r * k); } far.closePath(); for (let j = 0; j < 5; j++) { const b = j / 5 * 2 * PI; far.moveTo(Math.cos(b) * r * 0.56 + r * 0.23, Math.sin(b) * r * 0.56); far.arc(Math.cos(b) * r * 0.56, Math.sin(b) * r * 0.56, r * 0.23, 0, 2 * PI, true); } far.fill('evenodd'); far.restore(); } }
}
function walk(t, G, A) {
  let n = 0; for (const s of STONE) if (t >= s) n++; const L = LAND[n], since = n ? t - STONE[n - 1] : 9, sc = V * t, cam = [360, 640 + 3 * Math.sin(t * 8.4), lerp(1.14, 1, io(seg(t, 0, 3.4))) - 0.06 * io(seg(t, 9.9, 10.9))], fl = n ? jolt(t, STONE[n - 1], 1, 4.2) : 0, SX = HOME + 60; const sun = [lerp(560, 200, (t % 14) / 11), 380 - 60 * Math.sin(t / 11 * PI)];
  Object.assign(G, { uTexA: tex[L.a], uTexB: tex[L.a], uMix: 0, uCam: cam, uPat: L.pat, uCell: L.cell, uK: L.k, uRings: L.rings ?? 0, uWarp: L.warp, uLead: 2.6, uSat: 1.15, uTint: L.tint, uPal0: L.pal[0], uPal1: L.pal[1], uPal2: L.pal[2], uPal3: L.pal[3], uPalMix: 0.66, uLight: sun, uLightR: 340, uLightI: 1.05 * breath(t) + 0.8 * fl, uLightCol: L.col, uAmb: 0.24 + 0.2 * fl, uStars: n === 0 ? 0.6 : 0, uDisc: [...sun, 88, 1.15], uDiscCol: L.col.map((v) => v * 1.2), uRipple: since < 1.2 ? [SX, 900, 40 + 1300 * since, 1.8 * Math.exp(-1.7 * since)] : [0, 0, 0, 0] });
  Object.assign(A, { uLightS: toScreen(cam, sun), uHaze: 0.65, uShaft: 0.9, uWK: L.w, uW: 0.45, uWCol: L.wc, uWind: [-2.2, 0.5], uFarTint: L.far }); camAll(cam);
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 10) far.lineTo(x, 940 - 40 * Math.sin((x + sc * 0.2) * 0.006 + n) - 14 * Math.sin((x + sc * 0.2) * 0.02)); far.lineTo(920, 1400); far.fill();
  // (home, falling behind; then what they have beaten, land by land, going by)
  if (n === 0) { const kx = lerp(130, -330, io(seg(t, 0.2, 4.5))), kw = 430; far.drawImage(img.keep, kx - kw / 2, 965 - kw * 1.02, kw, kw * 1.063); glow.save(); glow.globalCompositeOperation = 'lighter'; glow.globalAlpha = 0.9; for (let q = 0; q < 3; q++) glow.drawImage(img.win, kx - kw / 2, 965 - kw * 1.02, kw, kw * 1.063); glow.restore(); } else relic(n, 470 - 150 * since, t);
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-200, 1500); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, G2(x, sc)); mid.lineTo(920, 1500); mid.fill(); for (let i = 0; i < 40; i++) { const x = (((i * 41 + 17 * rnd(i) - sc) % 1000) + 1000) % 1000 - 130; lock(mid, x, G2(x, sc) + 6, -PI / 2 - 0.25 + 0.4 * (rnd(i) - 0.5), 16 + 30 * rnd(i + 3), 7, 0.4, t, i, 1); }
  // (the waystones come up out of the dark and light as the flag goes by)
  STONE.forEach((s) => { const x = SX + V * (s - t); if (x > -160 && x < 900) stone(mid, x, G2(x, sc) + 8, 1.05, seg(t, s - 0.06, s + 0.12), t); });
  // (the five)
  for (const [k, d, nf, s, p] of [['druid', -240, 5, 0.66, 1], ['ranger', -160, 5, 0.66, 2], ['cleric', -82, 8, 0.66, 3], ['knight', 0, 8, 0.7, 0], ['flag', 92, 4, 0.78, 1]]) { const x = HOME + d, b = Math.abs(Math.sin(t * 4.19 + p)); mid.save(); mid.translate(x, G2(x, sc) + 7 - 9 * b); mid.rotate(0.03 * Math.sin(t * 4.19 + p)); drawFrame(mid, img[k], nf, t * (k === 'flag' ? 6 : 9) + p * 2, 0, 0, s, false, k === 'flag' ? 0.9 : 0.97); mid.restore(); }
  const lx = HOME - 48, ly = G2(lx, sc) - 118; light(glow, lx, ly, 15, [1, 0.8, 0.4], 1, 0.9); light(glow, lx, ly, 90, [1, 0.6, 0.25], 0.3, 1);
  nearRaw.fillStyle = '#000'; for (let i = 0; i < 7; i++) { const x = (((i * 233 - sc * 2.1) % 1600) + 1600) % 1600 - 320; lock(nearRaw, x, 1350, -PI / 2 - 0.2 + 0.4 * rnd(i), 230 + 120 * rnd(i + 3), 24, 0.5, t, i, 1); }
  return 9;
}
// (the road up the glass: its line, from our feet to where it cannot be followed)
const ROAD = (q) => { const y = lerp(1190, 215, 1 - Math.pow(1 - q, 1.75)), a = 235 * Math.pow(1 - q, 1.05); return [360 + a * Math.sin(q * 17.5 + 0.5), y]; };
function whole(t, G, A) {
  const u = t - 10.95, cam = [360, lerp(700, 640, out(seg(t, 10.95, 13))), lerp(1.5, 1, out(seg(t, 10.95, 12.8))) + 0.04 * seg(t, 12.8, 14.1)], L = [360, 215]; Object.assign(G, { uTexA: tex.crystal, uTexB: tex.snow, uMix: 0.35, uCam: cam, uPat: 0, uCell: 78, uK: [1, 1.25], uWarp: 40, uLead: 2.2, uSat: 1.0, uTint: [0.9, 0.86, 1.12], uPal0: [0.2, 0.24, 0.52], uPal1: [0.46, 0.36, 0.64], uPal2: [0.94, 0.64, 0.42], uPal3: [0.3, 0.44, 0.66], uPalMix: 0.7, uLight: L, uLightR: 330, uLightI: 1.1 * breath(t), uLightCol: [1, 0.84, 0.62], uAmb: 0.24, uStars: 0.3 });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.9, uShaft: 0.8, uWK: 6, uW: 0.4, uWCol: [1, 0.8, 0.45], uWind: [0.1, -0.3], uFarTint: [0.13, 0.1, 0.22] }); camAll(cam);
  // (ridge beyond ridge)
  const RD = [[930, far], [1040, behind], [1130, mid]]; far.fillStyle = '#000'; for (const [b, a, p] of [[560, 30, 1], [690, 44, 3], [840, 60, 0.4]]) { far.save(); far.beginPath(); far.moveTo(-300, 1500); for (let x = -300; x <= 1020; x += 10) far.lineTo(x, b - a * Math.sin(x * 0.008 + p) - a * 0.35 * Math.sin(x * 0.023 + p * 2)); far.lineTo(1020, 1500); far.globalAlpha = 0.42; far.fill(); far.restore(); }
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-300, 1500); for (let x = -300; x <= 1020; x += 10) mid.lineTo(x, 1150 - 18 * Math.sin(x * 0.007 + 1)); mid.lineTo(1020, 1500); mid.fill();
  // (the road: black lead, with light run up it, stone after stone)
  const run = out(seg(t, 11.0, 13.2)); glow.save(); glow.globalCompositeOperation = 'lighter'; glow.lineCap = 'round'; const N = 150; mid.lineCap = 'round'; mid.strokeStyle = '#000'; for (let i = 0; i < N; i++) { const q = i / N, w = lerp(34, 2.5, Math.pow(q, 0.6)), [x0, y0] = ROAD(q), [x1, y1] = ROAD((i + 1) / N); mid.lineWidth = w; mid.beginPath(); mid.moveTo(x0, y0); mid.lineTo(x1, y1); mid.stroke(); if (q < run) { glow.lineWidth = w * 0.4; const a = 0.85 * (1 - 0.35 * q) * (0.85 + 0.15 * Math.sin(i * 0.5 - t * 7)); glow.strokeStyle = `rgba(255,${Math.round(lerp(196, 226, q))},${Math.round(lerp(104, 170, q))},${a})`; glow.beginPath(); glow.moveTo(x0, y0); glow.lineTo(x1, y1); glow.stroke(); } } glow.restore();
  for (let i = 1; i <= 13; i++) { const q = 1 - Math.pow(1 - i / 14, 1.5), [x, y] = ROAD(q), s = lerp(0.42, 0.05, Math.pow(q, 0.62)); stone(mid, x + 34 * s * 2, y - 2, s, seg(run, q - 0.02, q + 0.03), t); }
  // (and them, at the foot of it)
  const [px, py] = ROAD(0.02 + 0.012 * u); [['druid', -44, 5], ['ranger', -30, 5], ['cleric', -15, 8], ['knight', 0, 8], ['flag', 18, 4]].forEach(([k, d, n], i) => drawFrame(mid, img[k], n, t * 9 + i, px + d * 1.5, py + 4 - 2 * Math.abs(Math.sin(t * 5 + i)), k === 'flag' ? 0.25 : 0.21, false, k === 'flag' ? 0.9 : 0.97)); light(glow, px - 10, py - 34, 60, [1, 0.8, 0.4], 0.4, 1);
  return 8;
}
function before(t, P) {
  P.uKick = [0, STONE.reduce((a, s) => a + jolt(t, s, 4, 8), 0) * Math.cos(t * 57)]; P.uFade = Math.max(1 - out(seg(t, 0, 0.7)), 0); P.uGustCol = [0.4, 0.3, 0.42]; P.uGust = t > 10.4 && t < 11.5 ? seg(t, 10.4, 11.5) : 0;
}
play({ length: 14.1, rigs: {}, before, words: { col: '#fff0d2' }, captions: [[['Past the last army,', 'the road goes on.'], 0.8, 3.9, 4.4], [['Every tenth stage,', 'a waystone.'], 5.0, 9.6, 10.2]],
  names: [{ over: 'No one has seen its end', name: 'The Long Road', t0: 11.7, t1: 13.8, t2: 14.3, y: 700, px: 60, col: '#ffe6b4' }], scenes: [[0, 10.95, walk], [10.95, 99, whole]] });
