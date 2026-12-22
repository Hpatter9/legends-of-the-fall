// INTRO-SHADOW: the film, a frame at a time. The legend of the last keep as a shadow play: black paper puppets before a wall of
// stained glass, lit from behind by a light that moves. `FILM.frame(t)` draws the frame at t seconds (nothing reads a clock) and
// hands it back as a PNG; render.mjs steps it. The glass and the light are gl.js, the puppets puppet.js; this file is the play.

import { makeGL } from './gl.js';
import { RIGS, buildRig, drawPuppet, at, drawFrame, ravenSide, ravenFront } from './puppet.js';

const W = 720, H = 1280, FPS = 30;
// (each scene's first second; the scenes turn into one another inside the picture, so these are where the play's weight shifts)
export const T = { flame: 0, armies: 4.6, lords: 10.4, king: 16.4, lands: 22.5, ridge: 29.17, title: 32.5, end: 36.5 };

const sat = (x) => Math.min(1, Math.max(0, x));
const lerp = (a, b, k) => a + (b - a) * k;
const seg = (u, a, b) => sat((u - a) / (b - a));
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const out = (x) => 1 - Math.pow(1 - x, 3);
const inn = (x) => x * x * x;
const back = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/** Firelight: it breathes, slowly, and never strobes. */
const breath = (t, k = 0) => 1 + 0.06 * Math.sin(t * 1.7 + k) + 0.035 * Math.sin(t * 2.9 + k * 2.3) + 0.018 * Math.sin(t * 4.3 + k * 0.7);

const layer = () => { const c = new OffscreenCanvas(W, H); return c.getContext('2d'); };
const over = layer(), back2 = layer();
const far = layer(), mid = layer(), nearRaw = layer(), near = layer(), glow = layer(), wordsUp = layer();
const img = {}, tex = {};
let glx;

const camSet = (ctx, cam, par = 1) => { const z = cam[2]; ctx.setTransform(z, 0, 0, z, W / 2 - (360 + (cam[0] - 360) * par) * z, H / 2 - (640 + (cam[1] - 640) * par) * z); };
const toScreen = (cam, [x, y]) => [(x - cam[0]) * cam[2] + W / 2, (y - cam[1]) * cam[2] + H / 2];

// ---- small paper pieces -------------------------------------------------------------------------------------------------

/** Rolling ground: black from a wavering line down to `floor`. */
function ground(ctx, y0, amp, seed, floor = 1500, x0 = -400, x1 = 1120, bump = null) {
  ctx.beginPath(); ctx.moveTo(x0, floor);
  for (let x = x0; x <= x1; x += 8) {
    let y = y0 + amp * (Math.sin(x * 0.006 + seed) * 0.6 + Math.sin(x * 0.017 + seed * 2.1) * 0.3 + Math.sin(x * 0.041 + seed * 3.3) * 0.1);
    if (bump) y -= bump(x);
    ctx.lineTo(x, y);
  }
  ctx.lineTo(x1, floor); ctx.closePath(); ctx.fill();
}
const groundY = (x, y0, amp, seed) => y0 + amp * (Math.sin(x * 0.006 + seed) * 0.6 + Math.sin(x * 0.017 + seed * 2.1) * 0.3 + Math.sin(x * 0.041 + seed * 3.3) * 0.1);

/** A burning slit: an eye, a jewel, a seal. Drawn on the glow plane. */
function ember(x, y, r, col, k = 1, wide = 1.5) {
  if (k <= 0) return;
  glow.save(); glow.globalCompositeOperation = 'lighter'; glow.translate(x, y); glow.scale(wide, 1);
  const g = glow.createRadialGradient(0, 0, 0, 0, 0, r);
  const c = (a, w) => `rgba(${Math.round(255 * lerp(col[0], 1, w))},${Math.round(255 * lerp(col[1], 1, w))},${Math.round(255 * lerp(col[2], 1, w))},${a * Math.min(1, k)})`;
  g.addColorStop(0, c(1, 0.75)); g.addColorStop(0.35, c(0.95, 0.15)); g.addColorStop(1, c(0, 0));
  glow.fillStyle = g; glow.beginPath(); glow.arc(0, 0, r, 0, 7); glow.fill(); glow.restore();
}

/** A ragged black edge crossing the frame (a cloak's hem, a wing's feathers): everything behind the edge is black. `s` 0 to 1
 *  takes it from off one side to past the other; `ang` is the way it travels. */
function sweep(ctx, s, ang, seed, t, tooth = 260, n = 9, round = false) {
  const dx = Math.cos(ang), dy = Math.sin(ang), vx = -dy, vy = dx; const R = 900;
  const pos = lerp(-R - tooth, R + 40, s);
  ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = '#000'; ctx.beginPath();
  const P = (a, b) => [360 + vx * a + dx * b, 640 + vy * a + dy * b];
  ctx.moveTo(...P(-R, -3000)); ctx.lineTo(...P(-R, pos));
  for (let i = 0; i < n; i++) {
    const a0 = lerp(-R, R, i / n), a1 = lerp(-R, R, (i + 1) / n);
    const len = tooth * (0.45 + 0.55 * rnd(seed + i)) * (0.86 + 0.14 * Math.sin(t * 5 + i * 1.7));
    const sway = 26 * Math.sin(t * 3.1 + i);
    if (round) { ctx.quadraticCurveTo(...P(lerp(a0, a1, 0.15) + sway, pos + len * 1.05), ...P(lerp(a0, a1, 0.62) + sway, pos + len)); ctx.quadraticCurveTo(...P(lerp(a0, a1, 0.9), pos + len * 0.6), ...P(a1, pos)); }
    else { ctx.lineTo(...P(lerp(a0, a1, 0.3) + sway, pos + len * 0.55)); ctx.lineTo(...P(lerp(a0, a1, 0.5) + sway, pos + len)); ctx.lineTo(...P(lerp(a0, a1, 0.66) + sway * 0.5, pos + len * 0.4)); ctx.lineTo(...P(a1, pos)); }
  }
  ctx.lineTo(...P(R, -3000)); ctx.closePath(); ctx.fill(); ctx.restore();
}

/** Words lit one letter after another (`k` 0 to 1), centred on x. `mode` 'cut' cuts them out of the paper already drawn, so the
 *  glass shows through; 'glow' sets them burning on the glow plane; 'ink' paints them black (on a band of pale glass). */
function words(ctx, str, x, y, px, k, mode, o = {}) {
  ctx.save(); ctx.font = `${o.style ?? ''} ${o.weight ?? 400} ${px}px '${o.font ?? 'IM Fell English'}'`; ctx.textBaseline = 'alphabetic';
  ctx.letterSpacing = `${o.space ?? 1}px`;
  const total = ctx.measureText(str).width; let cx = x - total / 2; const n = str.length;
  if (mode === 'cut') ctx.globalCompositeOperation = 'destination-out';
  if (mode === 'glow') ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const a = sat(k * (n + 4) - i); const w = ctx.measureText(str[i]).width;
    if (a > 0 && str[i] !== ' ') {
      ctx.globalAlpha = a * (o.alpha ?? 1);
      ctx.fillStyle = mode === 'glow' ? (o.col ?? '#ffb040') : '#000';
      ctx.fillText(str[i], cx, y + (1 - a) * (o.drop ?? 0));
    }
    cx += w;
  }
  ctx.restore();
}

/** The pointed window's outline (the shader's own shape), its base's middle at the origin, y up the page. */
function lancetPath(ctx, hw, h) {
  const spring = h - 1.732 * hw; ctx.beginPath(); ctx.moveTo(-hw, 0); ctx.lineTo(-hw, -spring);
  ctx.arc(hw, -spring, 2 * hw, Math.PI, Math.PI + Math.PI / 3); ctx.arc(-hw, -spring, 2 * hw, -Math.PI / 3, 0); ctx.lineTo(hw, 0); ctx.closePath();
}

// ---- the realm's stage (the flame, the armies and the warlords all play on it) ---------------------------------------------

const crag = (x) => { const d = Math.abs(x - 358); return d > 150 ? 0 : 190 * Math.pow(sat((150 - d) / 54), 0.62) + 8 * Math.sin(x * 0.21) * sat((150 - d) / 40) * sat((d - 92) / 14); };
const stageY = (x) => groundY(x, 1046, 20, 2.2) - crag(x);
/** The realm's ground with the keep small on its crag, as one piece of paper. */
function stage(ctx) {
  ctx.fillStyle = '#000'; ground(ctx, 1046, 20, 2.2, 1500, -400, 1120, crag);
  ctx.drawImage(img.keep, 0, 0, 1242, 830, 358 - 621 * 0.15, 858 - 830 * 0.15, 1242 * 0.15, 830 * 0.15);
}
const HOUSES = [[62, 1], [108, 0], [150, 2], [196, 0], [238, 1], [492, 0], [536, 1], [584, 3], [640, 0], [684, 1]];
/** The villages along the horizon: houses, a chapel, a mill whose sails turn; `fall` 0 to 1 brings each down in its turn. */
function villages(ctx, t, fall) {
  HOUSES.forEach(([x, kind], i) => {
    const f = 1 - 0.75 * io(sat(fall * 1.6 - (9 - i) * 0.07)); const y = stageY(x) + 4;
    ctx.save(); ctx.translate(x, y); ctx.scale(1, f); ctx.beginPath();
    if (kind === 0) { ctx.rect(-13, -16, 26, 16); ctx.moveTo(-17, -16); ctx.lineTo(0, -32); ctx.lineTo(17, -16); }
    else if (kind === 1) { ctx.rect(-10, -22, 20, 22); ctx.moveTo(-13, -22); ctx.lineTo(0, -40); ctx.lineTo(13, -22); ctx.rect(4, -44, 4, 12); }
    else if (kind === 2) { ctx.rect(-9, -30, 18, 30); ctx.moveTo(-11, -30); ctx.lineTo(0, -66); ctx.lineTo(11, -30); ctx.rect(-1, -74, 2, 10); ctx.rect(-4, -71, 8, 2); }
    else { ctx.moveTo(-11, 0); ctx.lineTo(-7, -40); ctx.lineTo(7, -40); ctx.lineTo(11, 0); }
    ctx.fill();
    if (kind === 3) { ctx.translate(0, -40); ctx.rotate(t * 0.9 * (1 - sat(fall * 3))); for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 2); ctx.fillRect(-1.5, 0, 3, 34); ctx.fillRect(1, 8, 8, 24); } }
    ctx.restore();
  });
  for (const [x, r] of [[30, 13], [88, 10], [172, 12], [218, 9], [470, 11], [514, 13], [562, 9], [612, 12], [664, 10], [705, 13]]) {
    const y = stageY(x) + 3; const f = 1 - 0.7 * io(sat(fall * 1.5 - (720 - x) / 1500));
    ctx.fillRect(x - 1.5, y - 16 * f, 3, 16 * f); ctx.beginPath(); ctx.arc(x, y - (16 + r * 0.7) * f, r * f, 0, 7); ctx.fill();
  }
}

/** A siege tower of lattice, rolling: the glass shows through its braces. */
function siegeTower(ctx, x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(0.014 * Math.sin(t * 2.6)); ctx.scale(s, s); ctx.lineWidth = 9; ctx.lineJoin = 'round'; ctx.strokeStyle = '#000';
  const w0 = 78, w1 = 54, hgt = 400;
  ctx.beginPath(); ctx.moveTo(-w0, -30); ctx.lineTo(-w1, -hgt); ctx.moveTo(w0, -30); ctx.lineTo(w1, -hgt); ctx.stroke();
  for (let k = 0; k < 4; k++) {
    const ya = -30 - (hgt - 30) * k / 4, yb = -30 - (hgt - 30) * (k + 1) / 4, wa = lerp(w0, w1, k / 4), wb = lerp(w0, w1, (k + 1) / 4);
    ctx.fillRect(-wa - 6, ya - 7, wa * 2 + 12, 14);
    ctx.beginPath(); ctx.moveTo(-wa, ya); ctx.lineTo(wb, yb); ctx.moveTo(wa, ya); ctx.lineTo(-wb, yb); ctx.lineWidth = 6; ctx.stroke();
  }
  ctx.fillRect(-w1 - 14, -hgt - 40, w1 * 2 + 28, 46);
  for (let k = 0; k < 5; k++) ctx.fillRect(-w1 - 14 + k * (w1 * 2 + 28 - 14) / 4, -hgt - 60, 14, 22);
  ctx.fillRect(-w1 - 14, -hgt - 4, -70, 9);
  ctx.fillRect(-3, -hgt - 150, 6, 100); ctx.beginPath(); ctx.moveTo(0, -hgt - 150);
  for (let j = 0; j <= 6; j++) ctx.lineTo(-j * 11, -hgt - 150 + 6 * Math.sin(t * 5 + j) * j / 6);
  for (let j = 6; j >= 0; j--) ctx.lineTo(-j * 11, -hgt - 118 - (j === 6 ? 14 : 0) + 6 * Math.sin(t * 5 + j + 0.6) * j / 6); ctx.fill();
  for (const wx of [-58, 58]) {
    ctx.save(); ctx.translate(wx, -26); ctx.rotate(-t * 2.2); ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.stroke();
    ctx.lineWidth = 5; for (let k = 0; k < 4; k++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-26, 0); ctx.lineTo(26, 0); ctx.stroke(); } ctx.restore();
  }
  ctx.restore();
}

/** A plume of smoke: narrow at its fire, curling as it climbs, thinning to nothing; two soft layers the glass shows through. */
function plume(ctx, x, y, age, t, k) {
  if (age <= 0 || age > 3.6) return; const hgt = 620 * out(sat(age / 2.4)), life = 1 - io(seg(age, 2.0, 3.6));
  const pt = (s) => [x - 60 * Math.pow(s, 1.7) + (10 + 26 * s) * Math.sin(s * 8.5 - t * 1.5 + k * 1.9) * s, y - hgt * s];
  const wd = (s) => 30 * (0.14 + Math.pow(s, 0.8)) * (1 - Math.pow(s, 3)) * (1 + 0.22 * Math.sin(s * 15 - t * 2 + k * 2));
  ctx.save(); ctx.filter = 'blur(3.5px)';
  for (const [wide, alpha] of [[1, 0.3 * life], [0.5, 0.32 * life]]) {
    ctx.globalAlpha = alpha; ctx.beginPath(); ctx.moveTo(x, y);
    for (let j = 1; j <= 34; j++) { const s2 = j / 34; const [px, py] = pt(s2); ctx.lineTo(px - wd(s2) * wide, py); }
    for (let j = 34; j >= 1; j--) { const s2 = j / 34; const [px, py] = pt(s2); ctx.lineTo(px + wd(s2) * wide, py); }
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}

/** A banner on a pole, its cloth waving behind the march. */
function banner(ctx, x, y, hgt, t, k) {
  ctx.fillRect(x - 2.5, y - hgt, 5, hgt); ctx.beginPath(); ctx.moveTo(x, y - hgt);
  for (let j = 0; j <= 7; j++) ctx.lineTo(x + j * 9, y - hgt + 7 * Math.sin(t * 6 + j * 0.9 + k) * j / 7);
  for (let j = 7; j >= 0; j--) ctx.lineTo(x + j * 9, y - hgt + 46 - (j === 7 ? 16 : j === 6 ? 4 : 0) + 7 * Math.sin(t * 6 + j * 0.9 + k + 0.5) * j / 7);
  ctx.fill();
}

// (the armies in the ranks: each one's strip, frames, size, where its feet are in the frame, its pace, and how wide its outline is
// on the stage. All stand lower than the keep's rock, so the march goes behind the rock and the towers are always clear above it)
const KINDS = () => [[img.skeleton, 7, 0.47, 0.98, 10, 56], [img.brute, 5, 0.5, 0.98, 7, 178], [img.wolf, 11, 0.62, 0.98, 12, 212], [img.golem, 8, 0.44, 0.98, 7, 180], [img.mino, 12, 0.64, 0.91, 10, 214]];
// (the column: files of spearmen, and between them one great beast of another army at a time, with sky before and behind it; its
// tail, which passes under the warlords, is spearmen alone in short files, so the keep's own outline is clear beneath them; 6 is room; the golem, 3, reads as a lump and is not used)
const COLUMN = (() => { const seq = []; for (const [k, n] of [[0, 4], [4, 1], [0, 3], [5, 1], [2, 1], [0, 4], [1, 1], [0, 3], [6, 1], [0, 3], [6, 1], [0, 4], [6, 1], [0, 3], [6, 1], [0, 4], [6, 1], [0, 3]]) for (let j = 0; j < n; j++) seq.push(k); return seq; })();
const GAP = 34, PACE = 215;
/** The host, marching right to left along the horizon and behind the keep's rock: spearmen, beasts, a siege tower (5); its
 *  banners dip as they go behind the rock. And the
 *  nearest heads large and soft at the frame's foot. */
function army(t) {
  const a = t - T.armies; if (a < 0.5) return;
  mid.fillStyle = '#000'; nearRaw.fillStyle = '#000';
  const flat = (x) => groundY(x, 1046, 20, 2.2) + 7;
  const kinds = KINDS(); let edge = 730 - PACE * (a - 0.7), prev = 0;
  COLUMN.forEach((kind, i) => {
    const room = kind === 5 ? 150 : kind === 6 ? 60 : kinds[kind][5];
    edge += kind === 0 && prev === 0 ? 4 : GAP; prev = kind;
    const cx = edge + room / 2; edge += room;
    if (kind === 6 || cx < -200 || cx > 920) return;
    // (taller than the rock, so it rolls by far behind the keep, in the haze)
    if (kind === 5) { far.fillStyle = '#000'; siegeTower(far, cx, flat(cx) - 16, 0.62, t); return; }
    const [strip, n, sc, ft, pace] = kinds[kind];
    drawFrame(mid, strip, n, a * pace + i * 3.1, cx, flat(cx), sc, true, ft);
    if (kind === 0 && COLUMN[i - 1] === 0 && COLUMN[i + 1] !== 0) banner(mid, cx + 14, flat(cx) - 30, lerp(118, 215, io(seg(Math.abs(cx + 40 - 358), 130, 215))), t, i);
  });
  for (let i = 0; i < 5; i++) {
    const x = 900 + i * 210 + 60 * rnd(i + 11) - 430 * (a - 1.2); if (x < -260 || x > 1000) continue;
    drawFrame(nearRaw, img.orc, 5, a * 7 + i * 1.7, x, 1790 + 10 * Math.sin(a * 7 + i), 2.5, true, 0.9);
    nearRaw.save(); nearRaw.translate(x + 50, 1420); nearRaw.rotate(-0.12 + 0.03 * Math.sin(a * 7 + i)); nearRaw.fillRect(-5, -330, 10, 420);
    nearRaw.beginPath(); nearRaw.moveTo(-15, -330); nearRaw.lineTo(0, -400); nearRaw.lineTo(15, -330); nearRaw.fill(); nearRaw.restore();
  }
}

/** The host halted round the keep: its spears and banners, near and soft, at the frame's feet; `up` 0 to 1 raises them. */
function nearSpears(u, up) {
  nearRaw.fillStyle = '#000';
  for (let i = 0; i < 9; i++) {
    const left = i % 2 === 0; const bx = left ? 70 + rnd(i) * 95 : 650 - rnd(i) * 95; const sw = 0.03 * Math.sin(u * 1.1 + i * 2.1) + (left ? 0.05 : -0.05);
    nearRaw.save(); nearRaw.translate(bx, 1300 + 460 * (1 - out(sat(up * 1.5 - rnd(i + 40) * 0.5)))); nearRaw.rotate(sw); const top = -230 - rnd(i + 20) * 130;
    nearRaw.fillRect(-4, top, 8, 400); nearRaw.beginPath(); nearRaw.moveTo(-13, top); nearRaw.lineTo(0, top - 58); nearRaw.lineTo(13, top); nearRaw.fill();
    if (i % 4 === 1) { nearRaw.beginPath(); nearRaw.moveTo(0, top + 20); for (let j = 0; j <= 8; j++) nearRaw.lineTo((left ? 1 : -1) * j * 14, top + 20 + 10 * Math.sin(u * 2.2 + j * 0.8) * j / 8);
      for (let j = 8; j >= 0; j--) nearRaw.lineTo((left ? 1 : -1) * j * 14, top + 95 - (j === 8 ? 26 : 0) + 10 * Math.sin(u * 2.2 + j * 0.8 + 0.5) * j / 8); nearRaw.fill(); }
    nearRaw.restore();
  }
}

/** The legend's lines: [words, y, first letter, how long it writes, begins to leave, gone, colour]. Each is set on the screen, on a
 *  plane of its own over everything else (gl.js, `uWords`), and by the film's clock rather than a scene's: always the same place
 *  and size, whatever the camera, the paper near the eye or the next scene does. */
const LEGEND = [
  ['Once, the realm was whole.', 1200, 1.5, 0.9, 4.5, 4.95, '#ffb65c'],
  ['Then the nine armies came.', 1200, T.armies + 0.8, 0.9, T.lords + 0.3, T.lords + 0.75, '#ff7a2e'],
  ['One keep still stood.', 1200, T.lords + 1.0, 0.9, T.king - 0.55, T.king - 0.1, '#ff7a2e'],
  ['Its old king sent', 1010, T.king + 1.9, 0.9, T.king + 4.95, T.king + 5.2, '#ffad42'],
  ['one last plea\u2026', 1064, T.king + 2.8, 0.9, T.king + 4.95, T.king + 5.2, '#ffad42'],
  ['\u2026to every land.', 1200, T.lands + 0.35, 0.9, T.lands + 2.78, T.lands + 3.23, '#ffd9a0'],
  ['And legends answered.', 1200, T.ridge + 0.9, 0.9, T.title - 0.75, T.title - 0.3, '#ffcf6e'],
];
function legend(t) {
  for (const [str, y, t0, dur, t1, t2, col] of LEGEND) {
    const k = seg(t, t0, t0 + dur), a = 1 - seg(t, t1, t2); if (k <= 0 || a <= 0) continue;
    words(wordsUp, str, 360, y, 42, k, 'glow', { space: 1.5, col, alpha: a });
  }
}

function flame(t, G, C) {
  const u = t - T.flame; const z = lerp(1.55, 1, io(seg(u, 0.2, 4.6))); const cam = [360, lerp(760, 622, io(seg(u, 0.2, 4.6))), z];
  const lit = out(seg(u, 0.02, 0.6)); const L = [360 + 50 * Math.sin(u * 0.34), 700 - 12 * u - 3 * Math.sin(t * 2.1)];
  Object.assign(G, { uTexA: tex.plains, uTexB: tex.volcano, uMix: 0, uCam: cam, uSat: 1.55, uAmb: 0.3 * seg(u, 0.8, 3.0),
    uLight: L, uLightR: 520, uLightI: 1.5 * lit * breath(t), uLightCol: [1.0, 0.82, 0.55], uReveal: [360, 700, 1700 * (0.45 * out(seg(u, 0.04, 1.4)) + 0.55 * io(seg(u, 1.0, 3.9))) + 30 * sat(u * 20) - 20] });
  const lk = seg(u, 0.5, 2.2);
  Object.assign(C, { uLightS: toScreen(cam, L), uHaze: 0.5 * lk, uShaft: 0.7, uFarTint: [0.03 * lk, 0.07 * lk, 0.09 * lk] });
  camSet(far, cam); camSet(mid, cam); camSet(nearRaw, cam);
  far.fillStyle = '#000'; ground(far, 1000, 46, 9.1); stage(mid); villages(mid, t, 0);
  // (birds over a land at peace)
  mid.fillStyle = '#000'; for (let i = 0; i < 7; i++) { const bx = -260 + 190 * u - i * 46 - 30 * rnd(i), by = 430 + 26 * (i % 3) + 50 * rnd(i + 2) - 22 * u + 14 * Math.sin(u * 1.6 + i); ravenSide(mid, bx, by, 0.34 + 0.09 * rnd(i + 4), -0.1 + 0.06 * Math.sin(u * 1.3 + i), u * 10 + i * 2); }
  // (the flame itself, as it catches)
  const [fx, fy] = toScreen(cam, L); const fk = out(seg(u, 0.0, 0.3)) * (1 - 0.75 * seg(u, 1.2, 2.8));
  ember(fx, fy - 10 * z, 34 * z * fk * breath(t * 1.3, 1), [1.0, 0.62, 0.2], fk, 0.62); ember(fx, fy, 13 * z * fk, [1, 0.95, 0.75], fk, 0.7);
  // (a branch near the eye, soft)
  nearRaw.fillStyle = '#000'; nearRaw.save(); nearRaw.translate(-30, 250); nearRaw.rotate(0.02 * Math.sin(u * 0.9));
  nearRaw.lineWidth = 16; nearRaw.strokeStyle = '#000'; nearRaw.lineCap = 'round'; nearRaw.beginPath(); nearRaw.moveTo(-40, -120); nearRaw.quadraticCurveTo(120, -40, 250, 30); nearRaw.stroke();
  for (let i = 0; i < 16; i++) { const k = i / 15; nearRaw.beginPath(); nearRaw.ellipse(k * 250 + 20 * rnd(i), -100 + k * 130 + (i % 2 ? 46 : -30) + 8 * Math.sin(u * 1.4 + i), 34, 15, 0.5 + rnd(i) + 0.08 * Math.sin(u * 1.2 + i), 0, 7); nearRaw.fill(); }
  nearRaw.restore();
  return 8;
}

function armies(t, G, C) {
  const u = t - T.armies; const cam = [360, lerp(622, 640, io(seg(u, 0, 2))), 1];
  const burn = seg(u, 0.0, 2.4); const L = [lerp(410, 360, io(burn)), lerp(645, 850, io(burn))];
  Object.assign(G, { uTexA: tex.plains, uTexB: tex.volcano, uMix: seg(u, 0.1, 2.8), uCam: cam, uSat: lerp(1.55, 1.3, burn), uAmb: lerp(0.3, 0.22, burn),
    uTint: [1, lerp(1, 0.56, burn), lerp(1, 0.42, burn)], uLight: L, uLightR: lerp(520, 620, burn), uLightI: lerp(1.5, 1.55, burn) * breath(t),
    uLightCol: [1.0, lerp(0.82, 0.5, burn), lerp(0.55, 0.22, burn)], uDark: [0, -1, lerp(240, -470, io(seg(u, 0.9, 5.8))), 0.3] });
  Object.assign(C, { uLightS: toScreen(cam, L), uHaze: 0.5, uShaft: 0.72, uFarTint: [lerp(0.03, 0.17, burn), lerp(0.07, 0.03, burn), lerp(0.09, 0.03, burn)] });
  camSet(far, cam); camSet(mid, cam); camSet(nearRaw, cam);
  far.fillStyle = '#000'; ground(far, 1000, 46, 9.1);
  // (the villages burn: a flame on each, right to left, and its smoke climbing and leaning on the wind)
  mid.fillStyle = '#000';
  HOUSES.forEach(([x], i) => {
    const s0 = 0.1 + (9 - i) * 0.13; const fk = seg(u, s0, s0 + 0.3) * (1 - seg(u, s0 + 1.6, s0 + 2.6)); const y = stageY(x) - 14;
    ember(x, y - 8 * breath(t * 1.5, i), 15 * fk * breath(t * 1.6, i * 3), [1.0, 0.45, 0.08], fk, 0.75);
    if ([0, 2, 4, 7, 9].includes(i)) plume(mid, x, y, u - s0 - 0.1, t, i);
    // (embers drifting up from it)
    for (let k = 0; k < 4; k++) { const e = ((u - s0) * 0.45 + k * 0.27 + rnd(i * 5 + k)) % 1; if (u > s0 && fk > 0) ember(x - 30 * e + 14 * Math.sin(e * 9 + k + i), y - 240 * e, 3.2 * (1 - e), [1.0, 0.55, 0.15], fk * (1 - e), 1); }
  });
  army(t);
  stage(mid); villages(mid, t, seg(u, 0.5, 3.4));
  nearSpears(u, seg(u, 4.6, 5.8));
  return 8;
}

// ---- the lands ---------------------------------------------------------------------------------------------------------------

const BEAT = 60 / 108, PANE = 3 * BEAT;
function pine(ctx, x, y, h) {
  ctx.beginPath(); ctx.moveTo(x, y - h);
  for (let k = 1; k <= 5; k++) { const w = h * 0.07 * k + 8, yy = y - h + h * 0.19 * k; ctx.lineTo(x + w, yy); ctx.lineTo(x + w * 0.45, yy - h * 0.035); }
  ctx.lineTo(x + 6, y - h * 0.04); ctx.lineTo(x + 6, y + 40); ctx.lineTo(x - 6, y + 40); ctx.lineTo(x - 6, y - h * 0.04);
  for (let k = 5; k >= 1; k--) { const w = h * 0.07 * k + 8, yy = y - h + h * 0.19 * k; ctx.lineTo(x - w * 0.45, yy - h * 0.035); ctx.lineTo(x - w, yy); }
  ctx.closePath(); ctx.fill();
}
function palm(ctx, x, y, h, t, lean) {
  ctx.save(); ctx.translate(x, y); ctx.lineWidth = 13; ctx.strokeStyle = '#000'; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 30); ctx.quadraticCurveTo(lean * 0.2, -h * 0.5, lean, -h); ctx.stroke(); ctx.translate(lean, -h);
  for (let k = 0; k < 7; k++) { const a = -Math.PI + (k + 0.5) * Math.PI / 7 + 0.04 * Math.sin(t * 1.5 + k); const len = 120 + 20 * (k % 2);
    ctx.save(); ctx.rotate(a); ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(len * 0.5, -34, len, 24);
    for (let j = 5; j >= 1; j--) { ctx.lineTo(len * j / 6 + 6, 24 * j / 6 - 34 * Math.sin(j / 6 * Math.PI) * 0.5 + 16); ctx.lineTo(len * (j - 0.5) / 6, 24 * (j - 0.5) / 6 - 34 * Math.sin((j - 0.5) / 6 * Math.PI) * 0.6 + 2); }
    ctx.closePath(); ctx.fill(); ctx.restore(); }
  ctx.restore();
}
const LANDS = [
  { tex: 'snow', tint: [0.78, 0.95, 1.2], col: [0.8, 0.92, 1.0], hero: 'harpooner', x: 330, flip: false, lift: 'harpoon', slit: ['harpoon', [140, 42], [0.7, 0.9, 1.0], 13] },
  { tex: 'desert', tint: [1.1, 0.9, 0.72], col: [1.0, 0.78, 0.42], hero: 'wizard', x: 372, flip: true, lift: 'staff', slit: ['staff', [72, 58], [1.0, 0.5, 0.12], 17] },
  { tex: 'forest', tint: [0.8, 1.12, 0.7], col: [0.85, 1.0, 0.55], hero: 'archer', x: 350, flip: false, lift: 'arm', slit: ['head', [262, 62], [1.0, 0.84, 0.35], 9] },
  { tex: 'oasis', tint: [0.45, 0.95, 1.25], col: [0.6, 0.95, 1.0], hero: 'reaver', x: 380, flip: false, lift: 'anchor', slit: ['head', [318, 60], [0.4, 0.95, 0.9], 0] },
];
/** A hero's pose by `c`, how far crouched (1) to risen (0, past it as it settles), `look` its head, `lift` its weapon (0 to 1). */
function heroPose(name, x, y, scale, flip, c, look, lift0, t, k = 0, amp = 1) {
  const lift = lift0 * amp;
  const parts = { head: { rot: look } };
  if (name === 'harpooner') parts.harpoon = { rot: -0.1 * lift + 0.01 * Math.sin(t * 1.3 + k), dy: -95 * lift };
  if (name === 'wizard') { parts.staff = { rot: 0.42 * lift + 0.015 * Math.sin(t * 1.4 + k), dy: -30 * lift }; parts.arm = { rot: -0.5 * (1 - lift) * 0 + 0.35 * c + 0.03 * Math.sin(t * 1.7) }; parts.robe = { wave: 1 + 2 * Math.abs(c) }; }
  if (name === 'archer') { parts.arm = { rot: 0.5 * c - 0.2 * lift }; parts.hair = { wave: 1 + 2.5 * Math.abs(c), rot: 0.25 * c }; }
  if (name === 'reaver') parts.anchor = { rot: 0.12 * c - 0.06 * lift + 0.008 * Math.sin(t * 1.2 + k), dy: -40 * lift };
  if (name === 'banneret') parts.flag = { dy: -40 * lift, rot: -0.05 * lift, wave: 1 + 0.8 * lift };
  return { x: x + (flip ? 1 : -1) * 40 * c, y: y + 250 * scale * c / 0.72, scale, flip, rot: (flip ? -1 : 1) * 0.2 * c, sy: 1 - 0.13 * c + 0.006 * Math.sin(t * 1.5 + k), parts };
}

function lands(t, G, C) {
  const u = t - T.lands; const n = Math.min(3, Math.floor(u / PANE)); const v = u - n * PANE; const land = LANDS[n];
  const cam = [350 + 18 * v, 640, 1.04 - 0.015 * v];
  const L = [470, 380 + 8 * Math.sin(t * 0.9)];
  Object.assign(G, { uTexA: tex[land.tex], uMix: 0, uCam: cam, uCell: 52, uSat: 1.6, uTint: land.tint, uAmb: 0.34, uLight: L, uLightR: 560, uLightI: 1.4 * breath(t, n), uLightCol: land.col });
  Object.assign(C, { uLightS: toScreen(cam, L), uHaze: 0.6, uShaft: 0.9, uFarTint: [0.02 * land.tint[0], 0.03 * land.tint[1], 0.04 * land.tint[2]] });
  camSet(far, cam, 0.5); camSet(mid, cam); camSet(nearRaw, cam, 1.6);
  far.fillStyle = '#000'; mid.fillStyle = '#000'; nearRaw.fillStyle = '#000';
  const gy = (x) => groundY(x, 1030, 16, 3 + n * 1.7);
  if (n === 0) {
    far.beginPath(); far.moveTo(-100, 1300); for (let x = -100; x <= 840; x += 20) far.lineTo(x, 800 - 150 * Math.abs(Math.sin(x * 0.0072 + 1)) - 60 * Math.abs(Math.sin(x * 0.019)) - 30 * rnd(x)); far.lineTo(840, 1300); far.fill();
    for (const [x, h] of [[70, 380], [150, 250], [612, 300], [690, 430]]) pine(mid, x, gy(x) + 10, h);
    pine(nearRaw, -20, 1330, 760); pine(nearRaw, 790, 1360, 640);
  } else if (n === 1) {
    far.beginPath(); far.moveTo(-100, 1300); for (let x = -100; x <= 840; x += 12) far.lineTo(x, 880 - 70 * Math.sin(x * 0.006 + 2) - 40 * Math.sin(x * 0.013)); far.lineTo(840, 1300); far.fill();
    far.fillRect(120, 620, 22, 240); far.fillRect(180, 660, 22, 200); far.fillRect(108, 600, 108, 24); far.fillRect(240, 720, 20, 150);
    palm(mid, 640, gy(640), 430, t, -50); palm(mid, 95, gy(95), 300, t, 30);
    palm(nearRaw, 800, 1400, 900, t, -160);
  } else if (n === 2) {
    for (const [x, w] of [[200, 22], [520, 26], [660, 36]]) { far.fillRect(x - w / 2, -100, w, 1300); for (let k = 0; k < 5; k++) { far.beginPath(); far.arc(x + (rnd(x + k) - 0.5) * 220, 80 + 190 * rnd(x + k + 3), 90 + 40 * rnd(k), 0, 7); far.fill(); } }
    mid.beginPath(); mid.moveTo(-200, 1300); mid.lineTo(-200, -200); mid.lineTo(20, -200); mid.quadraticCurveTo(64, 500, 40, 900); mid.quadraticCurveTo(60, 1000, 140, gy(140) + 6); mid.lineTo(140, 1300); mid.fill();
    mid.lineWidth = 26; mid.strokeStyle = '#000'; mid.lineCap = 'round'; mid.beginPath(); mid.moveTo(30, 150); mid.quadraticCurveTo(330, 50, 640, 130 + 8 * Math.sin(t)); mid.stroke();
    for (let k = 0; k < 22; k++) { mid.beginPath(); mid.ellipse(80 + 27 * k + 20 * rnd(k), 120 + 60 * rnd(k + 5) + (k % 3) * 26 + 6 * Math.sin(t * 1.3 + k), 40, 17, rnd(k) * 3 + 0.06 * Math.sin(t * 1.1 + k), 0, 7); mid.fill(); }
    for (let k = 0; k < 9; k++) { const x = 480 + k * 30, y = gy(x) + 8; mid.save(); mid.translate(x, y); mid.rotate(-0.9 + k * 0.22 + 0.04 * Math.sin(t * 1.6 + k)); mid.beginPath(); mid.ellipse(0, -44, 9, 48, 0, 0, 7); mid.fill(); mid.restore(); }
  } else {
    const sx = 520 + 12 * v, sy = 905 + 8 * Math.sin(t * 1.4);
    far.save(); far.translate(sx, sy); far.rotate(0.03 * Math.sin(t * 1.4 + 1)); far.drawImage(img.ship, -210, -330, 420, 420); far.restore();
    far.beginPath(); far.moveTo(-100, 1300); for (let x = -100; x <= 840; x += 6) far.lineTo(x, 905 - 12 * Math.abs(Math.sin(x * 0.03 + t * 1.2))); far.lineTo(840, 1300); far.fill();
    mid.beginPath(); mid.moveTo(-100, 1300); for (let x = -100; x <= 840; x += 5) mid.lineTo(x, 985 - 22 * Math.abs(Math.sin(x * 0.021 - t * 1.5)) + 26 * Math.exp(-Math.pow((x - 380) / 170, 2)) * 0); mid.lineTo(840, 1300); mid.fill();
    mid.beginPath(); mid.moveTo(150, 1100); mid.quadraticCurveTo(230, 930, 380, 950); mid.quadraticCurveTo(540, 940, 600, 1100); mid.fill();
    nearRaw.beginPath(); nearRaw.moveTo(-100, 1400); for (let x = -100; x <= 900; x += 8) nearRaw.lineTo(x, 1215 - 46 * Math.abs(Math.sin(x * 0.011 + t * 1.8))); nearRaw.lineTo(900, 1400); nearRaw.fill();
  }
  ground(mid, 1030, 16, 3 + n * 1.7);
  // (the raven crosses; the hero looks up after it, and rises)
  const rx = -160 + 950 * (v / 1.05), ry = 250 - 50 * Math.sin(v * 2.6) + n * 12;
  ravenSide(mid, rx, ry, 0.95, -0.08 + 0.1 * Math.sin(v * 3), t * 15);
  const c = 1 - back(seg(v, 0.52, 0.98)); const dir = land.flip ? -1 : 1;
  const look = dir * (lerp(0.3, -0.3, io(seg(v, 0.1, 0.45))) * (1 - seg(v, 0.95, 1.35)));
  const lift = back(seg(v, 0.85, 1.22));
  const pose = heroPose(land.hero, land.x, gy(land.x) + 34, 0.74, land.flip, c, look, lift, t);
  const m = drawPuppet(mid, RIGS[land.hero], pose, t);
  if (land.slit[3]) { const [gx, gy2] = toScreen(cam, at(mid.getTransform().inverse().multiply(m[land.slit[0]]), land.slit[1])); ember(gx, gy2, land.slit[3] * (0.4 + 0.9 * lift) * breath(t * 1.3, n), land.slit[2], 0.3 + lift, 0.8); }
  return 9;
}

// ---- the ridge, and the title -------------------------------------------------------------------------------------------------

const FIVE = [['harpooner', 126, 0.235, false], ['archer', 238, 0.24, false], ['banneret', 362, 0.3, false], ['wizard', 492, 0.24, true], ['reaver', 598, 0.235, false]];
function ridge(t, G, C) {
  const u = t - T.ridge; const sun = [360, lerp(950, 520, io(seg(u, 0.0, 2.4)))];
  const zin = inn(seg(u, T.title - T.ridge - 0.42, T.title - T.ridge)); const z = Math.exp(lerp(0, Math.log(8), zin));
  const cam = [360, lerp(640 - 8 * u, sun[1], sat(zin * 1.6)), z];
  const day = seg(u, 0.2, 2.9);
  Object.assign(G, { uTexA: tex.desert, uTexB: tex.plains, uMix: 0, uCam: cam, uCell: 54, uSat: 1.6, uAmb: 0.16 + 0.26 * day, uLight: sun, uLightR: 520, uLightI: 1.7 * breath(t, 2),
    uLightCol: [1.0, 0.8, 0.46], uReveal: [sun[0], sun[1], 330 + 1100 * io(seg(u, 0.0, 2.6))], uRose: [sun[0], sun[1], 475, 1], uRoseI: 1 });
  Object.assign(C, { uLightS: toScreen(cam, sun), uHaze: 0.6, uShaft: 1.1, uFarTint: [0.05 + 0.08 * day, 0.03 + 0.03 * day, 0.03] });
  camSet(far, cam, 0.6); camSet(mid, cam); camSet(nearRaw, cam, 1.5);
  far.fillStyle = '#000'; ground(far, 870, 46, 8.2);
  mid.fillStyle = '#000';
  const crest = (x) => groundY(x, 935, 18, 4.4) - 34 * Math.exp(-Math.pow((x - 360) / 230, 2));
  const raiseAt = 3 * BEAT;
  FIVE.forEach(([name, x, s, flip], i) => {
    const order = Math.abs(i - 2); const up = back(seg(u, 0.12 + order * 0.16, 0.75 + order * 0.16));
    const lift = back(seg(u, raiseAt - 0.12, raiseAt + 0.16));
    // (on the beat: a dip, then every weapon up at once and held)
    const dip = Math.sin(seg(u, raiseAt - 0.3, raiseAt - 0.06) * Math.PI) * 0.09 - 0.07 * sat(lift);
    const pose = heroPose(name, x, crest(x) + 16 + 430 * s / 0.34 * (1 - up), s, flip, 0.25 * (1 - up) + dip, -0.14 * lift * (flip ? -1 : 1), lift, t, i, 2.3);
    const m = drawPuppet(mid, RIGS[name], pose, t);
    const land = LANDS.find((l) => l.hero === name);
    if (land && land.slit[3]) { const [gx, gy2] = toScreen(cam, at(mid.getTransform().inverse().multiply(m[land.slit[0]]), land.slit[1])); ember(gx, gy2, land.slit[3] * 0.6 * z * (0.3 + lift + 0.8 * Math.sin(seg(u, raiseAt, raiseAt + 0.5) * Math.PI)), land.slit[2], lift, 0.8); }
  });
  ground(mid, 935, 18, 4.4, 1600, -400, 1120, (x) => 34 * Math.exp(-Math.pow((x - 360) / 230, 2)));
  nearRaw.fillStyle = '#000';
  for (let i = 0; i < 26; i++) { const x = -40 + i * 32 + 14 * rnd(i); nearRaw.save(); nearRaw.translate(x, 1330); nearRaw.rotate(0.12 * Math.sin(t * 1.3 + i) + (rnd(i + 3) - 0.5) * 0.5); nearRaw.beginPath(); nearRaw.ellipse(0, -60 - 50 * rnd(i + 8), 5, 80, 0, 0, 7); nearRaw.fill(); nearRaw.restore(); }
  return 7;
}

const ROSE = [360, 352, 286];
function title(t, G, C) {
  const u = t - T.title; const zo = out(seg(u, 0.0, 1.7)); const z = Math.exp(lerp(Math.log(14.5), 0, zo));
  const cam = [360, lerp(ROSE[1], 640, io(seg(u, 0.05, 1.7))), z];
  const sun = [ROSE[0], ROSE[1]];
  Object.assign(G, { uTexA: tex.plains, uMix: 0, uCam: cam, uCell: 34, uLead: 1.6, uSat: 1.6, uAmb: 0.4, uLight: sun, uLightR: 420, uLightI: 1.7 * breath(t, 2), uLightCol: [1.0, 0.8, 0.46],
    uLight2: [360, 1020], uLight2R: 420, uLight2I: 0.9 * seg(u, 0.5, 1.8) * breath(t * 0.9, 4), uLight2Col: [1.0, 0.72, 0.36], uRose: [ROSE[0], ROSE[1], ROSE[2], 1], uRoseI: 1 });
  Object.assign(C, { uLightS: toScreen(cam, sun), uHaze: 0.55, uShaft: 0.85, uFarTint: [0.1, 0.05, 0.03] });
  camSet(mid, cam); mid.fillStyle = '#000';
  // (the window's stone: a ring round the rose, the arch)
  mid.lineWidth = 11; mid.strokeStyle = '#000'; mid.beginPath(); mid.arc(ROSE[0], ROSE[1], ROSE[2] + 4, 0, 7); mid.stroke();
  mid.lineWidth = 5; mid.beginPath(); mid.arc(ROSE[0], ROSE[1], ROSE[2] + 22, 0, 7); mid.stroke();
  mid.beginPath(); mid.rect(-2000, -2000, 4720, 5280); mid.moveTo(52, 1400); mid.lineTo(52, 470); mid.arc(668, 470, 616, Math.PI, Math.PI + Math.PI / 3); mid.arc(52, 470, 616, -Math.PI / 3, 0); mid.lineTo(668, 1400); mid.closePath(); mid.fill('evenodd');
  // (the keep before the rose, on its hill)
  const rise = back(seg(u, 0.25, 1.5)); const ky = 262 + 500 * (1 - rise);
  mid.drawImage(img.keep, 360 - 621 * 0.43, ky, 1242 * 0.43, 1320 * 0.43);
  ground(mid, 752 + 460 * (1 - rise), 14, 6.1, 1700, -400, 1120, (x) => 30 * Math.exp(-Math.pow((x - 360) / 260, 2)));
  for (let i = 0; i < 3; i++) { const a = u * 0.5 + i * 2.1; ravenSide(mid, 360 + 230 * Math.cos(a), 250 + 60 * Math.sin(a * 1.3) + i * 30, 0.2 * (Math.sin(a) > 0 ? 1 : 1), Math.sin(a) > 0 ? Math.PI : 0, t * 11 + i); }
  // (the name, cut out of the hill, the glass burning through; the five beneath it, cut out the same)
  const k1 = seg(u, 1.25, 1.95), k2 = seg(u, 1.45, 2.25);
  const big = { font: 'Cinzel Decorative', weight: 900, space: 3 }, small = { font: 'Cinzel Decorative', weight: 700, space: 7 };
  words(mid, 'LEGENDS OF THE', 360, 868, 33, k1, 'cut', small); words(mid, 'LAST KEEP', 360, 972, 84, k2, 'cut', big);
  glow.setTransform(1, 0, 0, 1, 0, 0);
  const gs = (o) => ({ ...o, space: o.space * z, col: '#ffbe55', alpha: 0.5 });
  words(glow, 'LEGENDS OF THE', ...toScreen(cam, [360, 868]), 33 * z, k1, 'glow', gs(small)); words(glow, 'LAST KEEP', ...toScreen(cam, [360, 972]), 84 * z, k2, 'glow', gs(big));
  const hk = seg(u, 1.75, 2.6);
  if (hk > 0) {
    over.setTransform(1, 0, 0, 1, 0, 0); over.clearRect(0, 0, W, H); over.globalCompositeOperation = 'source-over';
    FIVE.forEach(([name, x, s, flip], i) => { if (sat(hk * 5 - Math.abs(i - 2)) <= 0) return; drawPuppet(over, RIGS[name], heroPose(name, 360 + (x - 360) * 0.86, 1218, s * 0.72 * (0.6 + 0.4 * out(sat(hk * 5 - Math.abs(i - 2)))), flip, 0, 0, 1, t, i), t); });
    over.globalCompositeOperation = 'source-in'; over.fillStyle = '#ffb648'; over.fillRect(0, 0, W, H); over.globalCompositeOperation = 'source-over';
    glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalAlpha = 0.62 * sat(hk * 1.5); glow.drawImage(over.canvas, 0, 0); glow.globalAlpha = 1;
  }
  return 6;
}

// ---- the scenes ------------------------------------------------------------------------------------------------------------

/** The warlords' heave: two pushes with a breath between, as a giant climbs. */
const heave = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : out(sat(x / 0.5)) * 0.62 + io(sat((x - 0.42) / 0.58)) * 0.38);

function lords(t, G, C) {
  const u = t - T.lords; const cam = [360, 640 - 6 * u, 1 + 0.008 * u];
  Object.assign(G, { uTexA: tex.keep, uTexB: tex.volcano, uMix: 1, uCam: cam, uTint: [1.0, 0.56, 0.42], uSat: 1.3, uAmb: 0.22,
    uLight: [360, 850], uLightR: 700, uLightI: 1.55 * breath(t), uLightCol: [1.0, 0.5, 0.22], uDark: [0, -1, -470 + 12 * u, 0.3], uCrack: 1 });
  Object.assign(C, { uLightS: toScreen(cam, [360, 850]), uHaze: 0.55, uShaft: 0.75,
    // (the haze's upper half deepens as the lich king climbs, so his head and staff are dark against the fire)
    uFarTint: [0.17, 0.03, 0.03], uFarDark: 0.72 * seg(u, 1.4, 3.2) });
  for (const c of [far, mid, nearRaw, back2]) camSet(c, cam);
  C.uFog = [470, 1090, 0.62];
  const eyes = [];
  // (the lich king, far and tallest, the last to rise)
  {
    const x = (u - 2.5) / 2.3, k = heave(x), a = seg(u, 4.75, 5.5);
    const lift = back(sat((x - 0.7) / 0.45));
    const pose = { x: 338 + 5 * Math.sin(u * 0.5), y: lerp(2060, 1075, k), scale: 0.62, rot: 0.03 * Math.sin(x * 6.3) * (1 - sat(x)) + 0.006 * Math.sin(u * 0.9),
      sy: 1 + 0.006 * Math.sin(u * 1.3), parts: { head: { rot: lerp(0.42, 0, lift) + 0.02 * Math.sin(u * 0.8) },
        staff: { rot: lerp(0.3, 0, back(sat((x - 0.6) / 0.5))) + 0.012 * Math.sin(u * 0.7 + 1) },
        sleeve: { rot: 0.5 * io(a) + 0.015 * Math.sin(u) } } };
    const m = drawPuppet(far, RIGS.lich, pose, t);
    eyes.push([m, RIGS.lich, [0.2, 0.62, 1.0], seg(u, 4.55, 4.9), 3.6, far]);
    const [fx, fy] = at(far.getTransform().inverse().multiply(m.staff), [858, 150]); const fk = seg(u, 4.4, 4.9) * breath(t * 1.4, 3);
    const [sx, sy] = toScreen(cam, [fx, fy]); ember(sx, sy - 4 * fk, 24 * fk, [0.3, 0.7, 1.0], fk, 0.8); ember(sx, sy - 26 * fk, 12 * fk, [0.5, 0.85, 1.0], fk * 0.9, 0.6);
  }
  // (the demon lord, left, the first: his wings come up folded and open)
  {
    const x = (u - 0.35) / 1.9, k = heave(x), open = back(sat((x - 0.78) / 0.5));
    const pose = { x: 124, y: lerp(1900, 1120, k), scale: 0.4, rot: 0.035 * Math.sin(x * 6.3) * (1 - sat(x)) - 0.01 + 0.005 * Math.sin(u * 0.8),
      sy: 1 + 0.007 * Math.sin(u * 1.1 + 1), parts: { head: { rot: lerp(0.4, 0, back(sat((x - 0.72) / 0.4))) + 0.025 * Math.sin(u * 0.6) },
        wingL: { rot: lerp(-0.2, 0.06, open) + 0.045 * Math.sin(u * 1.2) }, wingR: { rot: lerp(0.2, -0.06, open) - 0.045 * Math.sin(u * 1.2 + 0.4) } } };
    const m = drawPuppet(back2, RIGS.demon, pose, t);
    eyes.push([m, RIGS.demon, [1.0, 0.42, 0.06], seg(u, 2.05, 2.35), 6, back2]);
  }
  // (the minotaur, right: the axe trails him up, then swings to his shoulder)
  {
    const x = (u - 1.3) / 1.9, k = heave(x), sw = back(sat((x - 0.7) / 0.5));
    const pose = { x: 584, y: lerp(1900, 1120, k), scale: 0.4, flip: true, rot: -0.035 * Math.sin(x * 6.3) * (1 - sat(x)) + 0.012 + 0.005 * Math.sin(u * 0.7 + 2),
      sy: 1 + 0.007 * Math.sin(u * 1.0 + 2), parts: { head: { rot: lerp(0.38, 0, back(sat((x - 0.72) / 0.4))) + 0.02 * Math.sin(u * 0.65 + 1) },
        axe: { rot: lerp(0.75, -0.3, sw) + 0.02 * Math.sin(u * 0.9), dy: lerp(120, -40, sw) } } };
    const m = drawPuppet(back2, RIGS.mino, pose, t);
    eyes.push([m, RIGS.mino, [0.35, 1.0, 0.2], seg(u, 3.0, 3.3), 6, back2]);
  }
  for (const [m, rig, col, k, r, ctx] of eyes) {
    const inv = ctx.getTransform().inverse(); const fl = k < 1 ? 1 + 0.8 * Math.sin(k * Math.PI) : breath(t * 1.2, r) * (0.92 + 0.0);
    for (const e of rig.eyes) { const [x, y] = toScreen(cam, at(inv.multiply(m[rig.eyePart]), e)); ember(x, y, r * 1.5 * fl, col, k * 1.2, 1.7); ember(x, y, r * 0.5, [1, 1, 1], k * 0.8, 1.6); }
  }
  // (the land below them hides their feet; the keep, small on its crag; the host still passing, then halted round it)
  far.globalAlpha = 1 - seg(u, 0, 1.2); far.fillStyle = '#000'; ground(far, 1000, 46, 9.1); far.globalAlpha = 1;
  army(t); stage(mid); villages(mid, t, 1); nearSpears(u, 1);
  return 7;
}

// (the king's window in the keep's highest tower, in the keep outline's own pixels)
const KEEP = { s: 0.8, x: 360 - 621 * 0.8, y: 150 };
const WIN = { x: KEEP.x + 615 * 0.8, y: KEEP.y + 292 * 0.8, hw: 16, h: 62 };
const ZK = 11.5;

function king(t, G, C) {
  const u = t - T.king;
  // (the push in, from the whole keep to its one window)
  const e = io(seg(u, 0.1, 2.9)), z = Math.exp(lerp(0, Math.log(ZK), e)) * (1 + 0.012 * seg(u, 2.9, 6));
  const tx = WIN.x, ty = WIN.y - WIN.h * 0.5 + (640 - 546) / ZK; const f = (1 / z - 1 / ZK) / (1 - 1 / ZK);
  let cam = [lerp(tx, 360, f), lerp(ty, 640, f), z];
  // (the ravens out, the camera lets go of the window and falls back up into the night with them)
  const fb = io(seg(u, 4.98, 5.9)); if (fb > 0) { const zz = Math.exp(lerp(Math.log(cam[2]), Math.log(1.5), fb)); cam = [lerp(cam[0], 372, fb), lerp(cam[1], 318, fb), zz]; }
  const L = (x, y) => [WIN.x + x / ZK, WIN.y + y / ZK];   // the window's own space: the close-up's pixels, from its base's middle
  const lit = 1;
  const candle = L(165, -502 - 3 * Math.sin(t * 2.3));
  Object.assign(G, { uTexA: tex.graveyard, uMix: 0, uCam: cam, uCell: 15, uLead: 0.55, uTint: [0.3, 0.5, 1.0], uSat: 1.0, uAmb: 0.2 + 0.2 * fb,
    uStars: 0.9, uLight2: [505, 150], uLight2R: 230, uLight2I: 0.9 + 0.7 * fb, uLight2Col: [0.6, 0.76, 1.0], uLight: candle, uLightR: 44, uLightI: 1.05 * breath(t * 1.1, 5) * lit, uLightCol: [1.0, 0.72, 0.38],
    uWin: [WIN.x, WIN.y, WIN.hw, WIN.h], uWinI: lit });
  Object.assign(C, { uLightS: toScreen(cam, candle), uHaze: 0.5, uShaft: 0.9, uFarTint: [0.01, 0.014, 0.03] });
  camSet(mid, cam); mid.fillStyle = '#000';
  ground(mid, 1010, 30, 5.1); ground(mid, 1090, 22, 1.3);
  mid.drawImage(img.keep, KEEP.x, KEEP.y, 1242 * KEEP.s, 1320 * KEEP.s);
  // (the window is a hole in the paper; the king's shadow is on its glass)
  mid.save(); mid.translate(WIN.x, WIN.y); mid.scale(1 / ZK, 1 / ZK);
  mid.save(); mid.globalCompositeOperation = 'destination-out'; lancetPath(mid, WIN.hw * ZK, WIN.h * ZK); mid.fill(); mid.restore();
  lancetPath(mid, WIN.hw * ZK, WIN.h * ZK); mid.clip();
  // (he stands at his window; bows his head to the letter and writes; presses the seal; lifts his head; throws up his hand)
  const bow = io(seg(u, 2.1, 2.6)) * (1 - io(seg(u, 4.3, 4.85)));
  const writing = seg(u, 2.6, 2.75) * (1 - seg(u, 3.6, 3.7));
  const press = Math.sin(seg(u, 3.7, 3.95) * Math.PI) * -0.16 + 0.09 * Math.sin(seg(u, 3.92, 4.1) * Math.PI);
  const fling = back(seg(u, 4.86, 5.22));
  const armRot = lerp(lerp(1.02, 0.75, io(seg(u, 2.1, 2.6))) + writing * (0.035 * Math.sin(u * 15) + 0.02 * Math.sin(u * 6.1)) + press, 0, fling);
  const pose = { x: -78 + 3 * bow, y: -512 + 5 * bow + 1.5 * Math.sin(u * 1.9), scale: 0.37, sy: 1 + 0.004 * Math.sin(u * 1.9),
    parts: { head: { dy: -RIGS.king.lift, rot: 0.3 * bow - 0.07 * fling + 0.012 * Math.sin(u * 1.3) + writing * 0.02 * Math.sin(u * 3.1) }, arm: { rot: armRot, dx: writing * 4 * Math.sin(u * 7.5) } } };
  const km = drawPuppet(mid, RIGS.king, pose, t);
  // (the quill in his hand, while he writes)
  const qk = seg(u, 2.0, 2.2) * (1 - seg(u, 3.62, 3.72));
  if (qk > 0) { const base2 = mid.getTransform(); mid.setTransform(km.arm); mid.translate(905, 150); mid.rotate(-2.5); mid.scale(qk, qk);
    mid.beginPath(); mid.moveTo(0, 0); mid.lineTo(70, 4); mid.quadraticCurveTo(190, -52, 318, -18); mid.quadraticCurveTo(210, 46, 78, 16); mid.closePath(); mid.fill(); mid.setTransform(base2); }
  // (the lectern, its candle)
  mid.beginPath(); mid.moveTo(34, -372); mid.lineTo(200, -424); mid.lineTo(200, -398); mid.lineTo(132, -374); mid.lineTo(138, -30); mid.lineTo(176, 0); mid.lineTo(176, 40); mid.lineTo(50, 40); mid.lineTo(50, 0); mid.lineTo(88, -30); mid.lineTo(94, -362); mid.lineTo(38, -346); mid.closePath(); mid.fill();
  mid.fillRect(160, -478, 11, 70); mid.fillRect(150, -424, 31, 9);
  mid.restore();
  // (the letter on the lectern, pale; its seal, the only red)
  const ls = (x, y) => toScreen(cam, L(x, y)); const zz = z / ZK;
  if (lit > 0.3) {
    glow.save(); glow.globalAlpha = 0.62 * sat(lit) * seg(u, 1.2, 2.2) * (1 - seg(u, 5.0, 5.4)); glow.fillStyle = '#e8d2a0'; glow.beginPath();
    for (const [i, p] of [[44, -384], [116, -407], [122, -387], [50, -364]].entries()) { const q = ls(...p); i ? glow.lineTo(...q) : glow.moveTo(...q); }
    glow.fill(); glow.restore();
    const sk = seg(u, 3.9, 4.02); const [sx, sy] = ls(96, -390);
    ember(sx, sy, 17 * zz * (1 + 0.7 * Math.sin(sk * Math.PI)), [1.0, 0.07, 0.05], sk * (1 - seg(u, 5.0, 5.4)) * 1.3, 1.25);
  }
  { const [fx, fy] = toScreen(cam, candle); const fk = lit * zz; ember(fx, fy, 30 * fk * breath(t * 1.3, 2), [1.0, 0.7, 0.3], lit, 0.65); ember(fx, fy + 6 * fk, 11 * fk, [1, 0.95, 0.8], lit, 0.7); }
  // (the ravens burst from the window, at us)
  mid.setTransform(1, 0, 0, 1, 0, 0);
  const [ox, oy] = ls(-10, -420); const ORDER = [5, 0, 9, 3, 7, 1, 10, 4, 8, 2, 6];
  for (let i = 0; i < 11; i++) {
    const p = (u - 4.98 - i * 0.085) / (0.95 + rnd(i) * 0.3); if (p <= 0 || p > 1.5) continue;
    const a = -Math.PI / 2 + (ORDER[i] / 10 - 0.5) * 3.3 + (rnd(i + 9) - 0.5) * 0.12; const d = 860 * Math.pow(p, 1.15);
    ravenFront(mid, ox + Math.cos(a) * d, oy + Math.sin(a) * d * 0.85 - 60 * p, 0.22 + 2.3 * Math.pow(p, 1.8), (rnd(i + 5) - 0.5) * 0.5 + Math.cos(a) * 0.45, u * 19 + i * 2.4);
  }
  // (the nearest comes straight at us, large and clear, and its wing is the wipe)
  { const p = (u - 5.2) / 0.85; if (p > 0) ravenFront(mid, lerp(ox, 330, sat(p)), lerp(oy, 600, sat(p)), 0.3 + 9 * Math.pow(sat(p), 2.2), 0.12, u * 16); }
  return 3;
}

const SCENES = [[T.flame, T.armies, flame], [T.armies, T.lords, armies], [T.lords, T.king, lords], [T.king, T.lands, king], [T.lands, T.ridge, lands], [T.ridge, T.title, ridge], [T.title, T.end + 1, title]];

// (what crosses the whole frame between two scenes: a band of black with a ragged edge before and behind)
const BANDS = [
  { at: T.king, lead: 0.8, trail: 0.6, ang: 0.62, seed: 7, tooth: 300, n: 8, round: false },   // the lich king's cloak
  { at: T.lands, lead: 0.42, trail: 0.4, ang: -2.5, seed: 3, tooth: 460, n: 5, round: true },   // a raven's wing
  { at: T.lands + PANE, lead: 0.2, trail: 0.2, ang: 0.1, seed: 11, tooth: 420, n: 5, round: true },
  { at: T.lands + 2 * PANE, lead: 0.2, trail: 0.2, ang: -0.12, seed: 13, tooth: 420, n: 5, round: true },
  { at: T.lands + 3 * PANE, lead: 0.2, trail: 0.2, ang: 0.08, seed: 17, tooth: 420, n: 5, round: true },
  { at: T.ridge, lead: 0.22, trail: 0.26, ang: -0.5, seed: 19, tooth: 440, n: 5, round: true },
];
function bands(t) {
  for (const b of BANDS) {
    // (how far the edge reaches across the screen on its way: the frame is only just covered as the scene behind changes, and the way
    //  out begins at the screen's side, so the whole black lasts a frame or two)
    const reach = 360 * Math.abs(Math.cos(b.ang)) + 640 * Math.abs(Math.sin(b.ang)), run = 1840 + b.tooth;
    const shut = (reach + 910 + b.tooth) / run, opens = (900 - reach) / run;
    const s1 = seg(t, b.at - b.lead, b.at), s2 = seg(t, b.at, b.at + b.trail);
    if (s1 <= 0 || s2 >= 1) continue;
    over.setTransform(1, 0, 0, 1, 0, 0); over.globalCompositeOperation = 'source-over'; over.clearRect(0, 0, W, H);
    sweep(over, shut * (inn(s1) * 0.3 + s1 * 0.7), b.ang, b.seed, t, b.tooth, b.n, b.round);
    if (s2 > 0) { over.globalCompositeOperation = 'destination-out'; sweep(over, lerp(opens, 1, out(s2) * 0.4 + s2 * 0.6), b.ang, b.seed + 40, t, b.tooth, b.n, b.round); over.globalCompositeOperation = 'source-over'; }
    for (const c of [mid]) { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(over.canvas, 0, 0); }
    for (const c of [glow]) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-out'; c.globalAlpha = 1; c.drawImage(over.canvas, 0, 0); c.globalCompositeOperation = 'source-over'; }
  }
}

function frame(t) {
  for (const c of [far, mid, nearRaw, near, glow, back2, wordsUp]) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; }
  const G = { uTime: t, uTexA: tex.keep, uTexB: tex.volcano, uMix: 0, uCam: [360, 640, 1], uRect: [-90, -150, 900, 1580], uCell: 46, uLead: 2.2,
    uLight: [360, 900], uLightR: 400, uLightI: 1.2, uAmb: 0.2, uLightCol: [1, 0.8, 0.55], uLight2: [0, 0], uLight2R: 100, uLight2I: 0, uLight2Col: [1, 1, 1],
    uReveal: [360, 640, 9000], uDark: [1, 0, 99999, 0], uCrack: 1, uSat: 1.5, uStars: 0, uTint: [1, 1, 1], uWin: [0, 0, 0, 0], uWinI: 1,
    uRose: [0, 0, 1, 0], uRoseI: 0, uBand: [0, 0, 0, 0], uBandI: 0 };
  const C = { uTime: t, uLightS: [360, 900], uHaze: 0.5, uShaft: 0.6, uDust: 0.55, uFarTint: [0.05, 0.012, 0.012], uFarDark: 0, uFog: [0, 1, 0], uSeed: Math.round(t * FPS) % 251 };
  const sc = SCENES.find(([a, b]) => t >= a && t < b) ?? SCENES[SCENES.length - 1];
  const blur = sc[2](t, G, C) ?? 6;
  bands(t); legend(t);
  near.setTransform(1, 0, 0, 1, 0, 0); near.filter = `blur(${blur}px)`; near.drawImage(nearRaw.canvas, 0, 0); near.filter = 'none';
  glx.draw(G, C, { uBack: back2.canvas, uFar: far.canvas, uMid: mid.canvas, uNear: near.canvas, uGlow: glow.canvas, uWords: wordsUp.canvas });
  return document.getElementById('film').toDataURL('image/png');
}

async function load() {
  const get = async (name) => { const r = await fetch(`work/${name}`); return createImageBitmap(await r.blob()); };
  glx = makeGL(document.getElementById('film'));
  for (const name of Object.keys(RIGS)) buildRig(RIGS[name], await get(`${name}.png`));
  img.keep = await get('keep.png');
  img.skeleton = await get('skeleton-walk.png'); img.orc = await get('orc-walk.png'); img.ship = await get('ship.png'); img.brute = await get('brute-walk.png'); img.wolf = await get('wolf-walk.png'); img.golem = await get('golem-walk.png'); img.mino = await get('mino-walk.png');
  for (const land of ['keep', 'plains', 'volcano', 'snow', 'desert', 'forest', 'oasis', 'graveyard', 'warcamp', 'autumn', 'ruins']) tex[land] = glx.tex(await get(`land-${land}.jpg`), true);
  await Promise.all([document.fonts.load("40px 'IM Fell English'"), document.fonts.load("italic 40px 'IM Fell English'"), document.fonts.load("900 40px 'Cinzel Decorative'"), document.fonts.load("700 40px 'Cinzel Decorative'")]);
  window.FILM = { fps: FPS, total: T.end, frame, T };
  window.ready = true;
}
load();
