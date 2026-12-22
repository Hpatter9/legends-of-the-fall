// KEEP-GROWS-4: the spired keep. Deep winter, frost on every pane. The keep is a paper one, folded flat under the snow: it stands up a fold at a time, and the
// spires run up out of it like spyglasses, shaking off the snow.

import { play, light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, nearRaw, glow, hideBehindMid, img, tex, camAll, toScreen, poly, lock, branch } from '/kit/engine.js';
import { KX, KY, box, keep, windows, rim, hill, hillY, men, pennant, dust, NAMES, birds } from '/kit/films/keep-grows-1/cast.js';

// (the spires: across the picture from, to; where each one's foot is; when it runs up)
const SP = [[0, 0.27, 0.27, 2.9], [0.7, 1, 0.27, 3.65], [0.27, 0.52, 0.3, 4.4], [0.52, 0.7, 0.3, 5.05]];
function winter(t, G, A) {
  const cam = [360, lerp(720, 640, io(seg(t, 0.3, 5))), lerp(1.24, 1, io(seg(t, 0.3, 5)))], L = [430, 380], done = 5.5; Object.assign(G, { uTexA: tex.snow, uTexB: tex.crystal, uMix: 0.3, uCam: cam, uPat: 4, uCell: 96, uK: [1, 1], uLead: 2.6, uSat: 0.8, uTint: [0.86, 0.96, 1.12], uPal0: [0.62, 0.76, 0.92], uPal1: [0.82, 0.88, 0.96], uPal2: [0.5, 0.62, 0.84], uPal3: [0.86, 0.74, 0.84], uPalMix: 0.7, uLight: L, uLightR: 380, uLightI: 0.62 * breath(t) + 0.5 * jolt(t, done, 1, 3), uLightCol: [0.96, 0.95, 1], uAmb: 0.34, uGrow: [80, 60, 520 * io(seg(t, 0, 5)), 0.8], uGrow2: [690, 200, 420 * io(seg(t, 0.6, 5.5)), 0.7], uGrowKind: 0, uGrowCol: [0.92, 0.97, 1.05], uDisc: [L[0], L[1], 84, 1.1], uDiscCol: [1.1, 1.06, 1], uRipple: t > done ? [360, 560, 1000 * (t - done), 0.8 * Math.exp(-1.8 * (t - done))] : [0, 0, 0, 0] });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.7, uShaft: 0.7, uWK: 1, uW: 0.85, uWCol: [0.95, 0.98, 1], uWind: [0.5, 1], uFarTint: [0.17, 0.22, 0.32] }); camAll(cam);
  far.fillStyle = '#000'; for (const [b, a, p] of [[900, 90, 0.4], [990, 50, 2.6]]) { far.beginPath(); far.moveTo(-300, 1500); for (let x = -300; x <= 1020; x += 12) far.lineTo(x, b - a * Math.abs(Math.sin(x * 0.0056 + p)) - a * 0.3 * Math.abs(Math.sin(x * 0.019 + p))); far.lineTo(1020, 1500); far.fill(); }
  // (stage III folds down flat; stage V folds up: the body first, then each spire out of it)
  const [x, y, w, h] = box(4), I = img.keep4, down = inn(seg(t, 1.5, 1.95)), up = back(seg(t, 2.05, 2.6)); mid.save(); mid.beginPath(); mid.rect(-400, -900, 1600, 900 + KY + 6); mid.clip(); if (down < 1) { const [ax, ay, aw, ah] = box(3); mid.save(); mid.translate(ax, KY); mid.transform(1, 0, 0.5 * down, 1 - down, 0, 0); mid.drawImage(img.keep3, 0, -(KY - ay), aw, ah); mid.restore(); }
  if (up > 0) { const cut = 0.3, H1 = h * (1 - cut); mid.save(); mid.translate(x, KY); mid.transform(1, 0, -0.35 * (1 - up), Math.max(0, up), 0, 0); mid.drawImage(I, 0, cut * I.height, I.width, (1 - cut) * I.height, 0, -(KY - y) + cut * h, w, H1); mid.restore();
    for (const [a, b, f, t0] of SP) { const k = seg(t, t0, t0 + 0.42), q = k < 1 ? out(k) * 1.0 : 1 + 0.05 * jolt(t, t0 + 0.42, 1, 7) * Math.cos((t - t0 - 0.42) * 30); if (k <= 0) continue; const hh = h * (f + 0.04) * q; mid.drawImage(I, a * I.width, 0, (b - a) * I.width, (f + 0.04) * I.height, x + a * w, y + h * (f + 0.04) - hh, (b - a) * w, hh); } } mid.restore();
  hill(mid); mid.fillStyle = '#000'; for (const [bx, s] of [[-6, 5], [724, 12]]) for (let i = 0; i < 3; i++) branch(mid, bx, hillY(bx) + 10, -PI / 2 + (bx < 0 ? 0.3 : -0.3) + (i - 1) * 0.5, 110, 18, s + i * 5, t, 0);
  men(t, [[84, 0, 0.42, 0], [634, 0, 0.42, 2], [676, 0, 0.42, 1]], Math.max(...SP.map(([, , , t0]) => hump(t, t0 + 0.2, t0 + 0.5)), seg(t, 5.6, 5.9)));
  hideBehindMid(); { const old = 1 - seg(t, 1.3, 1.5); windows(3, () => old, t); rim(3, 0.6 * old, -8, 8, 'rgb(214,230,255)'); } windows(4, (i) => seg(t, 5.5 + 0.12 * i, 5.8 + 0.12 * i), t);
  // (snow thrown off as each part stands)
  for (const [t0, X, YY, wd, n] of [[2.3, 360, KY - 40, 260, 40], ...SP.map(([a, b, f, s]) => [s + 0.2, x + (a + b) / 2 * w, y + 0.14 * h, 60, 24])]) for (let i = 0; i < n; i++) { const q = t - t0; if (q < 0 || q > 1.3) break; const d = rnd(i + t0) - 0.5; light(glow, X + d * wd * 2 + 200 * d * q, YY + 40 * rnd(i + 2) - 190 * rnd(i + 5) * q + 480 * q * q, 7 + 10 * rnd(i + 3), [0.92, 0.96, 1], 0.75 * (1 - q / 1.3), 1); }
  far.strokeStyle = '#000'; if (t > 2) birds(far, t * 1.3, 9, 400, 300, 150 + 120 * out(seg(t, 2, 4))); const f = out(seg(t, 5.6, 6.2)); for (const [px, py, d] of [[0.135, 0.12, -1], [0.45, 0.02, 1], [0.86, 0.12, 1]]) pennant(mid, x + px * w, y + py * h, 44, 100, t + px * 5, f, d); return 8;
}
function before(t, P) { const k = jolt(t, 1.95, 10, 7) + jolt(t, 2.5, 6, 7) + SP.reduce((a, [, , , t0]) => a + jolt(t, t0 + 0.42, 6, 8), 0); P.uKick = [0.4 * k * Math.sin(t * 73), k * Math.cos(t * 57)]; P.uFade = 1 - out(seg(t, 0, 0.35)); }
play({ length: 9, rigs: {}, before, names: NAMES('IV to V', 'The Spired Keep', 'Spires, pinnacles and heraldry', 5.9, 9, '#f3f8ff', 56), scenes: [[0, 99, winter]] });
