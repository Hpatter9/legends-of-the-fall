// LABYRINTH-WARLORD: the figures, the glass and the scenes; `film.js` plays them, and the army's fall (`films/labyrinth-fall`) borrows them.

import { light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, img, tex, camAll, toScreen, poly, ember, mist, drawPuppet, drawFrame, at } from '/kit/engine.js';


export const TORCH = [1, 0.6, 0.18], WARM = [0.8, 0.5, 0.26];
export const RIGS = {
  mino: { foot: [480, 1500], patch: 'M 230 300 L 640 330 L 690 600 L 640 900 L 260 900 L 230 560 Z', parts: {
    armR: { poly: [[650, 20], [1024, 20], [1024, 470], [905, 470], [900, 600], [860, 720], [800, 1000], [760, 1130], [690, 1110], [720, 900], [748, 740], [690, 700], [676, 560], [760, 520], [790, 440], [690, 420], [648, 300]], pivot: [690, 600], r: 60 },
    head: { poly: [[270, 0], [645, 0], [645, 200], [585, 260], [560, 340], [400, 330], [300, 250], [280, 150]], pivot: [440, 300], r: 84 },
    armL: { poly: [[70, 250], [270, 250], [290, 420], [205, 560], [245, 900], [110, 925], [10, 640], [30, 380]], pivot: [200, 330], r: 80 },
    cloak: { poly: [[60, 900], [200, 840], [290, 980], [200, 1080], [140, 1290], [50, 1240]], pivot: [240, 900], r: 0, keep: true, wave: { amp: 13, len: 420, speed: 2.2, axis: 'y', step: 6, lap: 9 } },
  } },
};
export function stone(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.temple, uTexB: tex.desert, uMix: 0.5, uCam: cam, uPat: 6, uCell: 62, uLead: 4, uSat: 1.2, uTint: [1.12, 0.94, 0.74], uPal0: [0.86, 0.6, 0.32], uPal1: [0.6, 0.38, 0.2], uPal2: [0.98, 0.8, 0.5], uPal3: [0.34, 0.5, 0.5], uPalMix: 0.62, uLight: L, uLightR: 230, uLightI: 1.35 * (1 + 0.07 * Math.sin(t * 17) + 0.05 * Math.sin(t * 29)), uLightCol: [1, 0.66, 0.3], uAmb: 0.13 }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.55, uShaft: 0.6, uWK: 5, uW: 0.22, uWCol: [0.7, 0.5, 0.28], uWind: [0.5, 0.2], uFarTint: [0.17, 0.1, 0.05] }); camAll(cam);
}
export const CH = 250, FL = (j) => 330 + CH * j, TH = 34;
/** The maze cut through: floors, walls that slide, a runner, a hunter. */
export function maze(t, G, A) {
  const fall = inn(seg(t, 3.15, 3.5)), x = t < 1.9 ? lerp(90, 510, seg(t, 0, 1.9)) : t < 2.3 ? 510 : t < 3.6 ? lerp(510, 420, io(seg(t, 2.35, 2.9))) : lerp(420, 190, seg(t, 3.7, 5.3)), left = t > 2.35 ? 1 : 0, y = lerp(FL(1), FL(2), fall); const torch = 1 - seg(t, 6.24, 6.38); const cam = [lerp(x, 360, 0.55), lerp(y, 640, lerp(0.35, 0.62, seg(t, 3, 5))) + 20, lerp(1.35, 1.2, io(seg(t, 3, 5)))]; const L = [x + (left ? -40 : 40), y - 120]; stone(t, G, A, cam, L, { uLightI: 1.45 * torch * (1 + 0.07 * Math.sin(t * 17)), uAmb: 0.13 * lerp(0.5, 1, torch) });
  mid.fillStyle = '#000'; const slab = (X, j, k, wd = 40) => { if (k <= 0) return; const top = FL(j - 1); mid.fillRect(X - wd / 2, top, wd, (CH - 2) * Math.min(1, k)); for (let q = 0; q < 3; q++) mid.fillRect(X - wd / 2 - 5, top + (CH - 2) * Math.min(1, k) * (0.3 * q + 0.1), wd + 10, 9); };
  const drop = (t0) => { const q = seg(t, t0, t0 + 0.22); return q < 1 ? q * q : 1 - 0.05 * Math.exp(-8 * (t - t0 - 0.22)) * Math.abs(Math.sin(18 * (t - t0))); }; const lift = (t0) => 1 - io(seg(t, t0, t0 + 0.7));
  // (floors, one with a slab that slides from under him; teeth of broken stone and hanging chains)
  for (let j = -2; j < 7; j++) { const gap = j === 1 ? io(seg(t, 3.0, 3.25)) * (1 - io(seg(t, 3.7, 4.1))) : 0; if (gap > 0) { mid.fillRect(-700, FL(j), 700 + 330 - 0, TH); mid.fillRect(330 - 190 * gap, FL(j) + 6, 190, TH - 8); mid.fillRect(lerp(330, 520, gap), FL(j), 1200, TH); if (gap < 1) mid.fillRect(330, FL(j), 190 * (1 - gap), TH); } else mid.fillRect(-700, FL(j), 2200, TH); }
  slab(-40, 1, 1); slab(600, 1, drop(1.85)); slab(250, 1, drop(2.5)); slab(300, 0, lift(0.6)); slab(520, 0, drop(1.1)); slab(120, 0, 1); slab(640, 2, 1); slab(560, 2, drop(4.0)); slab(330, 2, lift(3.75) * (t < 3.7 ? 1 : 1)); slab(105, 2, 1, 50); slab(400, 3, lift(3.6)); slab(-60, 3, 1); slab(690, 3, drop(4.6)); slab(180, 4, drop(4.4)); slab(430, 4, lift(4.9)); slab(610, 4, 1);
  for (let i = 0; i < 6; i++) { const cx = 60 + 118 * i, cy = FL([0, 1, 0, 2, 1, 2][i] - 1) + TH, a = 0.12 * Math.sin(t * 1.9 + i); for (let k = 0; k < 7; k++) { mid.beginPath(); mid.ellipse(cx + Math.sin(a) * k * 11, cy + 6 + k * 11, 2.6, 6, -a, 0, 7); mid.fill(); } }
  // (what keeps pace with him, below)
  const mx = lerp(760, 235, seg(t, 3.3, 5.7)); if (t > 3) { drawFrame(mid, img.walk, 12, t * 13, mx, FL(3) + 4, 0.72, true, 0.96); const ey = FL(3) - 188; light(glow, mx - 46, ey, 9, TORCH, 0.9 * seg(t, 3.6, 4), 1.4); mist(glow, ...toScreen(cam, [mx - 84, ey + 26]), 0.7, t, 0.8, -1, WARM); }
  // (the knight, his torch; at the end of the passage he turns about, and the floor comes up)
  const halt = (t > 1.9 && t < 2.35) || (t > 2.9 && t < 3.7) || t > 5.3, face = t > 5.55 ? 0 : left; const hit = t - 6.0; mid.save(); mid.translate(x, y + 6 - Math.max(0, hit) * 900); mid.rotate(hit > 0 ? 6 * hit : 0.25 * hump(t, 3.15, 3.6)); drawFrame(mid, img.knight, 8, halt ? 0 : t * 15, 0, 0, 0.56, !!face, 0.97); mid.restore();
  const s = face ? -1 : 1, tx = x + s * 42 + 6 * Math.sin(t * 9), ty = y - 118 + 5 * Math.sin(t * 12) - (hit > 0 ? -400 * hit * hit + 240 * hit : 0); if (torch > 0) { mid.save(); mid.translate(tx, ty); mid.rotate(s * 0.35); mid.fillRect(-4, -4, 8, 54); mid.restore(); light(glow, tx, ty - 10, 24, TORCH, torch, 0.8); light(glow, tx + 2 * Math.sin(t * 23), ty - 28, 14, TORCH, torch, 0.6); light(glow, tx, ty, 90, TORCH, 0.4 * torch, 1); }
  // (the axe comes up through the floor)
  if (hit > -0.08) { const k = out(seg(t, 5.93, 6.14)); mid.save(); mid.translate(230, FL(2) + 190 - 330 * k); mid.rotate(-0.5 + 0.5 * k); mid.fillRect(-11, -20, 22, 420); for (const d of [-1, 1]) { mid.save(); mid.scale(d, 1); mid.fill(new Path2D('M 6 -10 C 50 -20 84 -56 98 -104 C 146 -30 146 60 92 128 C 78 76 48 48 6 44 Z')); mid.restore(); } mid.fill(new Path2D('M -12 -20 L 0 -76 L 12 -20 Z')); mid.restore();
    for (let i = 0; i < 40; i++) { const q = Math.max(0, hit), a = -PI / 2 + (rnd(i) - 0.5) * 2.4, v = 700 * (0.3 + rnd(i + 3)); mid.save(); mid.translate(230 + Math.cos(a) * v * q, FL(2) + 14 + Math.sin(a) * v * q + 900 * q * q); mid.rotate(rnd(i) * 6 + 7 * q); const r = 8 + 24 * rnd(i + 9); mid.fillRect(-r / 2, -r / 3, r, r * 0.66); mid.restore(); } }
  return 9;
}
// (his face, front on, laid in blocks: each block's place, and where in the maze it came from)
export const FACE = 'M 262 470 C 160 474 92 420 78 306 C 70 232 92 186 116 158 C 122 266 176 338 292 376 L 428 376 C 544 338 598 266 604 158 C 628 186 650 232 642 306 C 628 420 560 474 458 470 L 520 492 L 604 540 L 494 572 C 486 690 462 770 452 830 C 428 916 292 916 268 830 C 258 770 234 690 226 572 L 116 540 L 200 492 Z';
export const BLOCKS = []; const S = 26;
/** Where the blocks of the face lie; those left out are his eyes and his nostrils. */
export function blocks() {
  if (BLOCKS.length) return; const p = new Path2D(FACE), c = new OffscreenCanvas(8, 8).getContext('2d'); let n = 0; for (let y = 140; y < 920; y += S) for (let x = 62; x < 660; x += S) { const row = Math.round((y - 140) / S), cx = x + S / 2, cy = y + S / 2; if (!c.isPointInPath(p, cx, cy)) continue; const ax = Math.abs(cx - 360); if (ax > 62 && ax < 124 && cy > 548 && cy < 582) continue; if (ax > 26 && ax < 62 && cy > 792 && cy < 822) continue; n++; const across = rnd(n) < 0.5, s = rnd(n + 3) < 0.5 ? -1 : 1; BLOCKS.push({ x: cx, y: cy, d: 0.9 * rnd(n + 7) + 0.25 * Math.abs(cy - 560) / 400, fx: across ? cx + s * (420 + 300 * rnd(n + 5)) : cx, fy: across ? cy : cy + s * (760 + 300 * rnd(n + 5)), row }); }
}
export function face(t, G, A) {
  blocks(); const k0 = t - 6.2, burst = Math.max(0, t - 9.5), wake = back(seg(t, 8.1, 8.35)), L = [360, 560], cam = [360, 640 - 6 * seg(t, 6, 9), 1 + 0.07 * io(seg(t, 6.2, 9.5)) + 0.1 * jolt(t, 9.5, 1, 4)]; const lit = io(seg(t, 6.5, 8.2)); stone(t, G, A, cam, L, { uLightR: 420, uLightI: 1.3 * lit * breath(t) + 1.2 * jolt(t, 9.5, 1, 3), uAmb: lerp(0.05, 0.16, lit), uHole: burst > 0 ? [360, 560, 820 * out(sat(burst * 2)), 0.35] : [0, 0, 0, 0], uHoleCol: [1, 0.62, 0.25] }); A.uW = 0.2 + 0.5 * sat(burst * 3);
  // (passages still sliding, behind: the whole maze is on the move)
  for (let i = 0; i < 12; i++) { const across = i % 2, q = io(sat((k0 - 0.12 * i) / 1.6)); far.fillStyle = '#000'; if (across) far.fillRect(lerp(rnd(i) < 0.5 ? -760 : 760, rnd(i) < 0.5 ? -420 : 480, q), 60 + 100 * i, 660, 30); else far.fillRect(40 + 58 * i, lerp(rnd(i) < 0.5 ? -1400 : 1400, rnd(i) < 0.5 ? -760 : 960, q), 30, 1000); }
  const breathe = 1 + 0.012 * Math.sin(t * 3.2), nod = 10 * hump(t, 8.5, 9.4); for (let i = 0; i < BLOCKS.length; i++) { const b = BLOCKS[i], q = io(sat((k0 - b.d) / 0.75)); let x = lerp(b.fx, 360 + (b.x - 360) * breathe, q), y = lerp(b.fy, 560 + (b.y - 560) * breathe + nod, q), r = 0; if (burst > 0) { const a = Math.atan2(b.y - 560, b.x - 360) + (rnd(i) - 0.5) * 0.5, v = 700 * (0.5 + rnd(i + 2)); x += Math.cos(a) * v * burst; y += Math.sin(a) * v * burst + 900 * burst * burst; r = (rnd(i + 4) - 0.5) * 16 * burst; } const sz = S - 2.4; if (r) { mid.save(); mid.translate(x, y); mid.rotate(r); mid.fillRect(-sz / 2, -sz / 2, sz, sz); mid.restore(); } else mid.fillRect(x - sz / 2, y - sz / 2, sz, sz); }
  if (burst < 0.35) { const f = 1 - burst * 3; for (const d of [-1, 1]) { light(glow, 360 + d * 94, 565 + nod, 34 * wake, TORCH, f, 1.6); light(glow, 360 + d * 94, 565 + nod, 110 * wake, [1, 0.3, 0.05], 0.4 * f, 1.4); mist(glow, ...toScreen(cam, [360 + d * 44, 812 + nod]), 1.6 * seg(t, 8.3, 8.8), t, 1.0, d, WARM); } glow.save(); glow.globalCompositeOperation = 'lighter'; glow.strokeStyle = `rgba(255,190,90,${0.85 * wake * f})`; glow.lineWidth = 11; glow.beginPath(); glow.arc(360 + 5 * Math.sin(t * 3), 880 + nod, 34, -0.35, PI + 0.35); glow.stroke(); glow.restore(); }
  return 9;
}
/** Out of the broken wall; the axe. */
export function champion(t, G, A) {
  const u = t - 9.85, step = io(seg(t, 9.85, 10.5)), lift = io(seg(t, 11.0, 11.6)), strike = inn(seg(t, 11.7, 11.9)), hold = 1 - io(seg(t, 12.5, 13.3)), sh = jolt(t, 11.9, 1, 3); const L = [360, 420], cam = [360, 640, lerp(1.14, 1, out(seg(t, 9.85, 10.8))) + 0.06 * io(seg(t, 12.2, 15.4))]; stone(t, G, A, cam, L, { uLightR: 330, uLightI: 1.35 * breath(t) * (1 + 0.6 * sh), uAmb: 0.17, uHole: [360, 520, 430, 0.75], uHoleCol: [1, 0.66, 0.28], uRipple: t > 11.9 ? [560, 1050, 1000 * (t - 11.9), 1.2 * Math.exp(-2 * (t - 11.9))] : [0, 0, 0, 0] });
  // (the gate he has made: ragged walls to either side, passages beyond, their gates rising and falling)
  far.fillStyle = '#000'; for (let i = 0; i < 6; i++) { const X = 90 + i * 108; far.fillRect(X - 13, -300, 26, 1500 * (0.55 + 0.2 * Math.sin(t * 0.7 + i * 2.1))); } far.fillRect(-300, 930, 1400, 500); for (const d of [-1, 1]) for (let i = 0; i < 14; i++) { const w = 90 + 90 * rnd(i + d) + 60 * Math.pow(Math.abs(i - 5) / 8, 2); behind.fillStyle = '#000'; if (d < 0) behind.fillRect(-300, i * 84 - 60, 300 + w, 80); else behind.fillRect(785 - w, i * 84 - 60, 600, 80); }
  const Y = 1082; const m = drawPuppet(mid, RIGS.mino, { x: lerp(300, 262, step), y: Y + 16 * (1 - step) + 12 * strike * hold, scale: lerp(0.5, 0.58, step), rot: 0.04 * Math.sin(u * 6) * (1 - step) - 0.05 * lift * (1 - strike) + 0.1 * strike * hold, parts: { head: { rot: 0.05 * Math.sin(t * 1.5) - 0.2 * lift * (1 - strike) + 0.2 * strike * hold }, armR: { rot: 0.03 * Math.sin(t * 1.4) - 0.62 * lift * (1 - strike) + 0.78 * strike * hold, dy: 30 * strike * hold }, armL: { rot: 0.14 * Math.sin(t * 1.5) + 0.4 * lift - 0.3 * strike }, cloak: { wave: 1.3 + 2.5 * sh } } }, t);
  const e1 = at(m.head, [507, 175]); ember(glow, e1[0], e1[1], 12 * (1 + sh), TORCH, 1, 1.5); A.uW = 0.14;
  mid.fillStyle = '#000'; mid.fillRect(-300, Y - 8, 1400, 600); for (let i = 0; i < 22; i++) { const X = -20 + i * 36, w = 20 + 34 * rnd(i); mid.save(); mid.translate(X, Y - 6 - 90 * jolt(t, 11.9, 1, 5) * hump(t, 11.9, 12.4) * rnd(i)); mid.rotate((rnd(i + 2) - 0.5) * 0.9); mid.fillRect(-w / 2, -w * 0.4, w, w * 0.8); mid.restore(); }
  // (sparks and stone where the axe lands)
  const q = t - 11.9; if (q > 0 && q < 1.4) for (let i = 0; i < 36; i++) { const a = -PI / 2 + (rnd(i) - 0.5) * 2.6, v = 560 * (0.3 + rnd(i + 3)), X = 560 + Math.cos(a) * v * q, YY = 1060 + Math.sin(a) * v * q + 700 * q * q; if (i % 2) light(glow, X, YY, 5, TORCH, 1 - q / 1.2, 1); else mid.fillRect(X, YY, 5 + 16 * rnd(i), 5 + 12 * rnd(i + 1)); }
  return 8;
}
export function before(t, P) {
  const k = jolt(t, 2.05, 9, 7) + jolt(t, 2.7, 7, 7) + jolt(t, 3.5, 8, 7) + jolt(t, 6.0, 20, 5) + (t > 6.4 && t < 8.1 ? 3 : 0) + jolt(t, 9.5, 24, 4) + jolt(t, 10.4, 9, 7) + jolt(t, 11.9, 24, 4); P.uKick = [k * Math.sin(t * 71) * 0.7, k * Math.cos(t * 59)]; P.uFade = Math.max(1 - out(seg(t, 0, 0.35)), 0.92 * seg(t, 6.3, 6.44) * (1 - seg(t, 6.48, 6.85)));
}
