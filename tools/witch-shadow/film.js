// WITCH-SHADOW: "The Annotated Winter", the Frost Witch's quest (`src/sim/questData/kings.ts`, `questBattleData/kings.ts`) as a shadow play.
// She corrects the Wildwood in frost; the wood objects; its oldest reader comes to close her book, and closes it: the picture is a page,
// and its covers slam. She breaks them and turns the page with him still on it, to a new chapter. `FILM.frame(t)` draws the frame at t
// seconds; nothing reads a clock. The glass is gl.js; the joints and the stepping of frames are the intro's (`tools/intro-shadow/`, /kit/).

import { makeGL } from './gl.js';
import { buildRig, drawPuppet, at, drawFrame } from '/kit/puppet.js';

const W = 720, H = 1280, FPS = 30, PI = Math.PI;
export const T = { study: 0, wood: 5.2, reader: 10.5, shut: 15.0, burst: 17.2, turn: 19.75, keep: 21.3, end: 27.6 };

const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (u, a, b) => sat((u - a) / (b - a));
const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3), inn = (x) => x * x * x;
const back = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
const rnd = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
const breath = (t, k = 0) => 1 + 0.05 * Math.sin(t * 1.3 + k) + 0.03 * Math.sin(t * 2.3 + k * 2.3);

const layer = () => new OffscreenCanvas(W, H).getContext('2d');
const far = layer(), mid = layer(), ice = layer(), nearRaw = layer(), near = layer(), glow = layer(), top = layer(), topGlow = layer(), wordsUp = layer(), cover = layer(), notes = layer();
const img = {}, tex = {}; let glx;
const MAGIC = [0.36, 0.9, 1.0];
const wipe = (cs) => { for (const c of cs) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.strokeStyle = '#000'; } };
const camSet = (ctx, cam, par = 1) => { const z = cam[2]; ctx.setTransform(z, 0, 0, z, W / 2 - (360 + (cam[0] - 360) * par) * z, H / 2 - (640 + (cam[1] - 640) * par) * z); };
const toScreen = (cam, [x, y]) => [(x - cam[0]) * cam[2] + W / 2, (y - cam[1]) * cam[2] + H / 2];

// ---- the puppets ---------------------------------------------------------------------------------------------------------------

const RIGS = {
  // (her head is a profile of its own, as her painting looks half towards us; the veils from her arms are cloth)
  witch: { foot: [540, 1490], drawn: { head: `M 498 300 C 500 280 490 262 472 262 C 430 270 392 250 384 208 C 362 196 362 160 384 146 L 372 74 L 414 108 L 420 40 L 460 88 L 480 16 L 512 78 L 540 -2 L 562 72 L 592 34 L 596 84
      C 616 98 624 116 626 136 L 630 152 C 640 164 652 172 656 182 C 655 189 646 190 640 190 C 644 196 649 200 647 204 C 645 208 640 208 640 210 C 644 213 647 217 644 221 C 641 226 636 226 636 230 C 641 238 642 248 634 256 C 622 264 604 262 592 268
      C 584 280 584 292 590 312 Z` }, parts: {
    head: { poly: [[372, 0], [670, 0], [670, 262], [606, 262], [596, 300], [500, 300], [478, 268], [372, 262]], pivot: [545, 290], r: 0 },
    veil: { poly: [[0, 400], [170, 400], [215, 285], [330, 300], [330, 560], [285, 760], [330, 900], [250, 1160], [120, 1300], [0, 1440]], pivot: [300, 300], r: 0, keep: true, wave: { amp: 17, len: 500, speed: 1.5, axis: 'y', step: 6, lap: 9 } },
    veilR: { poly: [[770, 590], [880, 560], [1024, 1360], [880, 1330], [800, 960]], pivot: [820, 560], r: 0, keep: true, wave: { amp: 13, len: 500, speed: 1.7, axis: 'y', step: 6, lap: 9 } },
    arm: { poly: [[120, 30], [330, 30], [320, 250], [420, 290], [470, 350], [440, 400], [340, 350], [262, 330], [215, 260], [120, 150]], pivot: [440, 345], r: 38 },
    book: { poly: [[668, 232], [1012, 232], [1012, 330], [905, 560], [830, 585], [745, 530], [668, 520]], pivot: [745, 520], r: 30 },
  } },
  reader: { foot: [512, 1500], parts: {
    head: { poly: [[255, 0], [665, 0], [665, 240], [560, 250], [545, 300], [420, 300], [400, 250], [340, 210], [255, 190]], pivot: [480, 280], r: 70 },
    cloak: { poly: [[60, 1420], [60, 700], [120, 460], [205, 300], [250, 500], [190, 620], [230, 860], [300, 900], [240, 1130], [300, 1300], [300, 1420]], pivot: [200, 330], r: 0, keep: true, wave: { amp: 15, len: 600, speed: 1.3, axis: 'y', step: 6, lap: 9 } },
    spear: { poly: [[770, 0], [940, 0], [940, 760], [860, 900], [760, 1536], [680, 1536], [700, 1290], [770, 700], [690, 660], [640, 600], [690, 500], [770, 460]], pivot: [668, 575], r: 60 },
  }, eyes: [[505, 172], [532, 172]] },
};

const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
/** A burning point on a glow plane. */
function ember(c, x, y, r, col, k = 1, wide = 1) {
  if (k <= 0 || r <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(wide, 1);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r), s = (a, w) => `rgba(${col.map((v) => Math.round(255 * lerp(v, 1, w))).join(',')},${a * Math.min(1, k)})`;
  g.addColorStop(0, s(1, 0.8)); g.addColorStop(0.35, s(0.9, 0.2)); g.addColorStop(1, s(0, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
}
/** Breath in the cold: a few soft puffs leaving a mouth, spreading as they go. */
function mist(c, x, y, s, t, every, dir = 1) {
  for (let n = 0; n < 2; n++) { const p = ((t / every + n * 0.5) % 1); for (let i = 0; i < 5; i++) { const a = p * 1.15 - i * 0.05; if (a <= 0 || a >= 1) continue;
    ember(c, x + dir * s * (12 + 120 * out(a) + 10 * i), y + s * (6 - 26 * a + 7 * Math.sin(i * 2 + t)), s * (12 + 46 * a), [0.42, 0.52, 0.72], 0.055 * Math.sin(a * PI), 1.4); } }
}
/** A tapering limb along a bent line; hands back its end. */
function limb(c, x, y, a, len, w0, w1, bend) {
  const n = 10, L = [], R = []; let px = x, py = y, an = a; for (let i = 0; i <= n; i++) { const w = lerp(w0, w1, i / n) / 2; L.push([px - Math.sin(an) * w, py + Math.cos(an) * w]); R.push([px + Math.sin(an) * w, py - Math.cos(an) * w]); if (i < n) { an += bend / n; px += Math.cos(an) * len / n; py += Math.sin(an) * len / n; } }
  poly(c, [...L, ...R.reverse()]); c.fill(); return [px, py, an];
}
/** A branch that forks into twigs like a hand; `k` closes the hand towards `aim`. */
function branch(c, x, y, a, len, w, seed, t, k, depth = 0) {
  const sway = 0.05 * Math.sin(t * 1.2 + seed * 3.1 + depth); const [ex, ey, ea] = limb(c, x, y, a + sway, len, w, w * 0.55, (rnd(seed) - 0.5) * 1.1 + k * 0.5 * (rnd(seed + 5) - 0.2)); if (depth > 2) return;
  const n = depth === 0 ? 3 : 2; for (let i = 0; i < n; i++) branch(c, ex, ey, ea + (i - (n - 1) / 2) * (0.75 - 0.25 * k) + (rnd(seed + i * 7 + 1) - 0.5) * 0.5, len * (0.55 + 0.2 * rnd(seed + i + 2)), w * 0.52, seed + i * 3.7 + 11, t, k, depth + 1);
}
function tree(c, x, y, h, w, seed, t, k, dir) {
  const lean = (rnd(seed) - 0.5) * 0.24; poly(c, [[x - w * 1.5, y + 30], [x - w * 0.62, y - h * 0.12], [x - w * 0.42 + lean * h, y - h], [x + w * 0.42 + lean * h, y - h], [x + w * 0.62, y - h * 0.12], [x + w * 1.6, y + 30]]); c.fill();
  for (let i = 0; i < 6; i++) { const q = 0.34 + 0.12 * i + 0.05 * rnd(seed + i), s = i % 2 ? 1 : -1, toward = lerp(s, dir, k * (s === dir ? 1 : 0.0)); branch(c, x + lean * h * q, y - h * q, (toward > 0 ? -0.55 : PI + 0.55) + k * (dir > 0 ? 0.55 : -0.55) * (s === dir ? 1 : 0), h * (0.11 + 0.05 * rnd(seed + i + 9)) * (1 + 0.5 * k * (s === dir ? 1 : 0)), w * 0.34, seed + i * 13, t, k * (s === dir ? 1 : 0.2)); }
}
/** Words lit a letter after another. */
function words(c, str, x, y, px, k, o = {}) {
  c.save(); c.font = `${o.style ?? ''} ${o.weight ?? 400} ${px}px '${o.font ?? 'IM Fell English'}'`; c.textBaseline = 'alphabetic'; c.letterSpacing = `${o.space ?? 1}px`; let cx = o.left ? x : x - c.measureText(str).width / 2; const n = str.length; c.fillStyle = o.col ?? '#cfe8ff'; let pen = [cx, y];
  for (let i = 0; i < n; i++) { const a = sat(k * (n + 3) - i), w = c.measureText(str[i]).width; if (a > 0) { c.globalAlpha = a * (o.alpha ?? 1); c.fillText(str[i], cx, y); pen = [cx + w * a, y]; } cx += w; } c.restore(); return pen;
}
const LEGEND = [
  [['She wrote corrections', 'on the wood.'], 0.7, 4.3, 4.8], [['The wood objected.'], 6.4, 9.4, 9.9], [['Its oldest reader came', 'to close her book.'], 11.0, 14.4, 14.9],
  [['\u201cThe end.\u201d'], 15.3, 16.8, 17.2], [['She turned the page.'], 18.5, 21.1, 21.6], [['A new chapter: a keep', 'that would not fall.'], 22.8, 27.0, 27.5],
];
function legend(t) {
  for (const [lines, t0, t1, t2] of LEGEND) { const a = 1 - seg(t, t1, t2); if (t < t0 || a <= 0) continue; const total = lines.join('').length; let done = 0; const d = Math.min(1.5, 0.045 * total);
    lines.forEach((s, i) => { const s0 = t0 + d * done / total, s1 = t0 + d * (done + s.length) / total; done += s.length; const k = seg(t, s0, s1); if (k > 0) words(wordsUp, s, 360, (lines.length > 1 ? 1146 : 1172) + i * 52, 42, k, { space: 1.5, alpha: a, col: '#d6eaff' }); }); }
}

// ---- her, close ----------------------------------------------------------------------------------------------------------------

/** A lock of hair: held at one end, curling, the wind a little later along it. */
function lock(c, x, y, a, len, w, curl, t, k, wind = 1) {
  const n = 14, L = [], R = []; let px = x, py = y, an = a; for (let i = 0; i <= n; i++) { const q = i / n, wd = w * (1 - q) * (0.55 + 0.45 * Math.sin(q * PI)) + 0.8; const aa = an + wind * 0.22 * q * Math.sin(t * 2.1 - q * 2.6 + k); L.push([px - Math.sin(aa) * wd, py + Math.cos(aa) * wd]); R.push([px + Math.sin(aa) * wd, py - Math.cos(aa) * wd]); an += curl / n * (0.5 + 1.2 * q); px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n; }
  poly(c, [...L, ...R.reverse()]); c.fill();
}
const FACE = new Path2D(`M 468 186 C 506 200 531 234 541 268 C 545 284 543 292 547 301 C 557 322 582 344 602 365 C 608 374 601 383 588 385 C 578 387 570 387 566 391 C 566 399 575 404 581 412 C 585 419 575 423 566 425 C 575 428 582 434 579 443
  C 576 451 565 452 563 460 C 562 470 575 478 574 494 C 572 512 549 523 525 526 C 497 530 474 542 463 562 C 452 600 450 640 466 700 L 320 700 C 344 640 344 590 326 540 C 276 500 256 400 288 300 C 318 210 400 168 468 186 Z`);
const CROWN = [[318, 224, -0.62, 74, 15], [346, 200, -0.44, 104, 17], [366, 192, -0.3, 66, 11], [390, 180, -0.22, 142, 19], [412, 176, -0.12, 82, 12], [436, 172, -0.02, 188, 23], [460, 175, 0.1, 86, 12], [482, 182, 0.2, 128, 17], [504, 196, 0.36, 74, 12]];
/** Her hand (its wrist at the origin's foot, the finger's tip at [84, -78]); `flick` straightens the finger. */
function hand(c, flick) {
  c.beginPath(); c.moveTo(-34, 150); c.bezierCurveTo(-44, 96, -52, 62, -38, 28); c.bezierCurveTo(-26, 4, 2, -16, 28, -36);
  const tx = lerp(84, 104, flick), ty = lerp(-78, -112, flick); c.quadraticCurveTo(lerp(58, 62, flick), lerp(-66, -70, flick), tx - 6, ty - 4); c.quadraticCurveTo(tx + 8, ty - 6, tx + 4, ty + 8); c.quadraticCurveTo(66, -38, 50, -14);
  c.bezierCurveTo(70, -22, 82, -10, 68, 2); c.bezierCurveTo(76, 14, 62, 26, 48, 24); c.bezierCurveTo(50, 40, 34, 48, 22, 46); c.bezierCurveTo(16, 76, 18, 110, 26, 150); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(-12, 40); c.bezierCurveTo(8, 6, 34, -20, 62, lerp(-52, -34, flick)); c.quadraticCurveTo(76, lerp(-56, -38, flick), 68, lerp(-42, -24, flick)); c.bezierCurveTo(46, -10, 30, 22, 20, 56); c.closePath(); c.fill();
}
function quill(c, t) {
  c.save(); c.translate(98, -88); c.rotate(-0.42); c.fillRect(-2, -10, 4, -330); c.beginPath(); c.moveTo(-1, -90); const n = 13;
  for (let i = 0; i <= n; i++) { const q = i / n, w = 30 * Math.sin(Math.pow(q, 0.7) * PI) + (i % 3 === 2 ? -9 : 0); c.lineTo(-w - 1, -90 - q * 262 + 5 * Math.sin(t * 3 + q * 4)); } for (let i = n; i >= 0; i--) { const q = i / n, w = 21 * Math.sin(Math.pow(q, 0.8) * PI) + (i % 4 === 1 ? -7 : 0); c.lineTo(w + 1, -90 - q * 262 + 5 * Math.sin(t * 3 + q * 4)); } c.closePath(); c.fill(); c.restore();
}
/** Head and shoulders in profile, looking right. `o`: x, y, s, tilt, hand [x, y, turn], quill, flick, wind. Returns places on the canvas. */
function bust(c, g, t, o) {
  const base = c.getTransform(); c.translate(o.x, o.y); c.scale(o.s, o.s); const br = 5 * Math.sin(t * 1.5); c.fillStyle = '#000'; c.strokeStyle = '#000'; const wind = o.wind ?? 1; const P = (x, y) => at(c.getTransform(), [x, y]);
  // (the cloak: a stand-up collar, shoulders set with frost, the veil blowing behind)
  c.beginPath(); c.moveTo(-160, 1700); c.bezierCurveTo(-120, 1100, -30, 860 - br, 130, 760 - br); c.bezierCurveTo(200, 720 - br, 236, 690 - br, 232, 640 - br); c.lineTo(190, 486 - br); c.bezierCurveTo(250, 560, 300, 610, 360, 640); c.lineTo(470, 676); c.bezierCurveTo(500, 650, 522, 618, 545, 574 - br); c.bezierCurveTo(552, 640, 545, 700, 520, 740); c.bezierCurveTo(600, 790 - br, 640, 880 - br, 660, 1000); c.lineTo(700, 1700); c.closePath(); c.fill();
  for (let i = 0; i < 9; i++) { const q = i / 8, x = lerp(-40, 190, q), y = lerp(905, 722, Math.pow(q, 0.8)) - br, h = 34 + 46 * rnd(i + 3), a = -0.75 + 0.35 * q; poly(c, [[x - 12, y + 22], [x + Math.sin(a) * h, y - Math.cos(a) * h], [x + 14, y + 16]]); c.fill(); }
  for (let i = 0; i < 4; i++) lock(c, 40 - i * 30, 860 + i * 70, 2.7 - i * 0.1, 330 + 40 * i, 60, 0.5, t * 0.7, i * 1.3, 1.3 * wind);
  // (the arm that writes, or turns the page)
  let nib = null; if (o.hand) { const [hx, hy, ha] = o.hand; const wx = hx - 78 * Math.cos(ha) - 80 * Math.sin(ha) * 0, wy = hy + 190; const ex = lerp(520, hx + 40, 0.55), ey = Math.max(1420, hy + 700);
    c.save(); c.translate(hx, hy); c.rotate(ha); hand(c, o.flick ?? 0); const w1 = at(c.getTransform().multiply(new DOMMatrix()), [0, 0]); if (o.quill) quill(c, t); nib = P(o.quill ? 98 : 104, o.quill ? -88 : -112); const cuff = c.getTransform(); c.restore();
    const inv = c.getTransform().inverse().multiply(cuff); const [ax, ay] = at(inv, [-40, 140]), [bx, by] = at(inv, [32, 140]); c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(lerp(ax, ex, 0.5) - 26, lerp(ay, ey, 0.5), ex - 90, ey); c.lineTo(ex + 80, ey); c.quadraticCurveTo(lerp(bx, ex, 0.5) + 30, lerp(by, ey, 0.5), bx, by); c.closePath(); c.fill();
    for (let i = 0; i < 6; i++) { const q = i / 5, x = lerp(ax - 16, bx + 14, q), y = lerp(ay, by, q); lock(c, x, y + 6, PI / 2 + 0.5 * (0.5 - q) + 0.1, 74 + 26 * (i % 2), 17, 0.3 * (0.5 - q), t, i, wind); }
    for (let i = 0; i < 3; i++) lock(c, lerp(bx, ex + 40, 0.25 + 0.2 * i), lerp(by, ey, 0.2 + 0.2 * i), 1.35 + 0.2 * i, 240 + 60 * i, 46, -0.3, t * 0.8, i * 1.7, 1.2 * wind); }
  // (the head, on its neck)
  c.save(); c.translate(395, 600); c.rotate(o.tilt ?? 0); c.translate(-395, -600 + br * 0.6); c.fill(FACE);
  for (const [x, y, r] of [[340, 285, 112], [278, 350, 92], [246, 430, 74], [300, 458, 84], [238, 494, 50], [396, 236, 76], [440, 214, 44], [336, 516, 40]]) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); }
  for (let i = 0; i < 11; i++) { const a = 1.9 + i * 0.26, x = 296 + 112 * Math.cos(a), y = 380 + 128 * Math.sin(a) - 8; lock(c, x, y, a + 0.9, 62 + 30 * rnd(i), 17, 2.6, t, i, 0.5 * wind); }
  lock(c, 232, 505, 2.1, 210, 20, -1.6, t, 0.4, wind); lock(c, 262, 530, 1.9, 280, 23, 1.1, t, 1.4, wind); lock(c, 214, 470, 2.5, 170, 15, -2.2, t, 2.6, wind); lock(c, 476, 192, -0.2, 118, 11, 2.3, t, 0.9, 0.9 * wind); lock(c, 498, 206, 0.5, 96, 8, 1.9, t, 2.1, wind);
  for (const [x, y, a, h, w] of CROWN) { const s = Math.sin(a), k = Math.cos(a); poly(c, [[x - w * k, y - w * s], [x + s * h * 0.42 - w * 1.05 * k, y - k * h * 0.42 - w * s], [x + s * h, y - k * h], [x + s * h * 0.42 + w * 1.05 * k, y - k * h * 0.42 + w * s], [x + w * k, y + w * s], [x, y + 26]]); c.fill(); }
  c.lineWidth = 15; c.beginPath(); c.moveTo(300, 246); c.quadraticCurveTo(410, 166, 522, 214); c.stroke();
  // (her reading glasses: a thin rim, the light of her own script in the lens)
  c.lineWidth = 4.5; c.beginPath(); c.ellipse(569, 304, 15, 31, 0.12, 0, 7); c.stroke(); c.beginPath(); c.moveTo(530, 292); c.lineTo(556, 296); c.stroke();
  const places = { mouth: P(590, 424), lens: P(569, 304), eye: P(545, 312) }; const m = c.getTransform(); c.restore();
  g.save(); g.setTransform(m); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.55 * (o.lens ?? 1); g.fillStyle = '#7fe6ff'; g.beginPath(); g.ellipse(569, 304, 11, 27, 0.12, 0, 7); g.fill(); g.globalAlpha = 0.5 * (o.lens ?? 1); g.strokeStyle = '#dff8ff'; g.lineWidth = 3; g.beginPath(); g.ellipse(569, 304, 9, 24, 0.12, 3.6, 4.9); g.stroke();
  // (a line of light on each crystal of the crown)
  g.lineWidth = 2; g.globalAlpha = 0.5; for (const [x, y, a, h] of CROWN) { g.beginPath(); g.moveTo(x + Math.sin(a) * h * 0.2, y - Math.cos(a) * h * 0.2); g.lineTo(x + Math.sin(a) * h * 0.86, y - Math.cos(a) * h * 0.86); g.stroke(); } g.restore();
  c.setTransform(base); return { ...places, nib };
}

// ---- ice -------------------------------------------------------------------------------------------------------------------------

/** One crystal of ice standing at (x, y): three cut faces of different thickness (the green channel is how thick). */
function crystal(c, x, y, h, w, lean, a = 0.86) {
  if (h < 2) return; const tx = x + lean * h, face = (pts, g) => { poly(c, pts); c.fillStyle = `rgba(0,${g},0,${a})`; c.fill(); };
  face([[x - w, y], [x - w * 0.86 + lean * h * 0.62, y - h * 0.66], [tx, y - h], [x - w * 0.15 + lean * h * 0.5, y - h * 0.5], [x - w * 0.2, y]], 236); face([[x - w * 0.2, y], [x - w * 0.15 + lean * h * 0.5, y - h * 0.5], [tx, y - h], [x + w * 0.42 + lean * h * 0.55, y - h * 0.56], [x + w * 0.4, y]], 150); face([[x + w * 0.4, y], [x + w * 0.42 + lean * h * 0.55, y - h * 0.56], [tx, y - h], [x + w * 0.9 + lean * h * 0.62, y - h * 0.62], [x + w, y]], 70);
}
/** Ice broken: its pieces thrown, falling, each turning to light and going out. `k` seconds since it broke. */
function shards(c, g, pts, k, o = {}) {
  if (k <= 0) return; for (let i = 0; i < pts.length; i++) { const [x, y, s] = pts[i], a = -PI / 2 + (rnd(i * 3.1) - 0.5) * 2.6, v = (o.v ?? 240) * (0.4 + rnd(i + 0.5)); const px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 520 * k * k * 0.5, r = s * (1 - 0.35 * seg(k, 0.5, 1.7)), an = rnd(i) * 7 + (rnd(i + 8) - 0.5) * 9 * k, f = 1 - seg(k, 0.55 + 0.7 * rnd(i + 4), 1.1 + 0.8 * rnd(i + 4)); if (f <= 0) continue;
    const P = [0, 1, 2, 3].map((j) => { const b = an + j * 1.57 + (rnd(i * 7 + j) - 0.5) * 0.9, q = r * (j % 2 ? 0.45 : 1); return [px + Math.cos(b) * q, py + Math.sin(b) * q]; });
    if (c) { poly(c, P); c.fillStyle = `rgba(0,${Math.round(90 + 150 * rnd(i + 2))},0,${0.8 * f})`; c.fill(); } g.save(); g.globalCompositeOperation = 'lighter'; poly(g, P); g.fillStyle = `rgba(150,225,255,${(o.g ?? 0.4) * f * (0.4 + 0.6 * seg(k, 0.1, 0.7)) * (0.6 + 0.4 * Math.sin(k * 14 + i))})`; g.fill(); g.restore(); }
}
/** A snowflake drawn in light, arm by arm. */
function flake(c, x, y, R, k, rot, w = 5, a = 1) {
  if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(110,220,255,${a})`;
  for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); const L = R * out(sat(k * 1.5 - i * 0.07)); c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke(); c.lineWidth = w * 0.7;
    for (const [q, l] of [[0.24, 0.14], [0.42, 0.26], [0.6, 0.32], [0.78, 0.18], [0.9, 0.09]]) { const g = out(seg(L / R, q, q + 0.22)); if (g <= 0) continue; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -R * q); c.lineTo(s * R * l * g * 0.82, -R * (q + l * g * 0.5)); c.stroke(); } } c.restore(); }
  c.lineWidth = w * 0.7; const h = out(seg(k, 0.35, 0.8)); for (const q of [0.24, 0.52]) { c.globalAlpha = h; c.beginPath(); for (let i = 0; i <= 6; i++) { const b = i * PI / 3 - PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * R * q, Math.sin(b) * R * q); } c.stroke(); } c.restore();
}

// ---- the scenes: each draws its planes and says how its glass and its air are lit ------------------------------------------------

const groundY = (x, y0, amp, seed) => y0 + amp * (Math.sin(x * 0.006 + seed) * 0.6 + Math.sin(x * 0.017 + seed * 2.1) * 0.3 + Math.sin(x * 0.041 + seed * 3.3) * 0.1);
function ground(c, y0, amp, seed) { c.beginPath(); c.moveTo(-500, 1700); for (let x = -500; x <= 1220; x += 8) c.lineTo(x, groundY(x, y0, amp, seed)); c.lineTo(1220, 1700); c.closePath(); c.fill(); }
const G0 = (t) => ({ uTime: t, uCam: [360, 640, 1], uRect: [-90, -150, 900, 1580], uCell: 62, uLead: 1.9, uSat: 0.7, uSkew: 0.12, uTint: [0.92, 0.98, 1.1], uLight: [360, 560], uLightR: 420, uLightI: 1, uAmb: 0.2, uLightCol: [0.72, 0.85, 1.0], uLight2: [0, 0], uLight2R: 100, uLight2I: 0, uLight2Col: MAGIC, uFrost: [0, 0, 0, 0], uFrost2: [0, 0, 0, 0], uAurora: 0, uFlash: 0 });
const C0 = (t) => ({ uTime: t, uLightS: [360, 560], uWind: [0.6, 1], uHaze: 0.5, uShaft: 0.8, uSnow: 0.45, uSeed: Math.round(t * FPS) % 251, uFarTint: [0.035, 0.04, 0.11] });
const SCRIPT = { style: 'italic', left: true, col: '#6fe3ff', space: 0.6 };

/** Her study in the wood: close, in profile, writing on the bark in frost. */
const NOTES = [['Too many', 470, 384], ['leaves.', 484, 428], ['See ch. 3.', 466, 482]];
function study(t, G, C) {
  const u = t, cam = [lerp(336, 362, io(seg(u, 0, 5.2))), lerp(600, 634, io(seg(u, 0, 5.2))), lerp(1.12, 1.0, io(seg(u, 0, 5.0)))]; const L = [250, 380];
  Object.assign(G, { uTexA: tex.crystal, uCam: cam, uCell: 74, uLight: L, uLightR: 420, uLightI: 1.5 * breath(t) * seg(u, -0.25, 0.8), uAmb: 0.26 }); const all = out(seg(u, 4.55, 5.2));
  G.uFrost = [560, 480, 60 + 330 * out(seg(u, 0.6, 4.6)) + 500 * inn(seg(u, 4.2, 5.2)), 0.95]; G.uFrost2 = [330, 210, 240 * io(seg(u, 0.2, 4.4)) + 900 * all, 0.6];
  Object.assign(C, { uLightS: toScreen(cam, L), uSnow: 0.35, uWind: [0.35, 0.8] }); for (const c of [far, mid, nearRaw, ice]) camSet(c, cam); camSet(glow, cam);
  // (the great trunk she writes on; others beyond)
  tree(far, 20, 1180, 1500, 60, 4, t, 0, 1); far.beginPath(); far.moveTo(440, 1500); far.bezierCurveTo(476, 1000, 446, 700, 456, 300); far.bezierCurveTo(462, 100, 440, -60, 400, -200); far.lineTo(900, -200); far.lineTo(900, 1500); far.closePath(); far.fill(); branch(far, 452, 60, PI + 0.5, 110, 36, 3, t, 0);
  // (three lines, the hand following the last letter)
  const times = [[0.5, 1.6], [1.85, 2.75], [3.05, 4.2]]; let pen = [470, 384], down = 0; NOTES.forEach(([s, x, y], i) => { const k = seg(u, ...times[i]); if (k > 0) { glow.save(); glow.globalCompositeOperation = 'lighter'; const p = words(glow, s, x, y, 36, k, SCRIPT); glow.restore(); pen = p; if (k < 1) down = 1; } if (i < 2 && k >= 1) { const n = NOTES[i + 1], m = io(seg(u, times[i][1], times[i + 1][0])); if (m < 1 && u < times[i + 1][0]) pen = [lerp(pen[0], n[1], m), lerp(pen[1], n[2], m) - 26 * Math.sin(m * PI)]; } });
  const lift = out(seg(u, 4.2, 4.7)); const wob = down * (3 * Math.sin(u * 31) + 2 * Math.sin(u * 19)); const s = 0.74, bx = -104, by = 262;
  const nx = (pen[0] - bx) / s - 98 * 0.98, ny = (pen[1] + wob - by) / s + 96 - 60 * lift; const nod = 0.03 * Math.sin(u * 1.7) + 0.02 * (pen[1] - 430) / 40;
  const p = bust(mid, glow, t, { x: bx, y: by, s, tilt: 0.05 + nod - 0.16 * lift, hand: [nx, ny, 0.03 * Math.sin(u * 7) * down], quill: true, wind: 0.8 });
  ember(glow, p.nib[0], p.nib[1], (down ? 17 : 8) * breath(t * 3), MAGIC, 0.9); mist(glow, ...p.mouth, 0.9, t, 2.4); G.uLight2 = [p.nib[0] / cam[2] + cam[0] - W / 2 / cam[2], p.nib[1] / cam[2] + cam[1] - H / 2 / cam[2]]; G.uLight2R = 130; G.uLight2I = 0.5;
  nearRaw.fillStyle = '#000'; branch(nearRaw, -50, 90, 0.35, 170, 40, 21, t, 0); mid.fillStyle = '#000'; ground(mid, 1104, 16, 5.2);
  return 9;
}

/** Where each ice spike stands, and when the cast reaches it. */
const SPIKES = Array.from({ length: 11 }, (_, i) => ({ x: 372 + i * 38 + 16 * rnd(i), h: [120, 210, 90, 290, 150, 380, 180, 110, 330, 160, 240][i], w: 22 + 20 * rnd(i + 5), l: 0.02 + 0.42 * rnd(i + 9), at: 8.62 + i * 0.045 }));
const SATYRS = [[2, 730, 1.15, 9, 0], [1, 850, 1.25, 10, 0.4], [3, 960, 1.15, 9, 0.8]];
/** The wood: her whole figure among the trees; the wood closing in; her cast; then the Last Reader. */
function wood(t, G, C) {
  const a = t - T.wood; const shake = 9 * Math.exp(-7 * Math.max(0, t - 9.75)) * (t > 9.75 ? 1 : 0) + 13 * Math.exp(-5 * Math.max(0, t - 13.25)) * (t > 13.25 ? 1 : 0) + 5 * Math.exp(-6 * Math.max(0, t - 11.35)) * (t > 11.35 ? 1 : 0) + 5 * Math.exp(-6 * Math.max(0, t - 12.05)) * (t > 12.05 ? 1 : 0);
  const cam = [lerp(330, 372, io(seg(t, 5.2, 9))) + shake * Math.sin(t * 61), lerp(690, 640, io(seg(t, 5.2, 8))) + shake * Math.cos(t * 53), lerp(1.16, 1.0, io(seg(t, 5.2, 8.2))) + 0.05 * io(seg(t, 12.4, 15))];
  const big = seg(t, 10.4, 12.6), L = [lerp(400, 430, big), lerp(600, 380, big)]; const menace = io(seg(t, 6.3, 7.6)) * (1 - 0.8 * io(seg(t, 9.75, 10.4))) + 0.7 * big;
  Object.assign(G, { uTexA: tex.snow, uCam: cam, uCell: 58, uLight: L, uLightR: lerp(430, 520, big), uLightI: (1.45 - 0.35 * menace) * breath(t), uAmb: 0.22, uTint: [0.88, 0.94, 1.12] });
  G.uFrost = [330, 640, 1500 * (1 - io(seg(t, 5.2, 6.4))) - 200 * seg(t, 5.2, 6.4), 0.95]; if (t > 8.6) { G.uFrost = [330, 1040, 620 * out(seg(t, 8.65, 9.3)) * (1 - 0.65 * seg(t, 10, 13)), 0.9]; }
  Object.assign(C, { uLightS: toScreen(cam, L), uSnow: 0.5 + 0.45 * big, uWind: [lerp(0.7, 2.6, big), 1 + 0.4 * big] }); for (const c of [far, mid, ice, nearRaw, glow]) camSet(c, cam);
  // (trees that lean in and close their hands)
  for (const [x, w, s] of [[96, 34, 2], [318, 26, 6], [462, 30, 9], [604, 40, 12]]) tree(far, x + (big ? 60 * big * Math.sign(x - 400) : 0), 1080, 1300, w, s, t, menace, x < 215 ? 1 : -1);
  // (her notes on their bark; they flicker as the wood objects)
  const obj = seg(t, 6.6, 7.4), fl = (i) => (1 - 0.75 * seg(t, 9.8, 11)) * (1 - 0.4 * obj * (0.5 + 0.5 * Math.sin(t * 9 + i * 2))); wipe([notes]); camSet(notes, cam); for (const [s, x, y, r, i, px] of [['sic.', 296, 640, -0.06, 0, 34], ['Cite this.', 404, 540, 0.05, 1, 30], ['Why?', 566, 628, -0.04, 2, 36], ['No.', 446, 706, 0.03, 3, 38], ['Unclear.', 536, 752, 0.05, 4, 30]]) { notes.save(); notes.translate(x + (big ? 60 * big * Math.sign(x - 400) : 0), y); notes.rotate(r); words(notes, s, 0, 0, px, seg(t, 5.6 + i * 0.16, 6.1 + i * 0.16), { ...SCRIPT, alpha: 0.85 * fl(i) }); notes.restore(); }
  // (eyes, opening between the trees)
  for (let i = 0; i < 7; i++) { const k = seg(t, 6.7 + 0.14 * i, 6.95 + 0.14 * i) * (1 - seg(t, 8.6, 8.9)); const blink = Math.abs(Math.sin(t * 0.9 + i * 1.7)) > 0.09 ? 1 : 0.1; const [x, y] = toScreen(cam, [[320, 800], [464, 836], [606, 812], [108, 700], [322, 930], [462, 966], [606, 930]][i]); for (const s of [-1, 1]) ember(glow, x + s * 10, y + s * 1.5 * (i % 2 ? 1 : -1), 7.5 * blink, [0.75, 0.72, 0.95], 0.8 * k, 1.5); }
  mid.fillStyle = '#000'; ground(mid, 1062, 16, 1.4);
  // (the satyrs' charge, till the ice has them)
  for (const [n, x0, sc, pace, d] of SATYRS) { const hit = 8.72 + d * 0.32, tt = Math.min(t, hit); const x = x0 + 190 - 300 * Math.max(0, tt - 7.2 - d * 0.15); if (t < 7.1 || t > 9.75) continue; const y = groundY(x, 1062, 16, 1.4) + 6; drawFrame(mid, img['satyr' + n], 8, tt * pace + d * 5, x, y - 7 * Math.abs(Math.sin(tt * 9 + d)), sc, true, 0.96);
    if (t > hit) { const g = out(seg(t, hit, hit + 0.16)); for (let j = 0; j < 4; j++) crystal(ice, x - 66 + j * 44, y + 8, (230 + 90 * rnd(j + n * 4)) * g, 38, (j - 1.5) * 0.07, 0.34); } }
  for (const s of SPIKES) { const g = back(seg(t, s.at, s.at + 0.2)); if (g > 0 && t < 9.75) crystal(ice, s.x, groundY(s.x, 1062, 16, 1.4) + 12, s.h * g, s.w, s.l, 0.56); }
  ice.save(); ice.globalCompositeOperation = 'destination-out'; ice.fillStyle = '#000'; ground(ice, 1056, 16, 1.4); ice.restore();
  if (t > 9.6 && t < 9.75) { G.uFlash = 0.06 * seg(t, 9.6, 9.75); }
  if (t >= 9.75 && t < 11.9) { const P = []; SPIKES.forEach((s, i) => { for (let j = 0; j < 5; j++) P.push([s.x + (rnd(i * 5 + j) - 0.5) * 40 + s.l * s.h * j / 5, 1060 - s.h * (j + 0.4) / 5, 11 + 15 * rnd(i + j * 3)]); }); shards(ice, glow, P, t - 9.75); }
  // (the oldest reader: he comes in two strides, plants his spear, and looks down)
  if (t > 10.4) { const st = back(seg(t, 10.5, 11.4)) * 0.55 + back(seg(t, 11.5, 12.1)) * 0.45, up = Math.sin(seg(t, 10.5, 11.4) * PI) + Math.sin(seg(t, 11.5, 12.1) * PI); const raise = io(seg(t, 12.5, 13.05)) * (1 - inn(seg(t, 13.1, 13.25))); const reach = io(seg(t, 13.7, 14.6));
    const m = drawPuppet(mid, RIGS.reader, { x: lerp(1010, 552, st), y: 1150 - 16 * up, scale: 0.6, flip: true, rot: -0.05 * up - 0.05 * reach, sy: 1 + 0.006 * Math.sin(t * 1.4), parts: { head: { rot: 0.2 * io(seg(t, 12.0, 12.6)) + 0.03 * Math.sin(t) + 0.08 * reach }, cloak: { wave: 1.6 }, spear: { rot: -0.16 * raise + 0.02 * Math.sin(t * 1.1), dy: -110 * raise } } }, t);
    const k = seg(t, 12.1, 12.4); for (const e of RIGS.reader.eyes) { const [x, y] = at(m.head, e); ember(glow, x, y, 9 * (1 + 0.8 * Math.sin(k * PI)), [0.78, 0.74, 1.0], k, 1.6); } const [mx, my] = at(m.head, [560, 222]); if (t > 12) mist(glow, mx, my, 1.5, t, 2.0, -1);
    if (t > 13.25 && t < 14.6) { const P = []; for (let i = 0; i < 18; i++) P.push([lerp(330, 480, rnd(i)), 1066, 7 + 9 * rnd(i + 3)]); shards(ice, glow, P, t - 13.25, { v: 360, g: 0.12 }); } }
  // (her: writing, then startled; the arm drawn back and thrown forward; then a step back, looking up)
  { const wr = 1 - io(seg(t, 6.3, 6.7)), wind = io(seg(t, 7.7, 8.4)), cast = back(seg(t, 8.45, 8.72)), rest = io(seg(t, 9.9, 10.6)), fear = io(seg(t, 11.4, 12.2)); const arm = lerp(lerp(lerp(1.72 + 0.05 * Math.sin(t * 13) * wr, 0.7, 1 - wr), -0.3, wind), 1.74, cast) * (1 - rest) + rest * lerp(0.3, 0.05, fear);
    const m = drawPuppet(mid, RIGS.witch, { x: 196 - 12 * wind * (1 - cast) + 18 * cast * (1 - rest) - 26 * fear, y: 1092, scale: 0.375, rot: -0.05 * wind * (1 - cast) + 0.07 * cast * (1 - rest) - 0.05 * fear, sy: 1 + 0.007 * Math.sin(t * 1.6), parts: { head: { rot: 0.05 * Math.sin(t * 1.3) + 0.12 * wr - 0.12 * cast * (1 - rest) - 0.24 * fear }, arm: { rot: arm, dx: 170 * sat(arm / 1.7), dy: 30 * sat(arm / 1.7) }, veil: { wave: 1 + 1.6 * cast * (1 - rest) + 1.4 * big, rot: 0.1 * cast * (1 - rest) }, veilR: { wave: 1 + 1.2 * big }, book: { rot: 0.04 * Math.sin(t * 1.1) + 1.35 * sat(arm / 1.5) - 0.1 * fear, dx: -60 * sat(arm / 1.5), dy: 60 * sat(arm / 1.5) } } }, t);
    const [hx, hy] = at(m.arm, [205, 120]); const pw = 0.5 + 0.5 * wind + 1.6 * cast * (1 - seg(t, 8.8, 9.6)); ember(glow, hx, hy, (13 + 26 * wind * (1 - rest)) * breath(t * 3), MAGIC, sat(pw) * (1 - 0.6 * rest)); G.uLight2 = [(hx - W / 2) / cam[2] + cam[0], (hy - H / 2) / cam[2] + cam[1]]; G.uLight2R = 150; G.uLight2I = 0.25 + 0.9 * wind * (1 - rest);
    if (t > 8.5 && t < 9.4) { const k = seg(t, 8.5, 8.9); for (let i = 0; i < 16; i++) { const q = sat(k * 1.5 - i * 0.03); if (q <= 0 || q >= 1) continue; const [x, y] = toScreen(cam, [lerp(330, 760, q), lerp(800, 1030, q * q) + 30 * Math.sin(i * 2.2)]); ember(glow, x, y, 16 * (1 - q), MAGIC, 1 - q); } }
    const [mx, my] = at(m.head, [650, 205]); mist(glow, mx, my, 0.42, t, 1.9); }
  // (her notes are on the trees: whoever stands before them hides them)
  notes.setTransform(1, 0, 0, 1, 0, 0); notes.globalCompositeOperation = 'destination-out'; notes.drawImage(mid.canvas, 0, 0); glow.save(); glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'lighter'; glow.drawImage(notes.canvas, 0, 0); glow.restore();
  nearRaw.fillStyle = '#000'; branch(nearRaw, -40, 250, 0.5 - 0.2 * menace, 170, 40, 31, t, menace); branch(nearRaw, 770, 330, PI - 0.35, 170, 44, 41, t, menace); for (let i = 0; i < 12; i++) { nearRaw.beginPath(); nearRaw.ellipse(i * 66 - 10, 1310 + 14 * rnd(i), 60, 44 + 24 * rnd(i + 4), 0, 0, 7); nearRaw.fill(); }
  return 8;
}

/** After her covers break: the Reader close, lunging; ice climbing him until he is a picture on the page. */
function lunge(t, G, C) {
  const tt = Math.min(t, 19.45), u = tt - T.burst; const cam = [430 - 14 * u, 600, 1.0 + 0.02 * u]; const L = [500, 470], froze = seg(t, 18.5, 19.5);
  Object.assign(G, { uTexA: tex.snow, uCam: cam, uCell: 66, uLight: L, uLightR: 520, uLightI: 1.35 * breath(tt), uAmb: 0.26, uTint: [0.86, 0.92, 1.14], uFrost: [560, 1180, 1250 * io(froze), 0.42] }); Object.assign(C, { uLightS: toScreen(cam, L), uSnow: 0.9 * (1 - 0.5 * froze), uWind: [2.4 * (1 - froze), 1], uFarTint: [0.05, 0.055, 0.16] });
  for (const c of [far, mid, ice, nearRaw, glow]) camSet(c, cam);   const go = back(seg(u, 0.1, 1.1)); far.fillStyle = '#000'; ground(mid, 1210, 14, 2.2);
  const pose = { x: lerp(730, 618, go), y: 1500, scale: 0.84, flip: true, rot: -0.1 * go, sy: 1, parts: { head: { rot: 0.22 + 0.05 * Math.sin(tt * 2) }, cloak: { wave: 2.2 * (1 - froze) }, spear: { rot: lerp(0.1, -0.3, go), dy: -40 * go } } };
  const m = drawPuppet(far, RIGS.reader, pose, tt);
  // (the ice climbs him with a broken edge: what it has taken is no longer a shadow but a figure of glass)
  if (froze > 0) { drawPuppet(ice, RIGS.reader, pose, tt); ice.globalCompositeOperation = 'source-in'; for (let k = 0; k < 1; k++) { const gr = ice.createLinearGradient(300, 200, 760, 1200); for (let q = 0; q <= 10; q++) gr.addColorStop(q / 10, `rgba(0,${Math.round(70 + 170 * rnd(q * 3 + 1))},0,0.5)`); ice.fillStyle = gr; } ice.fillRect(-400, -400, 1600, 2200);
    ice.globalCompositeOperation = 'destination-in'; ice.fillStyle = '#0f0'; const y0 = lerp(1260, 60, io(froze)); ice.beginPath(); ice.moveTo(-200, 1700); for (let i = 0; i <= 26; i++) ice.lineTo(-200 + i * 46, y0 + (i % 2 ? -70 : 60) * (0.5 + rnd(i))); ice.lineTo(1100, 1700); ice.closePath(); ice.fill(); ice.globalCompositeOperation = 'source-over';
  }
  for (const e of RIGS.reader.eyes) { const [x, y] = at(m.head, e); ember(glow, x, y, 13, [0.78, 0.74, 1.0], 1 - 0.85 * seg(t, 19.0, 19.4), 1.6); } if (froze < 0.4) mist(glow, ...at(m.head, [560, 222]), 1.9, tt, 1.6, -1);
  for (let i = 0; i < 9; i++) { const g = back(seg(t, 18.4 + i * 0.05, 18.75 + i * 0.05)); crystal(ice, 420 + i * 40, 1236, (90 + 170 * rnd(i + 5)) * g, 24 + 16 * rnd(i + 3), 0.3 * (rnd(i) - 0.5), 0.8); }
  return 8;
}

const KEEP = { x: 462, y: 400, s: 0.285 };
/** The new chapter: a winter night, the keep standing, her sign over it. */
function chapter(t, G, C) {
  const u = t - T.keep, cam = [lerp(372, 360, seg(u, 0, 6)), lerp(610, 640, io(seg(u, -1, 2.5))), lerp(1.12, 1.0, io(seg(u, -1.4, 2.6))) + 0.085 * io(seg(t, 24.2, 27.9))]; const L = [KEEP.x, 420], bloom = out(seg(t, 24.15, 25.6));
  Object.assign(G, { uTexA: tex.graveyard, uCam: cam, uCell: 52, uSat: 0.5, uLight: L, uLightR: 330, uLightI: 0.42 * breath(t), uAmb: 0.13, uTint: [0.6, 0.76, 1.25], uAurora: 0.85, uLight2: L, uLight2R: 260, uLight2I: 0.16 * bloom, uFrost: [KEEP.x, 420, 360 * bloom, 0.25] });
  Object.assign(C, { uLightS: toScreen(cam, L), uSnow: 0.55, uWind: [0.45, 0.7], uFarTint: [0.03, 0.045, 0.1], uShaft: 0.8 }); for (const c of [far, mid, ice, nearRaw, glow]) camSet(c, cam);
  far.beginPath(); far.moveTo(-300, 1500); for (let x = -300; x <= 1100; x += 16) far.lineTo(x, 960 - 150 * Math.abs(Math.sin(x * 0.0061 + 0.7)) - 60 * Math.abs(Math.sin(x * 0.017)) - 14 * rnd(x)); far.lineTo(1100, 1500); far.closePath(); far.fill();
  // (the keep on its crag, a flag of hers climbing its tallest tower)
  mid.fillStyle = '#000'; mid.drawImage(img.keep, KEEP.x - 621 * KEEP.s, KEEP.y, 1242 * KEEP.s, 1320 * KEEP.s); mid.beginPath(); mid.moveTo(270, 1500); for (const [x, y] of [[318, 1080], [330, 960], [322, 850], [344, 772], [376, 738], [576, 734], [612, 766], [642, 850], [650, 950], [690, 1040], [760, 1500]]) mid.lineTo(x, y); mid.closePath(); mid.fill();
  { const k = back(seg(t, 24.7, 25.4)), px = KEEP.x - 621 * KEEP.s + 618 * KEEP.s, py = KEEP.y + 8, hh = 78 * k; if (k > 0) { mid.fillRect(px - 2, py - hh, 4, hh + 10); mid.beginPath(); mid.moveTo(px, py - hh); for (let j = 0; j <= 8; j++) mid.lineTo(px + j * 10, py - hh + 6 * Math.sin(t * 5 - j * 0.8) * j / 8); for (let j = 8; j >= 0; j--) mid.lineTo(px + j * 10, py - hh + 40 - (j === 8 ? 14 : 0) + 6 * Math.sin(t * 5 - j * 0.8 - 0.4) * j / 8); mid.fill(); } }
  ground(mid, 1072, 22, 0.4);
  // (her, small, walking in to it: a glide with a step in it, then the arm lifted and held; the book closed at last)
  const walk = io(seg(t, 22.1, 23.7)), st = seg(t, 22.1, 23.7); const lift = back(seg(t, 23.75, 24.25)), nod = io(seg(t, 26., 26.7)); const x = lerp(-170, 158, walk), y = groundY(x, 1072, 22, 0.4) + 22 - 7 * Math.abs(Math.sin(st * PI * 4)) * (st < 1 ? 1 : 0);
  const m = drawPuppet(mid, RIGS.witch, { x, y, scale: 0.3, rot: 0.03 * Math.sin(st * PI * 4) - 0.03 * lift, sy: 1 + 0.007 * Math.sin(t * 1.6), parts: { head: { rot: 0.04 * Math.sin(t * 1.2) - 0.16 * lift + 0.2 * nod }, arm: { rot: lerp(lerp(0.2, 1.66, lift), 0.35, nod) + 0.03 * Math.sin(t * 2), dx: 170 * lift * (1 - nod), dy: 20 * lift }, veil: { wave: 1.2 + 0.8 * (1 - walk) }, book: { rot: 0.05 * Math.sin(t * 1.1) + 1.35 * lift * (1 - nod), dx: -60 * lift * (1 - nod), dy: 60 * lift * (1 - nod) } } }, t);
  const [hx, hy] = at(m.arm, [205, 120]); ember(glow, hx, hy, 15 * breath(t * 3), MAGIC, seg(t, 23.6, 23.9) * (1 - 0.6 * nod)); mist(glow, ...at(m.head, [650, 205]), 0.36, t, 2.3);
  // (her sign, drawn in light behind the keep; snow thrown from it)
  glow.save(); camSet(glow, cam); flake(glow, KEEP.x, 420, 182, seg(t, 24.05, 25.5), 0.05 * (t - 24.), 5, 0.6 * breath(t * 1.4)); glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'destination-out'; glow.drawImage(mid.canvas, 0, 0); glow.restore();
  if (t > 23.9) for (let i = 0; i < 16; i++) { const q = seg(t, 23.9 + i * 0.022, 24.4 + i * 0.022); if (q > 0 && q < 1) { const [ex, ey] = toScreen(cam, [KEEP.x, 420]); ember(glow, lerp(hx, ex, q), lerp(hy, ey, q) - 120 * Math.sin(q * PI) + 14 * Math.sin(i * 2), 9 * (1 - 0.6 * q), MAGIC, 0.9); } }
  // (its windows, lit one after another)
  for (let i = 0; i < 11; i++) { const [wx, wy] = [[0, 190], [-22, 250], [24, 262], [-64, 300], [66, 306], [-6, 318], [-108, 336], [108, 340], [-40, 352], [42, 356], [2, 372]][i]; const k = seg(t, 24.9 + i * 0.11, 25.15 + i * 0.11); if (k > 0) { const [ax, ay] = toScreen(cam, [KEEP.x + wx * 0.95, KEEP.y + wy * 0.86 - 10]); ember(glow, ax, ay, 5.5 * (1 + 0.5 * Math.sin(k * PI)) * breath(t * 1.5, i), [0.62, 0.86, 1.0], k, 0.65); } }
  nearRaw.fillStyle = '#000'; for (let i = 0; i < 12; i++) { nearRaw.beginPath(); nearRaw.ellipse(i * 66 - 10, 1320 + 14 * rnd(i + 7), 62, 40 + 26 * rnd(i + 2), 0, 0, 7); nearRaw.fill(); } for (const [px, h] of [[690, 250], [30, 190]]) { for (let k = 0; k < 5; k++) { nearRaw.beginPath(); nearRaw.moveTo(px, 1300 - h + k * h * 0.13); nearRaw.lineTo(px - 26 - k * 13, 1300 - h * 0.72 + k * h * 0.19); nearRaw.lineTo(px + 26 + k * 13, 1300 - h * 0.72 + k * h * 0.19); nearRaw.fill(); } }
  return 8;
}

function drawScene(n, fn, t) {
  wipe([far, mid, ice, nearRaw, near, glow]); const G = G0(t), C = C0(t); const blur = fn(t, G, C); near.filter = `blur(${blur}px)`; near.drawImage(nearRaw.canvas, 0, 0); near.filter = 'none';
  glx.scene(n, G, C, { uFar: far.canvas, uMid: mid.canvas, uIce: ice.canvas, uNear: near.canvas, uGlow: glow.canvas });
}

// ---- the book ----------------------------------------------------------------------------------------------------------------------

/** The covers: dark boards tooled in silver, the story's title across them. */
function bookCover() {
  const c = cover; const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#1b2140'); g.addColorStop(0.5, '#141935'); g.addColorStop(1, '#0a0d1e'); c.fillStyle = g; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 2600; i++) { c.fillStyle = `rgba(${rnd(i) > 0.5 ? '150,170,220' : '0,0,10'},${0.05 * rnd(i + 0.3)})`; c.fillRect(rnd(i + 1) * W, rnd(i + 2) * H, 2 + 9 * rnd(i + 3), 1.5); }
  c.strokeStyle = '#7f93bd'; c.fillStyle = '#7f93bd'; for (const [a, w] of [[74, 5], [88, 1.6]]) { c.lineWidth = w; c.strokeRect(a, a + 10, W - 2 * a, H - 2 * a - 170); }
  for (const [x, y, sx, sy] of [[88, 98, 1, 1], [632, 98, -1, 1], [88, 1022, 1, -1], [632, 1022, -1, -1]]) { c.save(); c.translate(x, y); c.scale(sx, sy); c.lineWidth = 3; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(0, 26 + k * 24); c.quadraticCurveTo(12 + k * 7, 12 + k * 7, 26 + k * 24, 0); c.stroke(); } poly(c, [[14, 14], [54, 26], [40, 40], [26, 54]]); c.fill(); c.restore(); }
  c.lineWidth = 2.4; for (const r of [196, 208]) { c.beginPath(); for (let i = 0; i <= 12; i++) { const b = i * PI / 6 - PI / 2, q = i % 2 ? r * 0.93 : r; c[i ? 'lineTo' : 'moveTo'](360 + Math.cos(b) * q, 640 + Math.sin(b) * q); } c.stroke(); }
  const s = layer(); flake(s, 360, 640, 170, 2, 0, 7, 1); s.globalCompositeOperation = 'source-in'; s.fillStyle = '#8ea3cc'; s.fillRect(0, 0, W, H); c.drawImage(s.canvas, 0, 0);
  const o = { font: 'Cinzel Decorative', weight: 700, col: '#a9bbdf', space: 5 }; words(c, 'THE ANNOTATED', 360, 270, 40, 2, o); words(c, 'WINTER', 360, 350, 66, 2, { ...o, weight: 900, space: 8 }); words(c, 'with corrections', 360, 930, 33, 2, { style: 'italic', col: '#8ea3cc' });
}
const PIECES = (() => { const nx = 9, ny = 15, P = []; for (let j = 0; j <= ny; j++) { P.push([]); for (let i = 0; i <= nx; i++) P[j].push([i * W / nx + (i % nx ? (rnd(i * 7 + j * 31) - 0.5) * 60 : 0), j * H / ny + (j % ny ? (rnd(i * 13 + j * 17 + 5) - 0.5) * 62 : 0)]); } const o = []; for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const q = [P[j][i], P[j][i + 1], P[j + 1][i + 1], P[j + 1][i]]; if (rnd(i + j * 9) > 0.45) o.push(q); else if (rnd(i * 3 + j) > 0.5) o.push([q[0], q[1], q[2]], [q[0], q[2], q[3]]); else o.push([q[0], q[1], q[3]], [q[1], q[2], q[3]]); } return o; })();
/** The covers in pieces: cracks of light first, then every piece thrown at us, turning to ice and to light as it falls. */
function burst(t) {
  const k0 = t - T.burst; PIECES.forEach((q, i) => { const cx = q.reduce((a, p) => a + p[0], 0) / q.length, cy = q.reduce((a, p) => a + p[1], 0) / q.length; const d = Math.hypot(cx - 360, cy - 600) / 760, k = k0 - 0.16 * d; const crack = seg(t, 16.35 + 0.7 * d, 16.6 + 0.7 * d);
    if (k <= 0) { if (t >= T.burst) { top.save(); poly(top, q); top.clip(); top.drawImage(cover.canvas, 0, 0); top.restore(); } if (crack > 0) { topGlow.save(); topGlow.globalCompositeOperation = 'lighter'; poly(topGlow, q); topGlow.lineWidth = 1.5 + 2 * crack; topGlow.strokeStyle = `rgba(110,215,255,${0.36 * crack})`; topGlow.stroke(); topGlow.restore(); } return; }
    const vx = (cx - 360) * (1.0 + rnd(i)), vy = (cy - 600) * 0.7 - 260 * rnd(i + 4), s = 1 + 0.9 * k * rnd(i + 2), x = cx + vx * k, y = cy + vy * k + 900 * k * k, a = (rnd(i + 6) - 0.5) * 5 * k, f = 1 - seg(k, 0.45 + 0.5 * rnd(i + 9), 0.95 + 0.6 * rnd(i + 9)); if (f <= 0 || y > 1500) return; const li = seg(k, 0.0, 0.5);
    top.save(); top.translate(x, y); top.rotate(a); top.scale(s, s * (0.55 + 0.45 * Math.abs(Math.cos(k * 5 + i)))); top.translate(-cx, -cy); poly(top, q); top.globalAlpha = f; top.save(); top.clip(); top.drawImage(cover.canvas, 0, 0); top.restore(); top.fillStyle = `rgba(96,132,232,${0.6 * li})`; top.fill(); const m = top.getTransform(); top.restore();
    topGlow.save(); topGlow.setTransform(m); topGlow.globalCompositeOperation = 'lighter'; poly(topGlow, q); topGlow.lineWidth = 2; topGlow.strokeStyle = `rgba(150,205,255,${0.45 * f})`; topGlow.stroke(); topGlow.fillStyle = `rgba(110,170,255,${0.13 * f * li})`; topGlow.fill(); topGlow.restore(); });
}
/** The Reader's hands on the boards: twigs hooked over the edge, pulling it to. */
function grip(edge, side, t, k) {
  if (k <= 0) return; top.save(); top.fillStyle = '#02030a'; for (let i = 0; i < 5; i++) { const y = 560 + i * 44 + 8 * Math.sin(i * 2), a = side > 0 ? PI + 0.12 * (i - 2) : 0.12 * (2 - i); let [x1, y1, a1] = limb(top, edge + side * 26, y, a, 74 + 16 * (i % 2), 26, 20, side * 0.5); const [x2, y2, a2] = limb(top, x1, y1, a1 + side * 0.4, 52, 21, 14, side * 0.9); limb(top, x2, y2, a2, 34, 14, 2, side * 0.8); } top.restore();
}

function frame(t) {
  wipe([top, topGlow, wordsUp]); const P = { uTime: t, uSeed: Math.round(t * FPS) % 251, uTurn: -1, uBend: 0, uShut: -1, uSeam: 0, uGust: t < 5.8 ? seg(t, 4.65, 5.8) : 0, uKick: [0, 0] };
  if (t < T.wood) drawScene(0, study, t); else if (t < T.shut + 0.05) drawScene(0, wood, t); else if (t >= T.burst - 0.05 && t < T.keep) drawScene(0, lunge, t); if (t >= T.turn && t < T.keep) drawScene(1, chapter, t); if (t >= T.keep) drawScene(0, chapter, t);
  // (the covers swing to, and slam)
  if (t > 13.95 && t < T.burst) { const k = seg(t, 14.0, T.shut), ph = 1.62 * (1 - (k < 0.55 ? 0.42 * io(k / 0.55) : 0.42 + 0.58 * inn((k - 0.55) / 0.45))); P.uShut = ph; const e = 360 * Math.cos(ph) * 1500 / (1500 - 360 * Math.sin(ph)); if (t < T.shut + 0.7) { if (t < 14.72) { grip(e, -1, t, 1); grip(W - e, 1, t, 1); } }
    const s = 16 * Math.exp(-8 * Math.max(0, t - T.shut)) * (t >= T.shut ? 1 : 0) + 3.5 * seg(t, 16.3, 17.2); P.uKick = [s * Math.sin(t * 71), s * Math.cos(t * 57)];
    // (then a thread of light in the seam; frost runs from it over the boards; they crack)
    const li = seg(t, 15.2, 17.2); P.uSeam = 0.9 * Math.pow(li, 1.6) * breath(t * 6) * (1 + 0.6 * seg(t, 16.9, 17.2)); if (t > 15.25) { flake(topGlow, 360, 640, 196, seg(t, 15.3, 16.6), 0, 4, 0.7 * seg(t, 15.3, 15.7)); for (let i = 0; i < 26; i++) { const s0 = 15.35 + 0.055 * i, k2 = out(seg(t, s0, s0 + 0.5)); if (k2 <= 0) continue; const y = 90 + 1010 * rnd(i + 3), sd = i % 2 ? 1 : -1; topGlow.save(); topGlow.globalCompositeOperation = 'lighter'; topGlow.strokeStyle = 'rgba(120,200,250,0.32)'; topGlow.lineWidth = 2; topGlow.beginPath(); let x = 360, yy = y, a = sd > 0 ? 0 : PI; topGlow.moveTo(x, yy); for (let j = 0; j < 9 * k2; j++) { a += (rnd(i * 9 + j) - 0.5) * 0.9; x += Math.cos(a) * 24; yy += Math.sin(a) * 24; topGlow.lineTo(x, yy); if (j % 2) { const b = a + (rnd(i + j) > 0.5 ? 0.9 : -0.9); topGlow.lineTo(x + Math.cos(b) * 17, yy + Math.sin(b) * 17); topGlow.moveTo(x, yy); } } topGlow.stroke(); topGlow.restore(); } burst(t); } }
  if (t >= T.burst && t < 19.4) { burst(t); const s = 14 * Math.exp(-6 * (t - T.burst)); P.uKick = [s * Math.sin(t * 71), s * Math.cos(t * 57)]; }
  // (she stands before the page: a finger raised, the leaf turned with it; then she is gone into the picture)
  if (t >= T.burst && t < 22.6) { const up = back(seg(t, 17.75, 18.4)), sw = io(seg(t, 19.7, 20.7)), gone = inn(seg(t, 21.4, 22.35)); const hx = lerp(lerp(700, 870, up), 720, sw), hy = lerp(lerp(1200, 560, up), 520, sw) - 60 * Math.sin(sw * PI) + 520 * inn(seg(t, 20.9, 21.5));
    const p = bust(top, topGlow, t, { x: -128 - 640 * gone, y: 318 + 60 * gone, s: 0.68, tilt: -0.07 + 0.05 * Math.sin(t * 1.5) * 0.5 - 0.1 * sw + 0.05 * gone, hand: [hx, hy, lerp(lerp(0.5, 0.05, up), -0.75, sw)], flick: up, wind: 1.5 - 0.8 * seg(t, 18, 19) + 1.2 * Math.sin(sw * PI) });
    ember(topGlow, ...p.nib, (12 + 16 * up + 12 * Math.sin(sw * PI)) * breath(t * 3), MAGIC, seg(t, 17.6, 18.0) * (1 - seg(t, 20.8, 21.2))); if (sw > 0 && sw < 1) for (let i = 1; i < 9; i++) { const q = io(seg(t - i * 0.03, 19.7, 20.7)); if (q > 0) ember(topGlow, p.nib[0] + (sw - q) * 260, p.nib[1] + 10 * Math.sin(i) + 60 * (sw - q), 13 * (1 - i / 9), MAGIC, 0.6 * (1 - i / 9)); } mist(topGlow, ...p.mouth, 0.85, t, 2.2); }
  if (t >= T.turn && t < T.keep) { const k = seg(t, T.turn, T.keep); P.uTurn = k < 0.25 ? 0.72 * (1 - Math.pow(1 - k / 0.25, 2)) * 1 : lerp(0.72, 1.9, Math.pow((k - 0.25) / 0.75, 1.15)); P.uBend = 0.9 * Math.sin(Math.min(1, k * 1.15) * PI); }
  legend(t); glx.page(P, { uCover: cover.canvas, uTop: top.canvas, uTopGlow: topGlow.canvas, uWords: wordsUp.canvas });
  return document.getElementById('film').toDataURL('image/png');
}

async function load() {
  const get = async (n) => createImageBitmap(await (await fetch(`work/${n}`)).blob()); glx = makeGL(document.getElementById('film'));
  for (const n of Object.keys(RIGS)) buildRig(RIGS[n], await get(`${n}.png`)); img.keep = await get('keep.png'); for (const k of [1, 2, 3]) img['satyr' + k] = await get(`satyr${k}.png`); for (const l of ['snow', 'crystal', 'graveyard', 'forest']) tex[l] = glx.tex(await get(`land-${l}.jpg`), true);
  await Promise.all(["40px 'IM Fell English'", "italic 40px 'IM Fell English'", "900 40px 'Cinzel Decorative'", "700 40px 'Cinzel Decorative'"].map((f) => document.fonts.load(f))); bookCover();
  window.FILM = { fps: FPS, total: T.end, frame, T }; window.ready = true;
}
load();
