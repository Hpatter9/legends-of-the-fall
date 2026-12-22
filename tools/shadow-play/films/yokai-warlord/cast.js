// YOKAI-WARLORD: the figures, the glass and the scenes; `film.js` plays them, and the army's fall (`films/yokai-fall`) borrows them.

import { light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, top, topGlow, img, tex, camAll, toScreen, poly, ember, branch, tree, lock, ground, groundY, drawPuppet, at } from '/kit/engine.js';


export const RED = [1, 0.26, 0.1], PINK = [1, 0.5, 0.66], WISP = [0.3, 0.62, 1];
export const RIGS = {
  oni: { foot: [540, 1505], patch: 'M 400 225 L 500 300 L 640 300 L 640 470 L 380 470 Z M 330 460 L 800 420 L 860 700 L 860 1000 L 856 1240 L 840 1500 L 620 1500 L 620 1300 L 420 1250 L 370 1500 L 200 1500 L 240 1100 L 300 800 Z M 290 300 L 440 270 L 440 620 L 330 620 Z', parts: {
    club: { poly: [[170, 230], [390, 230], [400, 420], [330, 560], [310, 760], [420, 900], [640, 1060], [885, 1230], [875, 1400], [770, 1410], [600, 1300], [420, 1130], [270, 1000], [140, 940], [130, 860], [30, 770], [30, 690], [130, 690], [140, 560], [190, 440]], pivot: [290, 340], r: 92 },
    head: { poly: [[420, 0], [810, 0], [810, 200], [700, 270], [660, 330], [500, 310], [420, 210]], pivot: [580, 290], r: 80 },
    armR: { poly: [[790, 350], [885, 390], [905, 600], [965, 700], [995, 960], [860, 975], [848, 740], [800, 620]], pivot: [825, 440], r: 56 },
  } },
};
export function night(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.shrine, uTexB: tex.crystal, uMix: 0.5, uCam: cam, uPat: 3, uCell: 74, uRings: 3, uLead: 2.4, uSat: 1.1, uTint: [0.8, 0.8, 1.2], uPal0: [0.12, 0.16, 0.46], uPal1: [0.2, 0.26, 0.62], uPal2: [0.42, 0.3, 0.66], uPal3: [0.72, 0.16, 0.2], uPalMix: 0.72, uLight: L, uLightR: 340, uLightI: 1.1 * breath(t), uLightCol: [0.8, 0.72, 1], uAmb: 0.3 }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.6, uShaft: 0.7, uWK: 4, uW: 0.5, uWCol: [0.95, 0.42, 0.55], uWind: [-1.1, 0.8], uFarTint: [0.07, 0.05, 0.16] }); camAll(cam);
}
/** A paper lantern hung at (x, y). */
export function lantern(x, y, s, a, k, t, col = RED) {
  for (const c of [mid]) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.fillRect(-1.5, -30, 3, 32); c.fillRect(-22, 0, 44, 9); c.fillRect(-20, 92, 40, 8); c.lineWidth = 3; for (let j = 1; j < 6; j++) { const w = 26 + 14 * Math.sin(j / 6 * PI); c.beginPath(); c.moveTo(-w, 8 + j * 14); c.quadraticCurveTo(0, 14 + j * 14, w, 8 + j * 14); c.stroke(); } c.beginPath(); c.moveTo(-22, 8); c.bezierCurveTo(-52, 30, -52, 72, -20, 94); c.moveTo(22, 8); c.bezierCurveTo(52, 30, 52, 72, 20, 94); c.stroke(); c.fillRect(-2, 98, 4, 36); c.restore(); }
  glow.save(); glow.translate(x, y); glow.rotate(a); glow.scale(s, s); glow.globalCompositeOperation = 'lighter'; const g = glow.createRadialGradient(0, 52, 4, 0, 52, 52); g.addColorStop(0, `rgba(255,214,150,${0.95 * k})`); g.addColorStop(1, `rgba(${col.map((v) => Math.round(255 * v)).join(',')},${0.55 * k})`); glow.fillStyle = g; glow.beginPath(); glow.moveTo(-22, 8); glow.bezierCurveTo(-52, 30, -52, 72, -20, 94); glow.lineTo(20, 94); glow.bezierCurveTo(52, 72, 52, 30, 22, 8); glow.fill(); glow.restore();
  light(glow, x - 52 * s * Math.sin(a), y + 52 * s, 120 * s, col, 0.4 * k * (0.9 + 0.1 * Math.sin(t * 9 + x)), 1);
}
/** An umbrella that hops: one eye, one foot, a tongue. */
export function kasa(c, x, y, s, t, k) {
  const h = Math.abs(Math.sin(t * 3.93 + k)), sq = 1 - 0.14 * Math.pow(1 - h, 6); c.save(); c.translate(x, y - 74 * h * s); c.rotate(0.12 * Math.sin(t * 3.93 + k)); c.scale(s, s * sq); c.fillRect(-7, -70, 14, 66); c.fillRect(-22, -8, 44, 8); c.fillRect(-16, 0, 7, 12); c.fillRect(9, 0, 7, 12);
  c.beginPath(); c.moveTo(0, -262); c.quadraticCurveTo(-26, -170, -92, -74); for (let i = 0; i < 6; i++) c.quadraticCurveTo(-77 + i * 31, -96, -61 + i * 31, -74); c.quadraticCurveTo(30, -170, 0, -262); c.fill(); c.fillRect(-3, -284, 6, 30); limb2(c, -40, -88, t, k); const e = at(c.getTransform(), [-14, -150]); c.restore(); ember(glow, e[0], e[1], 14 * s, [1, 0.85, 0.5], 1, 1.3);
}
export function limb2(c, x, y, t, k) { c.beginPath(); c.moveTo(x, y); const w = 10 * Math.sin(t * 5 + k); c.bezierCurveTo(x - 14, y + 30, x - 30 + w, y + 40, x - 26 + w, y + 74); c.bezierCurveTo(x - 8 + w, y + 60, x + 12, y + 36, x + 18, y); c.fill(); }
export const STEP = (t, k) => Math.abs(Math.sin(t * 3.93 + k));
/** The parade, on the fan. */
export function parade(t, G, A) {
  const cam = [360, 640, lerp(1.08, 1.0, io(seg(t, 0.4, 3)))], MOON = [250, 380]; night(t, G, A, cam, MOON, { uDisc: [MOON[0], MOON[1], 150, 1.15], uDiscCol: [1, 0.93, 0.8] });
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 10) far.lineTo(x, 880 - 190 * Math.exp(-Math.pow((x + 26 * t - 560) / 170, 2)) - 24 * Math.sin(x * 0.012)); far.lineTo(920, 1400); far.fill(); for (let i = 0; i < 3; i++) { const x = ((i * 380 - 40 * t) % 1140 + 1140) % 1140 - 200; far.fillRect(x - 60, 700, 12, 260); far.fillRect(x + 50, 700, 12, 260); far.fillRect(x - 88, 688, 178, 14); far.fillRect(x - 72, 724, 146, 9); }
  // (the cherry: it lets everything go as they pass)
  const TX = 470; mid.fillStyle = '#000'; poly(mid, [[TX - 44, 1110], [TX - 20, 900], [TX - 46, 740], [TX + 6, 740], [TX + 26, 900], [TX + 52, 1110]]); mid.fill(); for (const [a, l, w, s] of [[-2.5, 150, 34, 3], [-1.9, 140, 30, 8], [-1.2, 150, 32, 13], [-0.5, 140, 28, 21]]) branch(mid, TX - 20, 770, a, l, w, s, t, 0);
  for (let i = 0; i < 130; i++) { const a = rnd(i) * 2 * PI, r = Math.sqrt(rnd(i + 200)), bx = TX - 30 + Math.cos(a) * r * 250, by = 560 + Math.sin(a) * r * 170, t0 = 2.3 + 2.6 * sat((TX + 240 - bx) / 480) + 0.5 * rnd(i + 3), q = Math.max(0, t - t0); if (q > 2.4) continue; const x = bx - 90 * q + 22 * Math.sin(q * 5 + i), y = by + 150 * q + 90 * q * q; if (y > 1110) continue; const dead = sat(q * 1.2); light(glow, x, y, 15 * (0.6 + 0.6 * rnd(i + 5)), [lerp(PINK[0], 0.4, dead), lerp(PINK[1], 0.3, dead), lerp(PINK[2], 0.36, dead)], lerp(0.8, 0.35, dead) * out(seg(t, 0.1, 0.5)), 1.1); }
  // (the walkers, right to left)
  const X0 = lerp(640, 560, 0) - 150 * t, G2 = (x) => groundY(x, 1096, 8, 5); const list = [['fox', 0], ['kasa', 200, 0.9], ['lamp', 300], ['nine', 450], ['kasa', 660, 0.66], ['kasa', 760, 0.8], ['lamp', 850], ['fox', 960], ['lamp', 1110], ['kasa', 1200, 1.0]];
  for (const [k, d, s] of list) { const x = X0 + d; if (x < -260 || x > 960) continue; const y = G2(x);
    if (k === 'fox') { const w = 256 * 0.92, h = 384 * 0.92 * 1.0, b = 12 * STEP(t, d); mid.save(); mid.translate(x, y + 8 - b); mid.rotate(0.035 * Math.sin(t * 3.93 + d)); mid.drawImage(img.fox, -w / 2 * 1.0, -h, w, h); const l = at(mid.getTransform(), [-w / 2 + w * 0.115, -h * 0.605]); mid.restore(); ember(glow, l[0], l[1], 24, [1, 0.7, 0.36], 1, 0.8); ember(glow, l[0], l[1], 110, RED, 0.5, 1); }
    else if (k === 'nine') { const s2 = 1.02, w = 256 * s2, h = 384 * s2, b = 10 * STEP(t, d); mid.save(); mid.translate(x, y + 8 - b); mid.rotate(-0.03 * Math.sin(t * 1.9)); mid.scale(-1, 1); mid.drawImage(img.nine, -w / 2, -h, w, h); const m = mid.getTransform(); mid.restore(); for (const [a, c] of [[175, 40], [275, 55], [370, 110], [120, 165], [60, 110], [480, 245], [45, 320], [495, 395], [460, 145]]) { const p = at(m, [-w / 2 + a / 520 * w, -h + c / 780 * h - 8]); ember(glow, p[0], p[1], 15 + 4 * Math.sin(t * 11 + a), WISP, 1, 0.7); ember(glow, p[0], p[1] - 9, 8, [0.8, 0.92, 1], 0.8, 0.6); } }
    else if (k === 'kasa') kasa(mid, x, y + 4, s, t, d); else lantern(x, 700 + 40 * Math.sin(t * 1.7 + d), 1.1, 0.14 * Math.sin(t * 2 + d), 1, t); }
  mid.fillStyle = '#000'; ground(mid, 1096, 8, 5); return 9;
}
/** He comes through his own gate. */
export function king(t, G, A) {
  const st = [7.5, 8.2, 8.9, 9.6], w = st.reduce((a, b) => a + io(seg(t, b - 0.45, b)) / 4, 0), lift = st.reduce((a, b) => a + hump(t, b - 0.45, b), 0), wind = io(seg(t, 9.95, 10.5)), sw = inn(seg(t, 10.68, 10.9)), rest = io(seg(t, 11.5, 12.4)), aft = t - 10.9, sh = jolt(t, 10.9, 1, 3); const MOON = [380, 430], cam = [360, 640, lerp(1.12, 1, w) + 0.07 * io(seg(t, 11.4, 14.6))];
  night(t, G, A, cam, MOON, { uDisc: [MOON[0], MOON[1], 236, (0.95 + 0.7 * sh) * seg(t, 6.95, 7.5)], uDiscCol: [1, 0.3, 0.16], uLightCol: [1, 0.36, 0.24], uLightR: 300, uLightI: 1.2 * breath(t) * seg(t, 6.95, 7.4) + sh, uAmb: 0.24 * seg(t, 6.95, 7.6), uRipple: aft > 0 ? [520, 1060, 1100 * aft, 1.3 * Math.exp(-2 * aft)] : [0, 0, 0, 0] }); A.uWind = [-1.2 + 5 * sh, 0.8 - 1.5 * sh]; A.uWCol = [0.42, 0.24, 0.3]; A.uW = 0.55 + 0.4 * sh;
  // (the gate, with bells of light; bare cherries beyond)
  far.fillStyle = '#000'; for (const [x, s] of [[60, 4], [670, 9]]) tree(far, x, 1040, 560, 40, s, t, 0, 1); ground(far, 1010, 16, 7);
  behind.fillStyle = '#000'; const gy = 96; for (const d of [-1, 1]) poly(behind, [[360 + d * 268, gy], [360 + d * 306, gy], [360 + d * 330, 1120], [360 + d * 286, 1120]]), behind.fill(); behind.fillRect(20, gy + 96, 680, 30); behind.beginPath(); behind.moveTo(-60, gy - 50); behind.quadraticCurveTo(360, gy + 34, 780, gy - 50); behind.lineTo(764, gy + 14); behind.quadraticCurveTo(360, gy + 74, -44, gy + 14); behind.fill();
  const lit = (k) => out(seg(t, k, k + 0.2)); lantern(118, gy + 134, 1.25, 0.12 * Math.sin(t * 2.1) + 0.5 * sh * Math.sin(t * 9), lit(6.98), t); lantern(602, gy + 134, 1.25, 0.12 * Math.sin(t * 2.1 + 1) + 0.5 * sh * Math.sin(t * 9 + 1), lit(7.2), t);
  const Y = 1088; const m = drawPuppet(mid, RIGS.oni, { x: lerp(400, 330, w) + 14 * sw * (1 - rest), y: Y - 40 * (1 - w) - 20 * lift, scale: lerp(0.29, 0.535, w), rot: 0.045 * Math.sin((t - 7) * 4.5) * (1 - seg(t, 9.6, 10)) - 0.09 * wind * (1 - sw) + 0.1 * sw * (1 - rest), sy: 1 - 0.04 * st.reduce((a, b) => a + jolt(t, b, 1, 9), 0) - 0.06 * sw * (1 - seg(t, 11, 11.5)), parts: { head: { rot: 0.05 * Math.sin(t * 1.5) - 0.16 * wind * (1 - sw) + 0.14 * sw * (1 - rest) + (t > 11.8 && t < 13.2 ? 0.045 * Math.sin(t * 22) - 0.1 : 0) }, club: { rot: 0.09 * Math.sin(t * 2.2) * (1 - wind) - 2.3 * wind * (1 - sw) - 0.42 * sw * (1 - rest) }, armR: { rot: -0.12 * Math.sin(t * 2.2) - 0.7 * wind * (1 - sw) + 0.2 * sw * (1 - rest) } } }, t);
  const e = at(m.head, [660, 190]), s1 = lerp(0.5, 1, w); ember(glow, e[0], e[1], 13 * s1 * (1 + sh), [1, 0.72, 0.3], lit(7.3), 1.6);
  // (the dead lights gather round him)
  for (let i = 0; i < 9; i++) { const k = back(seg(t, 9.8 + 0.09 * i, 10.2 + 0.09 * i)), a = i / 9 * 2 * PI + t * 0.7, x = 345 + Math.cos(a) * 270 * (1 + 0.25 * sh), y = 640 + Math.sin(a) * 330 * (1 + 0.25 * sh), f = 1 + 0.25 * Math.sin(t * 13 + i); if (k <= 0) continue; light(glow, x, y, 17 * k * f, WISP, 1, 0.8); light(glow, x, y - 14, 10 * k * f, [0.75, 0.9, 1], 0.8, 0.55); light(glow, x, y, 60 * k, WISP, 0.3, 1); }
  mid.fillStyle = '#000'; ground(mid, Y - 4, 8, 5); if (aft > 0) for (let i = 0; i < 34; i++) { const a = -PI / 2 + (rnd(i) - 0.5) * 2.5, v = 560 * (0.3 + rnd(i + 3)), X = 560 + Math.cos(a) * v * aft, YY = 1070 + Math.sin(a) * v * aft + 760 * aft * aft; if (YY < 1300) { mid.beginPath(); mid.ellipse(X, YY, 4 + 13 * rnd(i + 1), 3 + 8 * rnd(i + 2), a, 0, 7); mid.fill(); } }
  return 9;
}
/** The fan over the picture: everything outside its open blades is dark. `k` how far open, `z` how near we are. */
export function fan(k, z) {
  if (z >= 1 && k >= 1) return; const px = 360, py = lerp(1080, 2500, z), R = lerp(800, 2700, z), half = 1.12 * k, a0 = -PI / 2 - half, a1 = -PI / 2 + half; top.save(); top.fillStyle = '#000'; top.beginPath(); top.rect(-10, -10, W + 20, H + 20); if (k > 0.004) { top.moveTo(px + Math.cos(a1) * R * 0.3, py + Math.sin(a1) * R * 0.3); const n = 14; for (let i = 0; i <= n; i++) { const a = lerp(a1, a0, i / n); top.lineTo(px + Math.cos(a) * R * (i % 2 ? 0.985 : 1), py + Math.sin(a) * R * (i % 2 ? 0.985 : 1)); } top.arc(px, py, R * 0.3, a0, a1); } top.fill('evenodd');
  const v = 1 - seg(z, 0.5, 1); if (v > 0) for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14), w = (i % 14 ? 4 : 13) * v; top.save(); top.translate(px, py); top.rotate(a); top.fillRect(R * 0.05, -w / 2, R * 0.95, w); top.restore(); }
  // (the fan's sticks below the leaf, and its edge, caught by the light)
  topGlow.save(); topGlow.globalCompositeOperation = 'lighter'; for (let i = 0; i <= 14; i++) { const a = lerp(a0, a1, i / 14); topGlow.strokeStyle = `rgba(255,120,60,${0.34 * v * sat(k * 3)})`; topGlow.lineWidth = i % 14 ? 3 : 7; topGlow.beginPath(); topGlow.moveTo(px + Math.cos(a) * R * 0.03, py + Math.sin(a) * R * 0.03); topGlow.lineTo(px + Math.cos(a) * R * 0.295, py + Math.sin(a) * R * 0.295); topGlow.stroke(); } topGlow.restore(); top.restore();
}
export function before(t, P) {
  if (t < 6.75) fan(back(seg(t, 0.1, 0.42)) * (1 - inn(seg(t, 6.38, 6.62))), io(seg(t, 0.55, 1.7)) * (1 - io(seg(t, 5.55, 6.3)))); else if (t < 6.95) { top.fillStyle = '#000'; top.fillRect(0, 0, W, H); }
  const k = jolt(t, 0.4, 7, 9) + jolt(t, 6.62, 12, 8) + [7.5, 8.2, 8.9, 9.6].reduce((a, b, i) => a + jolt(t, b, 7 + 3 * i, 7), 0) + jolt(t, 10.9, 26, 4); P.uKick = [k * 0.4 * Math.sin(t * 71), k * Math.cos(t * 51)];
}
