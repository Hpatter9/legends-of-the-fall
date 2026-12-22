// KEEP-GROWS-2: the donjon. High summer, the rays of noon round it: the ground shakes, and four towers and a hall come up out of the hill like a root.

import { play, light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, nearRaw, glow, hideBehindMid, img, tex, camAll, toScreen, poly, lock } from '/kit/engine.js';
import { KX, KY, box, keep, windows, rim, hill, hillY, men, pennant, dust, NAMES, birds } from '/kit/films/keep-grows-1/cast.js';

// (the pieces: from, to across the picture, when each comes up)
const UP = [[0, 0.27, 1.4, 2.4], [0.73, 1, 1.9, 2.9], [0.27, 0.47, 2.5, 3.5], [0.47, 0.73, 3.2, 4.3]];
function rise(t, G, A) {
  const cam = [360, lerp(700, 640, io(seg(t, 0.3, 4.6))), lerp(1.2, 1, io(seg(t, 0.3, 4.6)))], shake = UP.reduce((a, [, , t0, t1]) => a + (t > t0 && t < t1 ? 1 : 0), 0), L = [360, 470]; Object.assign(G, { uTexA: tex.oasis, uTexB: tex.plains, uMix: 0.3, uCam: cam, uPat: 5, uPatC: [360, 470], uCell: 96, uLead: 2.4, uSat: 1.1, uTint: [0.94, 1, 1.05], uPal0: [0.16, 0.5, 0.86], uPal1: [0.4, 0.74, 0.95], uPal2: [1, 0.85, 0.4], uPal3: [0.95, 0.96, 0.86], uPalMix: 0.78, uLight: L, uLightR: 380, uLightI: 1.0 * breath(t) + 0.3 * jolt(t, 4.3, 1, 3), uLightCol: [1, 0.95, 0.78], uAmb: 0.36, uDisc: [360, 470, 150, 1.2], uDiscCol: [1.2, 1.05, 0.6], uRipple: t > 4.3 ? [360, 470, 1000 * (t - 4.3), 0.9 * Math.exp(-1.8 * (t - 4.3))] : [0, 0, 0, 0] });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.5, uShaft: 1, uWK: 0, uW: 0, uFarTint: [0.1, 0.2, 0.2] }); camAll(cam);
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-300, 1500); for (let x = -300; x <= 1020; x += 12) far.lineTo(x, 1000 - 46 * Math.sin(x * 0.007 + 1) - 14 * Math.sin(x * 0.02)); far.lineTo(1020, 1500); far.fill(); far.strokeStyle = '#000'; birds(far, t * 1.6, 7, 360, 300, 260);
  const [x, y, w, h] = box(2), I = img.keep2; mid.save(); mid.beginPath(); mid.rect(-400, -900, 1600, 900 + KY + 6); mid.clip(); const sink = io(seg(t, 2.6, 3.9)); mid.save(); mid.translate(0, 420 * sink); keep(mid, 1); mid.restore();
  UP.forEach(([a, b, t0, t1], i) => { const q = seg(t, t0, t1), k = q < 1 ? 0.94 * io(q) + 0.06 * q : 1 + 0.02 * jolt(t, t1, 1, 8) * Math.sin((t - t1) * 40); if (q <= 0) return; const dx = q < 1 ? 2.5 * Math.sin(t * 70 + i) : 0; mid.drawImage(I, a * I.width, 0, (b - a) * I.width, I.height, x + a * w + dx - 0.6, y + (h + 40) * (1 - k), (b - a) * w + 1.2, h); }); mid.restore();
  hill(mid); for (let i = 0; i < 60; i++) { const gx = -40 + i * 13.5; lock(mid, gx, hillY(gx) + 5, -PI / 2 + 0.4 * (rnd(i) - 0.5), 14 + 18 * rnd(i + 3), 6, 0.4, t, i, 1); }
  // (clods off the towers as they come)
  mid.fillStyle = '#000'; UP.forEach(([a, b, t0, t1], j) => { for (let i = 0; i < 18; i++) { const s = t0 + (t1 - t0) * rnd(i + j), q = t - s; if (q < 0 || q > 0.9) continue; const X = x + lerp(a, b, rnd(i + 3)) * w, d = rnd(i + 5) - 0.5; mid.save(); mid.translate(X + 260 * d * q, KY - 20 - 300 * rnd(i + 7) * q + 620 * q * q); mid.rotate(6 * q * d); const r = 5 + 15 * rnd(i + 9); mid.fillRect(-r / 2, -r / 2, r, r * 0.8); mid.restore(); } });
  men(t, t < 1.6 ? [[110, 0, 0.42, 0], [600, 0, 0.42, 3], [660, -20, 0.42, 1]] : [[110 - 1.6 * -40 * 0 - 0, 0, 0.42, 0], [600, 0, 0.42, 3], [628, 0, 0.42, 1]], Math.max(hump(t, 1.4, 2), seg(t, 4.4, 4.7)));
  hideBehindMid(); { const old = 1 - seg(t, 2.5, 2.95); glow.save(); glow.beginPath(); glow.rect(-400, -900, 1600, 900 + KY + 6); glow.clip(); glow.translate(0, 420 * sink); windows(1, () => old, t); rim(1, 0.7 * old, 0, 9, 'rgb(255,236,170)'); glow.restore(); rim(2, 0.5 * seg(t, 4.3, 4.9), 0, 9, 'rgb(255,236,170)'); } windows(2, (i) => seg(t, 4.2 + 0.1 * i, 4.5 + 0.1 * i), t); UP.forEach(([, , t0], i) => dust(t, t0 + 0.2, 20, [0.72, 0.68, 0.56], 200 + 20 * i)); dust(t, 4.3, 34, [0.8, 0.76, 0.62], 260);
  const f = out(seg(t, 4.4, 5)); for (const [px, py, d] of [[0.14, 0.34, -1], [0.55, 0.05, 1], [0.86, 0.33, 1]]) pennant(mid, x + px * w, y + py * h, 64, 110, t + px * 5, f, d); return 8;
}
function before(t, P) { const sh = UP.reduce((a, [, , t0, t1]) => a + (t > t0 && t < t1 ? 3 : 0) + jolt(t, t1, 9, 7), 0); P.uKick = [0.6 * sh * Math.sin(t * 73), sh * Math.cos(t * 61)]; P.uFade = 1 - out(seg(t, 0, 0.35)); }
play({ length: 7, rigs: {}, before, names: NAMES('II to III', 'The Donjon', 'Four towers stand', 4.6, 7, '#fff4d2', 66), scenes: [[0, 99, rise]] });
