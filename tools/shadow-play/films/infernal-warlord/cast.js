// INFERNAL-WARLORD: the figures, the glass and the scenes; `film.js` plays them, and the army's fall (`films/infernal-fall`) borrows them.

import { W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, top, img, tex, camAll, toScreen, poly, ember, limb, lock, words, fire, hideBehindMid, ground, groundY, drawPuppet, at } from '/kit/engine.js';


export const HOT = [1, 0.5, 0.1], SULPH = [1, 0.86, 0.25];
export const RIGS = {
  imp: { foot: [250, 760], patch: 'M 120 200 L 390 200 L 390 380 L 130 380 Z', parts: {
    wingL: { poly: [[10, 405], [10, 50], [172, 50], [172, 120], [150, 150], [120, 230], [80, 270], [40, 405]], pivot: [158, 130], r: 0 },
    wingR: { poly: [[362, 40], [506, 40], [506, 450], [470, 430], [440, 330], [404, 240], [366, 190]], pivot: [372, 140], r: 0 },
  }, eyes: [[262, 98], [290, 100]] },
  lord: { foot: [470, 1505], patch: 'M 280 330 L 760 330 L 800 520 L 760 760 L 760 1200 L 700 1400 L 420 1400 L 320 1200 L 300 800 Z', parts: {
    wingL: { poly: [[0, 840], [0, 5], [360, 5], [352, 200], [330, 300], [210, 400], [215, 560], [140, 640], [60, 840]], pivot: [345, 290], r: 0 },
    wingR: { poly: [[690, 60], [1024, 60], [1024, 890], [965, 700], [962, 480], [850, 420], [760, 330], [700, 250]], pivot: [715, 290], r: 0 },
    head: { poly: [[380, 0], [670, 0], [670, 220], [620, 290], [560, 315], [470, 290], [400, 250], [380, 150]], pivot: [545, 290], r: 70 },
    sword: { poly: [[200, 300], [350, 280], [365, 480], [345, 640], [440, 760], [570, 960], [770, 1340], [745, 1380], [480, 1120], [330, 910], [230, 830], [130, 650], [190, 560]], pivot: [285, 370], r: 78 },
    deed: { poly: [[740, 320], [870, 360], [970, 400], [980, 500], [950, 870], [870, 860], [770, 740], [730, 480]], pivot: [765, 420], r: 60 },
  } },
};
export const SX = 246, SY = 860;
/** The page. The quill writes; the name takes light; it burns. */
export function deed(t, G, A) {
  const burn = Math.max(0, t - 3.15), cam = [360, 640, lerp(1.06, 1.0, io(seg(t, 0, 3)))], L = [lerp(300, SX + 120, seg(t, 2, 3.4)), lerp(420, SY, seg(t, 2, 3.4))]; Object.assign(G, { uTexA: tex.volcano, uTexB: tex.volcano, uMix: 0, uCam: cam, uPat: 0, uCell: 46, uK: [1, 1], uWarp: 60, uLead: 0.3, uSat: 0.4, uTint: [1, 0.94, 0.8], uPal0: [0.88, 0.7, 0.46], uPal1: [0.94, 0.77, 0.52], uPal2: [0.82, 0.64, 0.4], uPal3: [0.78, 0.6, 0.38], uPalMix: 0.96, uLeadCol: [0.42, 0.25, 0.12], uLight: L, uLightR: 420, uLightI: 0.62 * (1 + 0.05 * Math.sin(t * 13)) * out(seg(t, 0, 0.5)), uLightCol: [1, 0.76, 0.46], uAmb: 0.42 * out(seg(t, 0, 0.5)), uHole: burn > 0 ? [SX + 130, SY, 1500 * Math.pow(sat(burn / 1.15), 1.7) - 40, 1.1] : [0, 0, 0, 0], uHoleCol: [1, 0.42, 0.06], uGrow: burn > 0 ? [SX + 130, SY, 1700 * Math.pow(sat(burn / 1.1), 1.5) + 40, 0.9] : [0, 0, 0, 0], uGrowKind: 2, uGrowCol: [1, 0.36, 0.05] });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.3, uShaft: 0.3, uWK: 3, uW: 0.2 + 0.7 * sat(burn), uWCol: HOT, uWind: [0.5, -1.6], uFarTint: [0.3, 0.16, 0.08] }); camAll(cam);
  // (the hand's writing: a heading, lines of small print, a cross to sign by)
  const sc = far; sc.fillStyle = '#000'; const ink = (str, y, px, t0, d, fam) => words(sc, str, 360, y, px, seg(t, t0, t0 + d), { font: fam, col: '#000', alpha: 1 });
  A.uFarTint = [0.16, 0.05, 0.02]; ink('The Infernal Host', 330, 60, 0.25, 1.15, 'IM Fell English'); for (let i = 0; i < 9; i++) { const k = seg(t, 1.35 + 0.08 * i, 1.6 + 0.08 * i), y = 420 + i * 40; sc.beginPath(); for (let x = 120; x < 120 + 480 * k * (i === 8 ? 0.6 : 1); x += 4) { const g = rnd(Math.floor(x / 34) + i * 9) > 0.82; const yy = y + 6 * Math.sin(x * 0.55 + i) * Math.sin(x * 0.13 + i * 2); if (g || x === 120) sc.moveTo(x, yy); else sc.lineTo(x, yy); } sc.lineWidth = 3.2; sc.stroke(); }
  sc.fillRect(110, SY + 34, 500 * seg(t, 1.95, 2.15), 4); const sg = seg(t, 2.2, 2.95), S = new Path2D(), pts = []; for (let i = 0; i <= 60 * sg; i++) { const q = i / 60; pts.push([SX - 60 + 380 * q, SY + 4 - 58 * Math.sin(q * 17) * (1 - 0.5 * q) - 26 * Math.cos(q * 31) * (1 - q)]); } pts.forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y))); const lit = seg(t, 2.7, 3.15); sc.lineWidth = 7; sc.stroke(S); glow.save(); glow.globalCompositeOperation = 'lighter'; for (const [w, a] of [[26, 0.25], [10, 0.7], [4, 1]]) { glow.lineWidth = w; glow.strokeStyle = `rgba(255,${120 + Math.round(20 * w / 4)},40,${a * Math.max(lit, 0.5 * sg)})`; glow.stroke(S); } glow.restore();
  // (the quill, and the claw that holds it; and his impatient tail)
  const nx = t < 1.35 ? lerp(150, 575, seg(t, 0.25, 1.4)) : t < 2.05 ? 130 + 440 * ((t * 3.1) % 1) : t < 2.2 ? lerp(600, SX - 60, io(seg(t, 2.05, 2.2))) : pts.length ? pts[pts.length - 1][0] : 200, ny = t < 1.35 ? 320 + 16 * Math.sin(t * 31) : t < 2.05 ? 420 + 320 * seg(t, 1.35, 2.05) : t < 2.2 ? lerp(760, SY, seg(t, 2.05, 2.2)) : pts.length ? pts[pts.length - 1][1] : SY; const away = inn(seg(t, 3.0, 3.6)); mid.save(); mid.translate(nx + 500 * away, ny + 700 * away); mid.rotate(0.05 * Math.sin(t * 20)); mid.fillStyle = '#000';
  mid.fill(new Path2D('M 0 0 L 40 -66 L 52 -60 L 12 -2 Z')); mid.save(); mid.translate(46, -62); mid.rotate(0.55); mid.fill(new Path2D('M -5 6 C -50 -90 -46 -210 26 -330 C 30 -300 40 -290 50 -300 C 74 -210 66 -90 5 6 Z')); mid.restore(); limb(mid, 740, 1420, -PI / 2 - 0.47, 1580, 300, 74, 0.06); mid.beginPath(); mid.ellipse(60, -8, 52, 38, 0.7, 0, 7); mid.fill(); for (let i = 0; i < 4; i++) { const [ex, ey, ea] = limb(mid, 64 + i * 12, -34 + i * 24, PI + 0.5 - 0.12 * i, 44, 26, 18, -0.7); limb(mid, ex, ey, ea, 44, 17, 1, -0.9); } mid.restore();
  nearRaw.fillStyle = '#000'; return 6;
}
/** One of the host on the wing. */
export function imp(c, x, y, s, t, k, flip, eyes = 1) { const f = Math.sin(t * 13 + k); const m = drawPuppet(c, RIGS.imp, { x, y: y - 10 * s * f, scale: s, flip, rot: 0.2 * Math.sin(t * 2.1 + k), parts: { wingL: { rot: 0.62 * f - 0.15 }, wingR: { rot: -0.62 * f + 0.15 } } }, t); for (const e of RIGS.imp.eyes) { const [ex, ey] = at(m.body ?? m.wingL, e); if (m.body) ember(glow, ex, ey, 9 * s * 1.4, SULPH, eyes, 1.3); } return m; }
export function hell(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.volcano, uTexB: tex.forge, uMix: 0.35, uCam: cam, uPat: 0, uCell: 76, uK: [1.7, 0.42], uWarp: 170, uLead: 2.4, uSat: 1.4, uTint: [1.2, 0.72, 0.42], uPal0: [0.8, 0.1, 0.03], uPal1: [1, 0.42, 0.04], uPal2: [0.98, 0.76, 0.12], uPal3: [0.4, 0.03, 0.06], uPalMix: 0.74, uLight: L, uLightR: 330, uLightI: 1.2 * breath(t * 1.6), uLightCol: [1, 0.56, 0.2], uAmb: 0.24 }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.7, uShaft: 0.8, uWK: 3, uW: 0.75, uWCol: HOT, uWind: [0.8, -1.4], uFarTint: [0.2, 0.035, 0.02] }); camAll(cam);
}
/** The host over the keep; then what they serve. */
export function host(t, G, A) {
  const opened = back(seg(t, 7.5, 8.0)), near1 = io(seg(t, 6.2, 8.0)); const lift = io(seg(t, 9.9, 10.5)), br = inn(seg(t, 10.7, 10.92)), rest = io(seg(t, 11.7, 12.5)), aft = t - 10.92, sh = jolt(t, 10.92, 1, 2.6); const L = [380, lerp(760, 430, near1)], cam = [360, 640, lerp(1.0, 1.0, near1) + 0.07 * io(seg(t, 11.3, 14.5))];
  hell(t, G, A, cam, L, { uLightI: (1.2 + 1.2 * sh) * breath(t * 1.6), uRipple: aft > 0 ? [520, 640, 1100 * aft, 1.2 * Math.exp(-2 * aft)] : t > 7.6 && t < 9 ? [360, 560, 900 * (t - 7.6), 0.9 * Math.exp(-2 * (t - 7.6))] : [0, 0, 0, 0] });
  // (peaks of slag; the keep, very small)
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-200, 1400); for (let x = -200; x <= 920; x += 12) far.lineTo(x, 1010 - 190 * Math.pow(Math.abs(Math.sin(x * 0.0066 + 0.4)), 1.8) - 22 * Math.abs(Math.sin(x * 0.041))); far.lineTo(920, 1400); far.fill();
  const G2 = (x) => groundY(x, 1092, 18, 6); if (t < 8.4) { const q = 1 - near1, w = img.keep.width * lerp(0.46, 0.62, q), h = img.keep.height * lerp(0.46, 0.62, q); mid.drawImage(img.keep, 360 - w / 2, G2(360) - h * 0.8 + 560 * inn(seg(t, 6.4, 7.6)), w, h); }
  // (a wheel of them, near and far)
  for (let i = 0; i < 15; i++) { const deep = i % 3, a = t * (0.9 + 0.16 * deep) * (i % 2 ? 1 : 1) + i * 0.84, R = 150 + 60 * deep + 230 * near1, x = 360 + Math.cos(a) * (R + 90), y = lerp(560, 520, near1) + Math.sin(a) * R * (0.62 + 0.25 * near1) + 30 * Math.sin(t * 2 + i), s = [0.2, 0.28, 0.4][deep] * (0.85 + 0.25 * Math.sin(a)); if (t > 4.3 + 0.05 * i) imp(deep === 2 && i % 2 ? mid : far, x, y + 200 * s, s, t, i * 1.7, Math.sin(a) < 0, deep === 2 ? 0.9 : 0.6); }
  // (he: shut in his wings, then not)
  const up = out(seg(t, 6.2, 7.3)); if (up > 0) { const fold = 1 - opened, flap = 0.08 * Math.sin(t * 2.2), Y = 1100 + 1000 * (1 - up); const talk = t > 8.3 && t < 10.3 ? 0.03 * Math.sin(t * 21) : 0; const m = drawPuppet(mid, RIGS.lord, { x: 330 + 12 * br * (1 - rest), y: Y, scale: 0.56, rot: -0.03 * lift * (1 - br) + 0.05 * br * (1 - rest), parts: { wingL: { rot: flap - 0.12 * opened - 0.2 * lift + 0.25 * sh + 0.1 * fold, sx: lerp(-1.08, 1.12, opened), dx: 30 * fold }, wingR: { rot: -flap + 0.12 * opened + 0.2 * lift - 0.25 * sh - 0.1 * fold, sx: lerp(-1.08, 1.12, opened), dx: -30 * fold }, head: { rot: 0.24 * fold + 0.04 * Math.sin(t * 1.3) + talk - 0.1 * lift * (1 - br) + 0.1 * br * (1 - rest) }, sword: { rot: 0.05 * Math.sin(t * 1.7) + 0.5 * fold - 1.95 * lift * (1 - br) - 0.78 * br * (1 - rest) - 0.1 * rest }, deed: { rot: 0.05 * Math.sin(t * 2.3) + 0.5 * fold - 0.42 * lift } } }, t); hideBehindMid();
    const e = at(m.head, [596, 172]); ember(glow, e[0], e[1], 11 * (1 + sh), SULPH, seg(t, 7.3, 7.6), 1.6);
    // (the sword's fire; the deed's seal, alight, and the line he signed for us)
    const k = seg(t, 7.9, 8.4); for (let i = 0; i < 34; i++) { const q = i / 33, p = at(m.sword, [lerp(392, 742, q), lerp(790, 1345, q)]); ember(glow, p[0] + 5 * Math.sin(t * 17 + i * 2), p[1] - 7 * rnd(i) - 6 * Math.abs(Math.sin(t * 11 + i)), lerp(26, 13, q) * k * (1 + 0.6 * sh), HOT, 0.4, 1); if (i % 2) ember(glow, p[0], p[1], 9 * k, [1, 0.9, 0.6], 0.6, 0.8); } const sl = at(m.deed, [838, 648]); ember(glow, sl[0], sl[1], 15 * k * (1 + 0.2 * Math.sin(t * 6)), [1, 0.2, 0.06], 1, 1); ember(glow, sl[0], sl[1], 60 * k, HOT, 0.35, 1); }
  mid.fillStyle = '#000'; ground(mid, 1092, 18, 6);
  // (the ground takes light in a line from the blow)
  if (aft > 0) for (let i = 0; i < 9; i++) { const k = back(seg(t, 10.95 + 0.05 * i, 11.25 + 0.05 * i)), X = [470, 540, 400, 610, 330, 680, 250, 170, 90][i], [sx, sy] = toScreen(cam, [X, G2(X) + 4]); if (k > 0) fire(glow, sx, sy, (110 + 70 * rnd(i) + 110 * sh) * k, t, i, HOT); }
  if (t > 11.4) for (let i = 0; i < 5; i++) { const k = back(seg(t, 11.4 + 0.12 * i, 11.8 + 0.12 * i)), x = [48, 150, 590, 672, 520][i]; imp(mid, x, 1096 + 160 * (1 - k), 0.3 + 0.05 * (i % 2), t, i * 2.1, x > 360, k); }
  return 9;
}
export function before(t, P) {
  const k = jolt(t, 3.2, 6, 5) + (t > 3.3 && t < 4.3 ? 3 : 0) + jolt(t, 7.6, 12, 5) + jolt(t, 10.92, 24, 4); P.uKick = [k * Math.sin(t * 71) * 0.7, k * Math.cos(t * 59)]; P.uFadeCol = [1, 0.46, 0.08]; P.uFade = t > 3.7 && t < 5 ? seg(t, 3.85, 4.28) * (1 - out(seg(t, 4.32, 4.95))) : 0;
}
