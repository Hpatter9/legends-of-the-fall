// What both of Duchess's calls share: her heath, her paper with the painting's own light in it, the things that were lost, the host, and the hearth's light they all end in.

import { light, ember, topGlow, top, W, H, PI, sat, lerp, seg, io, out, inn, rnd, mid, glow, far, behind, img, drawFrame, limb, poly } from '/kit/engine.js';

export const HEARTH = [1, 0.62, 0.24], LOST = [0.72, 1, 0.84], HEATHER = [0.72, 0.4, 0.8];
/** Drawn black with `put(ctx, image)`, taken out of the light behind, and the painting's own light laid in it, `k` strong. */
export function lit(im, imL, put, k = 1, on = mid) {
  on.save(); put(on, im); on.restore(); glow.save(); glow.globalCompositeOperation = 'destination-out'; put(glow, im); glow.restore();
  if (k > 0) { glow.save(); glow.globalCompositeOperation = 'lighter'; glow.globalAlpha = Math.min(1, k); put(glow, imL); glow.restore(); }
}
/** The five things, in the order they are found: [strip, column, its own light]. Drawn on a thread, turning a little. */
const THINGS = [['thingA', 3, 0], ['thingA', 3, 1], ['thingB', 2, 0], ['thingA', 3, 2], ['thingB', 2, 1]];
export function thing(i, x, y, s, rot, k = 1) {
  const [n, of, f] = THINGS[i]; const put = (c, im) => { c.translate(x, y); c.rotate(rot); drawFrame(c, im, of, f, 0, 0, s, false, 0.5); };
  light(glow, x, y, 190 * s, LOST, 0.26 * k); lit(img[n], img[n + 'L'], put, 0.95 * k);
}
/** Heather: tufts along the ground's edge, blown one way, with here and there a flower that has the light in it. */
export function heather(c, x0, x1, y, step, h, t, seed, wind = 1, lights = 0) {
  for (let i = 0, x = x0; x < x1; x += step, i++) { const n = i + seed, b = rnd(n * 1.7), hh = h * (0.45 + 0.8 * rnd(n)), a = -PI / 2 + 0.3 * wind + 0.16 * Math.sin(t * 2.6 + x * 0.013) + (b - 0.5) * 0.5; c.fillStyle = '#000';
    const [ex, ey] = limb(c, x, y(x) + 8, a, hh, 5 * h / 60 + 1.5, 1.2, 0.5 * wind); for (let j = 0; j < 4; j++) { const q = 0.45 + j * 0.16; c.beginPath(); c.ellipse(lerp(x, ex, q) + (j % 2 ? 1 : -1) * h * 0.05, lerp(y(x), ey, q), h * 0.05, h * 0.028, a + (j % 2 ? 0.7 : -0.7), 0, 7); c.fill(); }
    if (lights && rnd(n * 5.3) < lights) light(glow, ex, ey, 7 + 5 * b, HEATHER, 0.5 + 0.3 * Math.sin(t * 3 + n)); }
}
/** One of the host, cut from his own large painting, his feet at (x, y); thrown (`air`), he turns about his middle. The painted height is 614 at `s` 1. */
export function foe(k, x, y, s, flip = true, rot = 0, air = false) {
  const put = (c, im) => { const mid0 = air ? -300 * s : 0; c.translate(x, y + mid0); c.rotate(rot); c.translate(0, -mid0); c.scale(flip ? -s : s, s); c.drawImage(im, -205, -606); }; lit(img[k], null, put, 0);
}
/** The hearth's light, going from left to right until it is all there is: `k` how far over the picture; in it, her coat's long locks and the heath's petals, going by. */
export function hearth(t, k, since) {
  if (k <= 0) return; const full = k >= 1, x1 = lerp(-160, W + 320, k), edge = (y) => x1 - 150 + 90 * Math.sin(y * 0.006 + 1) + 46 * Math.sin(y * 0.021 + t * 7);
  const shape = (c, d) => { c.beginPath(); c.moveTo(-20, -20); for (let y = -20; y <= H + 20; y += 10) c.lineTo(edge(y) + d, y); c.lineTo(-20, H + 20); c.fill(); };
  top.save(); top.fillStyle = 'rgb(38,14,4)'; if (full) top.fillRect(0, 0, W, H); else shape(top, 0); top.restore();
  topGlow.save(); if (!full) { topGlow.fillStyle = 'rgb(255,214,150)'; shape(topGlow, 7); topGlow.beginPath(); topGlow.moveTo(-20, -20); for (let y = -20; y <= H + 20; y += 10) topGlow.lineTo(edge(y), y); topGlow.lineTo(-20, H + 20); topGlow.clip(); }
  const g = topGlow.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgb(58,20,16)'); g.addColorStop(0.4, 'rgb(150,66,20)'); g.addColorStop(0.58, 'rgb(172,84,26)'); g.addColorStop(1, 'rgb(48,16,18)'); topGlow.fillStyle = g; topGlow.fillRect(0, 0, W, H);
  topGlow.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 74; i++) { const y = H * rnd(i * 3 + 1), sp = 1500 + 1500 * rnd(i + 4), len = 240 + 460 * rnd(i + 8), x = ((rnd(i + 11) * 1700 + sp * since) % 1700) - 560, w = 5 + 22 * rnd(i + 6), sw = 30 * Math.sin(x * 0.007 + i + t * 3), a = 0.05 + 0.13 * rnd(i + 2);
    topGlow.fillStyle = i % 5 ? `rgba(255,${150 + 60 * rnd(i)},${60 + 80 * rnd(i + 1)},${a})` : `rgba(190,255,214,${a * 1.5})`; topGlow.beginPath(); topGlow.moveTo(x, y + sw); topGlow.bezierCurveTo(x + len * 0.3, y + sw - w * 1.6, x + len * 0.7, y - sw * 0.4 - w, x + len, y - sw * 0.5); topGlow.bezierCurveTo(x + len * 0.7, y - sw * 0.4 + w, x + len * 0.3, y + sw + w * 1.2, x, y + sw); topGlow.fill(); }
  topGlow.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 34; i++) { const s = 6 + 12 * rnd(i + 3), x = ((rnd(i * 5 + 2) * 1300 + (1300 + 900 * rnd(i)) * since) % 1300) - 200, y = H * rnd(i * 7 + 3) + 40 * Math.sin(x * 0.01 + i); topGlow.save(); topGlow.translate(x, y); topGlow.rotate(since * (4 + 5 * rnd(i)) + i); topGlow.fillStyle = i % 3 ? 'rgb(120,52,104)' : 'rgb(70,24,22)'; topGlow.beginPath(); topGlow.ellipse(0, 0, s, s * 0.42, 0, 0, 7); topGlow.fill(); topGlow.restore(); }
  topGlow.restore();
}
/** The heath's own glass and air: long shards leaning with the wind, dusk going to plum, and one low fire in it. */
export function heath(G, A, tex, o) {
  Object.assign(G, { uTexA: tex.autumn, uTexB: tex.forest, uMix: 0.35, uPat: 0, uCell: 92, uK: [1.7, 0.62], uSkew: -0.35, uWarp: 0.35, uLead: 2.4, uSat: 1.05, uPal0: [0.13, 0.07, 0.2], uPal1: [0.4, 0.17, 0.4], uPal2: [0.86, 0.4, 0.12], uPal3: [0.2, 0.3, 0.26], uPalMix: 0.72, uAmb: 0.13, uLightCol: HEARTH, ...o.glass });
  Object.assign(A, { uHaze: 0.55, uShaft: 0.7, uWK: 6, uW: 0.5, uWCol: LOST, uWind: [0.9, -0.25], uFarTint: [0.12, 0.05, 0.1], ...o.air });
}
