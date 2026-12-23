// SHADOW-PLAY (README.md): the stage every shadow play is played on: the planes, the camera, small paper and light, trees, hair, ice, the words,
// and `play()`, which turns a film's scenes into `FILM.frame(t)`. A frame depends on its time alone: nothing here reads a clock.

import { makeGL } from './glass.js';
import { buildRig, drawPuppet, at, drawFrame } from './puppet.js';
export { drawPuppet, at, drawFrame };

export const W = 720, H = 1280, FPS = 30, PI = Math.PI;
export const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (u, a, b) => sat((u - a) / (b - a));
export const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3), inn = (x) => x * x * x;
/** Past its mark and back: how paper lands. */
export const back = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
/** Light that breathes. */
export const breath = (t, k = 0) => 1 + 0.05 * Math.sin(t * 1.3 + k) + 0.03 * Math.sin(t * 2.3 + k * 2.3);
/** A blow at `t0` dying away (for a shake), and a hump from a to b. */
export const jolt = (t, t0, size = 12, fall = 7) => (t < t0 ? 0 : size * Math.exp(-fall * (t - t0)));
export const hump = (t, a, b) => Math.sin(seg(t, a, b) * PI);

export const layer = () => new OffscreenCanvas(W, H).getContext('2d');
/** The planes, from the glass forward: `far` (hazed), `behind` (black, a glow climbing it), `mid` (black), `clear` (ice, water: the green channel is
 *  how thick), `nearRaw` (black, soft), `glow` (light); and before the whole picture `top`, `topGlow`, `wordsUp`; `cover` the book's boards; `spare`. */
export const far = layer(), behind = layer(), mid = layer(), clear = layer(), nearRaw = layer(), near = layer(), glow = layer(), top = layer(), topGlow = layer(), wordsUp = layer(), cover = layer(), spare = layer();
export const img = {}, tex = {}; let glx;
export const wipe = (cs) => { for (const c of cs) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.fillStyle = '#000'; c.strokeStyle = '#000'; } };
/** The camera [x, y, zoom] on a plane; `par` under 1 for what is farther, over 1 for what is nearer. */
export const camSet = (ctx, cam, par = 1) => { const z = cam[2]; ctx.setTransform(z, 0, 0, z, W / 2 - (360 + (cam[0] - 360) * par) * z, H / 2 - (640 + (cam[1] - 640) * par) * z); };
export const camAll = (cam, par = 1) => { camSet(far, cam, par); for (const c of [behind, mid, clear, glow]) camSet(c, cam); camSet(nearRaw, cam, 1.25); };
export const toScreen = (cam, [x, y]) => [(x - cam[0]) * cam[2] + W / 2, (y - cam[1]) * cam[2] + H / 2];
export const toScene = (cam, [x, y]) => [(x - W / 2) / cam[2] + cam[0], (y - H / 2) / cam[2] + cam[1]];
export const rgb = (c, a = 1) => `rgba(${c.map((v) => Math.round(255 * v)).join(',')},${a})`;

/** The glass as it starts; a scene changes what it needs (`Object.assign(G, {...})`). `uPat`: 0 free shards, 1 diamonds, 2 courses of blocks, 3 scales
 *  (`uRings` rings in each: waves), 4 hexagons, 5 a web round `uPatC`, 6 a maze. `uGrowKind`: 0 frost, 1 moss, 2 glowing cracks.
 *  `uGrow` where from [x, y], how far, how thick; `uHole` panes fallen out [x, y, radius, share]; `uNight` the panes turned to night, one by one, from [x, y] out to a radius, how much; `uBow` the glass pushed out towards us [x, y, radius, how far]; `uPull` the panes dragged in to a point, turning [x, y, radius, how hard]; `uDisc` a sun or moon [x, y, radius, brightness];
 *  `uRipple` light running out through the panes [x, y, radius, strength]. */
export const glass = (t) => ({ uTime: t, uMix: 0, uCam: [360, 640, 1], uRect: [-90, -150, 900, 1580], uPat: 0, uCell: 54, uLead: 2, uK: [1, 0.82], uSkew: 0, uWarp: 0, uFacet: 0, uBars: 0, uRings: 0, uPatC: [360, 500], uSat: 1.3, uPalMix: 0, uTint: [1, 1, 1], uPal0: [1, 1, 1], uPal1: [1, 1, 1], uPal2: [1, 1, 1], uPal3: [1, 1, 1], uLeadCol: [0, 0, 0],
  uLight: [360, 560], uLightR: 420, uLightI: 1.3, uAmb: 0.22, uLightCol: [1, 0.85, 0.6], uLight2: [0, 0], uLight2R: 120, uLight2I: 0, uLight2Col: [1, 1, 1], uReveal: [360, 640, 9000], uDark: [1, 0, 99999, 0], uCrack: 1, uStars: 0, uGrow: [0, 0, 0, 0], uGrow2: [0, 0, 0, 0], uGrowCol: [0.62, 0.78, 1], uGrowKind: 0, uAurora: 0, uAur1: [0.25, 0.85, 0.95], uAur2: [0.62, 0.35, 1], uFlash: 0, uFlashCol: [1, 1, 1], uHole: [0, 0, 0, 0], uBow: [0, 0, 1, 0], uPull: [0, 0, 1, 0], uNight: [0, 0, 0, 0], uHoleCol: [0.1, 0.1, 0.2], uDisc: [0, 0, 0, 1], uDiscCol: [1, 0.7, 0.4], uRipple: [0, 0, 0, 0] });
/** The air as it starts. `uWK` the weather (1 snow, 2 rain, 3 embers, 4 leaves, 5 sand, 6 fireflies), `uW` how much (0 to 1), `uWCol` its colour. */
export const air = (t) => ({ uTime: t, uLightS: [360, 560], uWind: [0.5, 1], uHaze: 0.5, uShaft: 0.8, uSeed: Math.round(t * FPS) % 251, uFarTint: [0.06, 0.05, 0.08], uFarDark: 0, uFog: [0, 1, 0], uFogCol: [0.2, 0.045, 0.02], uW: 0, uWK: 0, uWCol: [0.42, 0.5, 0.66], uClearTint: [0.4, 0.75, 1] });

/** A closed outline as the path. */
export const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
/** A burning point on a glow plane. */
export function ember(c, x, y, r, col, k = 1, wide = 1) {
  if (k <= 0 || r <= 0) return; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(wide, 1);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r), s = (a, w) => `rgba(${col.map((v) => Math.round(255 * lerp(v, 1, w))).join(',')},${a * Math.min(1, k)})`;
  g.addColorStop(0, s(1, 0.8)); g.addColorStop(0.35, s(0.9, 0.2)); g.addColorStop(1, s(0, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
}
/** The same at a place in the scene (as the plane's camera stands), not on the screen; `ember`, `mist` and `fire` take the screen's (`toScreen`, `at`). */
export function light(c, x, y, r, col, k = 1, wide = 1) { const m = c.getTransform(), z = Math.hypot(m.a, m.b); ember(c, m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f, r * z, col, k, wide); }
/** Breath in the cold: a few soft puffs leaving a mouth, spreading as they go. */
export function mist(c, x, y, s, t, every, dir = 1, col = [0.42, 0.52, 0.72]) {
  for (let n = 0; n < 2; n++) { const p = ((t / every + n * 0.5) % 1); for (let i = 0; i < 5; i++) { const a = p * 1.15 - i * 0.05; if (a <= 0 || a >= 1) continue;
    ember(c, x + dir * s * (12 + 120 * out(a) + 10 * i), y + s * (6 - 26 * a + 7 * Math.sin(i * 2 + t)), s * (12 + 46 * a), col, 0.055 * Math.sin(a * PI), 1.4); } }
}
/** A tapering limb along a bent line; hands back its end. */
export function limb(c, x, y, a, len, w0, w1, bend) {
  const n = 10, L = [], R = []; let px = x, py = y, an = a; for (let i = 0; i <= n; i++) { const w = lerp(w0, w1, i / n) / 2; L.push([px - Math.sin(an) * w, py + Math.cos(an) * w]); R.push([px + Math.sin(an) * w, py - Math.cos(an) * w]); if (i < n) { an += bend / n; px += Math.cos(an) * len / n; py += Math.sin(an) * len / n; } }
  poly(c, [...L, ...R.reverse()]); c.fill(); return [px, py, an];
}
/** A branch that forks into twigs like a hand; `k` closes the hand towards `aim`. */
export function branch(c, x, y, a, len, w, seed, t, k, depth = 0) {
  const sway = 0.05 * Math.sin(t * 1.2 + seed * 3.1 + depth); const [ex, ey, ea] = limb(c, x, y, a + sway, len, w, w * 0.55, (rnd(seed) - 0.5) * 1.1 + k * 0.5 * (rnd(seed + 5) - 0.2)); if (depth > 2) return;
  const n = depth === 0 ? 3 : 2; for (let i = 0; i < n; i++) branch(c, ex, ey, ea + (i - (n - 1) / 2) * (0.75 - 0.25 * k) + (rnd(seed + i * 7 + 1) - 0.5) * 0.5, len * (0.55 + 0.2 * rnd(seed + i + 2)), w * 0.52, seed + i * 3.7 + 11, t, k, depth + 1);
}
export function tree(c, x, y, h, w, seed, t, k, dir) {
  const lean = (rnd(seed) - 0.5) * 0.24; poly(c, [[x - w * 1.5, y + 30], [x - w * 0.62, y - h * 0.12], [x - w * 0.42 + lean * h, y - h], [x + w * 0.42 + lean * h, y - h], [x + w * 0.62, y - h * 0.12], [x + w * 1.6, y + 30]]); c.fill();
  for (let i = 0; i < 6; i++) { const q = 0.34 + 0.12 * i + 0.05 * rnd(seed + i), s = i % 2 ? 1 : -1, toward = lerp(s, dir, k * (s === dir ? 1 : 0.0)); branch(c, x + lean * h * q, y - h * q, (toward > 0 ? -0.55 : PI + 0.55) + k * (dir > 0 ? 0.55 : -0.55) * (s === dir ? 1 : 0), h * (0.11 + 0.05 * rnd(seed + i + 9)) * (1 + 0.5 * k * (s === dir ? 1 : 0)), w * 0.34, seed + i * 13, t, k * (s === dir ? 1 : 0.2)); }
}
/** Words lit a letter after another. */
export function words(c, str, x, y, px, k, o = {}) {
  c.save(); c.font = `${o.style ?? ''} ${o.weight ?? 400} ${px}px '${o.font ?? 'IM Fell English'}'`; c.textBaseline = 'alphabetic'; c.letterSpacing = `${o.space ?? 1}px`; let cx = o.left ? x : x - c.measureText(str).width / 2; const n = str.length; c.fillStyle = o.col ?? '#cfe8ff'; let pen = [cx, y];
  for (let i = 0; i < n; i++) { const a = sat(k * (n + 3) - i), w = c.measureText(str[i]).width; if (a > 0) { c.globalAlpha = a * (o.alpha ?? 1); c.fillText(str[i], cx, y); pen = [cx + w * a, y]; } cx += w; } c.restore(); return pen;
}
/** A lock of hair: held at one end, curling, the wind a little later along it. */
export function lock(c, x, y, a, len, w, curl, t, k, wind = 1) {
  const n = 14, L = [], R = []; let px = x, py = y, an = a; for (let i = 0; i <= n; i++) { const q = i / n, wd = w * (1 - q) * (0.55 + 0.45 * Math.sin(q * PI)) + 0.8; const aa = an + wind * 0.22 * q * Math.sin(t * 2.1 - q * 2.6 + k); L.push([px - Math.sin(aa) * wd, py + Math.cos(aa) * wd]); R.push([px + Math.sin(aa) * wd, py - Math.cos(aa) * wd]); an += curl / n * (0.5 + 1.2 * q); px += Math.cos(aa) * len / n; py += Math.sin(aa) * len / n; }
  poly(c, [...L, ...R.reverse()]); c.fill();
}
/** One crystal of ice standing at (x, y): three cut faces of different thickness (the green channel is how thick). */
export function crystal(c, x, y, h, w, lean, a = 0.86) {
  if (h < 2) return; const tx = x + lean * h, face = (pts, g) => { poly(c, pts); c.fillStyle = `rgba(0,${g},0,${a})`; c.fill(); };
  face([[x - w, y], [x - w * 0.86 + lean * h * 0.62, y - h * 0.66], [tx, y - h], [x - w * 0.15 + lean * h * 0.5, y - h * 0.5], [x - w * 0.2, y]], 236); face([[x - w * 0.2, y], [x - w * 0.15 + lean * h * 0.5, y - h * 0.5], [tx, y - h], [x + w * 0.42 + lean * h * 0.55, y - h * 0.56], [x + w * 0.4, y]], 150); face([[x + w * 0.4, y], [x + w * 0.42 + lean * h * 0.55, y - h * 0.56], [tx, y - h], [x + w * 0.9 + lean * h * 0.62, y - h * 0.62], [x + w, y]], 70);
}
/** Ice broken: its pieces thrown, falling, each turning to light and going out. `k` seconds since it broke. */
export function shards(c, g, pts, k, o = {}) {
  const tint = o.col ?? [0.59, 0.88, 1];
  if (k <= 0) return; for (let i = 0; i < pts.length; i++) { const [x, y, s] = pts[i], a = -PI / 2 + (rnd(i * 3.1) - 0.5) * 2.6, v = (o.v ?? 240) * (0.4 + rnd(i + 0.5)); const px = x + Math.cos(a) * v * k, py = y + Math.sin(a) * v * k + 520 * k * k * 0.5, r = s * (1 - 0.35 * seg(k, 0.5, 1.7)), an = rnd(i) * 7 + (rnd(i + 8) - 0.5) * 9 * k, f = 1 - seg(k, 0.55 + 0.7 * rnd(i + 4), 1.1 + 0.8 * rnd(i + 4)); if (f <= 0) continue;
    const P = [0, 1, 2, 3].map((j) => { const b = an + j * 1.57 + (rnd(i * 7 + j) - 0.5) * 0.9, q = r * (j % 2 ? 0.45 : 1); return [px + Math.cos(b) * q, py + Math.sin(b) * q]; });
    if (c) { poly(c, P); c.fillStyle = `rgba(0,${Math.round(90 + 150 * rnd(i + 2))},0,${0.8 * f})`; c.fill(); } g.save(); g.globalCompositeOperation = 'lighter'; poly(g, P); g.fillStyle = `rgba(${tint.map((v) => Math.round(v * 255)).join(',')},${(o.g ?? 0.4) * f * (0.4 + 0.6 * seg(k, 0.1, 0.7)) * (0.6 + 0.4 * Math.sin(k * 14 + i))})`; g.fill(); g.restore(); }
}
/** A snowflake drawn in light, arm by arm. */
export function flake(c, x, y, R, k, rot, w = 5, a = 1, col = '110,220,255') {
  if (k <= 0) return; c.save(); c.translate(x, y); c.rotate(rot); c.lineCap = 'round'; c.globalCompositeOperation = 'lighter'; c.strokeStyle = `rgba(${col},${a})`;
  for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * PI / 3); const L = R * out(sat(k * 1.5 - i * 0.07)); c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -L); c.stroke(); c.lineWidth = w * 0.7;
    for (const [q, l] of [[0.24, 0.14], [0.42, 0.26], [0.6, 0.32], [0.78, 0.18], [0.9, 0.09]]) { const g = out(seg(L / R, q, q + 0.22)); if (g <= 0) continue; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -R * q); c.lineTo(s * R * l * g * 0.82, -R * (q + l * g * 0.5)); c.stroke(); } } c.restore(); }
  c.lineWidth = w * 0.7; const h = out(seg(k, 0.35, 0.8)); for (const q of [0.24, 0.52]) { c.globalAlpha = h; c.beginPath(); for (let i = 0; i <= 6; i++) { const b = i * PI / 3 - PI / 2; c[i ? 'lineTo' : 'moveTo'](Math.cos(b) * R * q, Math.sin(b) * R * q); } c.stroke(); } c.restore();
}
export const groundY = (x, y0, amp, seed) => y0 + amp * (Math.sin(x * 0.006 + seed) * 0.6 + Math.sin(x * 0.017 + seed * 2.1) * 0.3 + Math.sin(x * 0.041 + seed * 3.3) * 0.1);
export function ground(c, y0, amp, seed) { c.beginPath(); c.moveTo(-500, 1700); for (let x = -500; x <= 1220; x += 8) c.lineTo(x, groundY(x, y0, amp, seed)); c.lineTo(1220, 1700); c.closePath(); c.fill(); }

/** The ice (or any clear stuff) made of whatever is drawn by `draw`: a figure turned to glass, up to `alpha` thick. */
export function toClear(draw, alpha = 0.5) {
  wipe([spare]); spare.setTransform(clear.getTransform()); draw(spare); spare.setTransform(1, 0, 0, 1, 0, 0); spare.globalCompositeOperation = 'source-in'; const g = spare.createLinearGradient(0, 0, W, H); for (let q = 0; q <= 10; q++) g.addColorStop(q / 10, `rgba(0,${Math.round(70 + 170 * rnd(q * 3 + 1))},0,${alpha})`); spare.fillStyle = g; spare.fillRect(0, 0, W, H); clear.save(); clear.setTransform(1, 0, 0, 1, 0, 0); clear.drawImage(spare.canvas, 0, 0); clear.restore();
}
/** Light on `glow` hidden wherever the middle plane stands before it. Call after the figures, before their own lights. */
export function hideBehindMid() { glow.save(); glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'destination-out'; glow.drawImage(mid.canvas, 0, 0); glow.restore(); }
/** A flame at (x, y) on the canvas, `s` high: tongues of three heats, licking, each on its own time. */
export function fire(c, x, y, s, t, k = 0, col = [1, 0.5, 0.1]) {
  c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'lighter';
  for (const [hot, al, big] of [[0, 0.26, 1], [0.4, 0.34, 0.72], [0.9, 0.7, 0.42]]) {
    c.fillStyle = rgb(col.map((v) => lerp(v, 1, hot * 0.75)), al); c.beginPath();
    for (let j = 0; j < 5; j++) { const q = (j - 2) / 2, f = 0.5 + 0.5 * Math.sin(t * (6.3 + j) + k * 3.1 + j * 2.4), h = s * big * (1 - 0.42 * q * q) * (0.66 + 0.4 * f), w = s * big * 0.17, bx = x + q * s * 0.27 * big, tip = bx + s * 0.09 * Math.sin(t * 7.7 + j * 1.9 + k) - q * s * 0.1;
      c.moveTo(bx - w, y); c.bezierCurveTo(bx - w * 1.5, y - h * 0.4, tip - w * 0.5, y - h * 0.62, tip, y - h); c.bezierCurveTo(tip + w * 0.3, y - h * 0.6, bx + w * 1.6, y - h * 0.42, bx + w, y); c.quadraticCurveTo(bx, y + s * 0.07 * big, bx - w, y); }
    c.fill(); }
  c.restore();
}
/** A banner on a pole: cloth `w` by `h` from (x, y) up the pole, waving; `cut` its end (0 square, 1 swallow-tailed, 2 torn). */
export function banner(c, x, y, pole, w, h, t, k = 0, cut = 1, amp = 8) {
  c.fillRect(x - 3, y - pole, 6, pole); const f = (j, o) => amp * Math.sin(t * 4.5 - j * 0.7 + k + o) * j / 9; c.beginPath(); c.moveTo(x, y - pole + 4); for (let j = 0; j <= 9; j++) c.lineTo(x + j * w / 9, y - pole + 4 + f(j, 0)); if (cut === 1) c.lineTo(x + w * 0.78, y - pole + 4 + h / 2 + f(8, 0.3)); if (cut === 2) for (let q = 1; q < 6; q++) c.lineTo(x + w * (q % 2 ? 0.8 : 1.02), y - pole + 4 + h * q / 6 + f(9, 0.3)); for (let j = 9; j >= 0; j--) c.lineTo(x + j * w / 9, y - pole + 4 + h + f(j, 0.6)); c.closePath(); c.fill();
}

// ---- the words -------------------------------------------------------------------------------------------------------------------

/** The captions: [lines, first letter, begins to leave, gone, colour?]. On the screen, over everything, whole from the last letter till they go. */
function legend(t, list, o) {
  for (const [lines, t0, t1, t2, col] of list) { const a = 1 - seg(t, t1, t2); if (t < t0 || a <= 0) continue; const total = lines.join('').length; let done = 0; const d = Math.min(1.5, (o.pace ?? 0.045) * total);
    lines.forEach((s, i) => { const s0 = t0 + d * done / total, s1 = t0 + d * (done + s.length) / total; done += s.length; const k = seg(t, s0, s1); if (k > 0) words(wordsUp, s, 360, (o.y ?? (lines.length > 1 ? 1146 : 1172)) + i * 52, o.px ?? 42, k, { space: 1.5, alpha: a, col: col ?? o.col, style: o.style }); }); }
}
/** A name in the game's titling face, with a small line over or under it: { over, name, under, t0, t1, t2, y, px, col, sub, pace }. */
export function nameplate(t, n) {
  const a = 1 - seg(t, n.t1, n.t2); if (t < n.t0 || a <= 0) return; const px = n.px ?? 62, qk = n.pace ?? 1, k = seg(t, n.t0, n.t0 + 0.6 * qk), k2 = seg(t, n.t0 + 0.35 * qk, n.t0 + 1.0 * qk), f = { font: 'Cinzel Decorative', weight: 900, space: 2, col: n.col ?? '#ffd58a', alpha: a };
  wordsUp.save(); wordsUp.font = `900 ${px}px 'Cinzel Decorative'`; wordsUp.letterSpacing = '2px'; const w = wordsUp.measureText(n.name).width; wordsUp.restore(); const fit = Math.min(px, px * 505 / w); words(wordsUp, n.name, 360, n.y, fit, k, f);
  const s = { font: 'Cinzel Decorative', weight: 700, space: 3, col: n.sub ?? '#e9d9b8', alpha: a }; const line = (str, y) => { wordsUp.save(); wordsUp.font = "700 25px 'Cinzel Decorative'"; wordsUp.letterSpacing = '3px'; const lw = wordsUp.measureText(str).width; wordsUp.restore(); words(wordsUp, str, 360, y, Math.min(25, 25 * 530 / lw), k2, s); }; if (n.over) line(n.over, n.y - fit * 0.95); if (n.under) line(n.under, n.y + 42);
}

// ---- the play --------------------------------------------------------------------------------------------------------------------

/** Draw a scene onto page `n`: `fn(t, G, A)` draws on the planes, changes the glass (G) and the air (A), and may hand back the near plane's blur. */
export function scene(n, fn, t) {
  wipe([far, behind, mid, clear, nearRaw, near, glow]); const G = glass(t), A = air(t); const blur = fn(t, G, A) ?? 8; near.filter = `blur(${blur}px)`; near.drawImage(nearRaw.canvas, 0, 0); near.filter = 'none'; G.uTexB = G.uTexB ?? G.uTexA;
  glx.scene(n, G, A, { uFar: far.canvas, uBack: behind.canvas, uMid: mid.canvas, uClear: clear.canvas, uNear: near.canvas, uGlow: glow.canvas });
}
/** A film: { length, rigs, scenes: [[from, to, fn]], before(t, P), captions, words, names, ready }. `before` draws what stands before the picture and
 *  works the page (P: `uKick` a shake [x, y], `uTurn`, `uShut`, `uSeam`, `uGust`, `uFade` with their colours); it may call `scene(1, fn, t)` for
 *  the page under this one. Figures, strips and lands come from the folder's film.json by name (`img`, `tex`, and `rigs`). */
export async function play(film) {
  const get = async (n) => createImageBitmap(await (await fetch(`work/${n}`)).blob()), cfg = await (await fetch('film.json')).json(); glx = makeGL(document.getElementById('film'));
  for (const n of [...Object.keys(cfg.figures ?? {}), ...Object.keys(cfg.strips ?? {}), ...Object.keys(cfg.lights ?? {}), ...Object.keys(cfg.pierced ?? {}), ...Object.keys(cfg.borrow ?? {})]) img[n] = await get(`${n}.png`); for (const n of cfg.lands ?? []) tex[n] = glx.tex(await get(`land-${n}.jpg`), true); for (const [n, rig] of Object.entries(film.rigs ?? {})) buildRig(rig, img[rig.img ?? n]);
  await Promise.all(["40px 'IM Fell English'", "italic 40px 'IM Fell English'", "900 40px 'Cinzel Decorative'", "700 40px 'Cinzel Decorative'"].map((f) => document.fonts.load(f))); film.ready?.();
  const frame = (t) => {
    wipe([top, topGlow, wordsUp]); const P = { uTime: t, uSeed: Math.round(t * FPS) % 251, uTurn: -1, uBend: 0, uShut: -1, uSeam: 0, uSeamCol: [0.55, 0.85, 1], uGust: 0, uGustCol: [0.42, 0.54, 0.86], uFade: 0, uFadeCol: [0, 0, 0], uKick: [0, 0] };
    const sc = film.scenes.find(([a, b]) => t >= a && t < b) ?? film.scenes[film.scenes.length - 1]; scene(0, sc[2], t); film.before?.(t, P); legend(t, film.captions ?? [], film.words ?? {}); for (const n of film.names ?? []) nameplate(t, n);
    glx.page(P, { uCover: cover.canvas, uTop: top.canvas, uTopGlow: topGlow.canvas, uWords: wordsUp.canvas }); return document.getElementById('film').toDataURL('image/png');
  };
  window.FILM = { fps: film.fps ?? FPS, total: film.length, frame }; window.ready = true;
}
