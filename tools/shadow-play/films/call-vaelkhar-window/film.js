// CALL-VAELKHAR-WINDOW, "He Comes Through the Window": a host drawn up before a wall of violet and gold glass; a winged shadow behind it, each time larger; two yellow eyes; chains through the panes, and the men who pull on
// them pull him in; he bursts through, the window on his wings; the violet fire, the host dragged back through the hole; his jaws. `window.js` is the glass and the light; `prep.py` cuts him.
import { nameplate, wipe, wordsUp, sat, lerp, seg, io, out, inn, rnd, hump, jolt } from '/kit/engine.js';
import { W, H, panes, camera, stage } from './window.js';

const FPS = 24, LONG = 9.6, C = [0, -170];
/** When each part begins. */
const T = { eyes: 3.0, chains: 4.1, burst: 6.0, roar: 7.0, jaws: 8.45 };
const img = {}, cv = (w = W, h = H) => new OffscreenCanvas(w, h).getContext('2d'), back = cv(W / 2, H / 2), him = cv(), men = cv(), fore = cv(), dust = cv(), fire = cv(W / 4, H / 4);
const clear = (c, col) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.clearRect(0, 0, c.canvas.width, c.canvas.height); if (col) { c.fillStyle = col; c.fillRect(0, 0, c.canvas.width, c.canvas.height); } };
const GLASS = panes(C);

/** The light behind the wall: a furnace, and what stands between it and the glass (`shades`: drawn black on it, each `blur` soft). */
function furnace(P, t, k, shades = []) {
  clear(back, '#07030c'); back.setTransform(0.5, 0, 0, 0.5, 0, 0); const [x, y, s] = P(C[0], C[1] + 60, -260), br = 1 + 0.05 * Math.sin(t * 5.1) + 0.03 * Math.sin(t * 11.7); const g = back.createRadialGradient(x, y, 0, x, y, 1050 * s); const q = (v) => Math.round(v * k * br);
  g.addColorStop(0, `rgb(${q(255)},${q(226)},${q(168)})`); g.addColorStop(0.17, `rgb(${q(250)},${q(172)},${q(86)})`); g.addColorStop(0.38, `rgb(${q(214)},${q(104)},${q(62)})`); g.addColorStop(0.66, `rgb(${q(128)},${q(58)},${q(92)})`); g.addColorStop(1, `rgb(${q(52)},${q(22)},${q(58)})`); back.fillStyle = g; back.fillRect(0, 0, W, H);
  for (const { draw, blur, a = 1 } of shades) { back.save(); back.globalAlpha = a; back.filter = blur ? `blur(${blur}px)` : 'none'; draw(back); back.restore(); }
}
/** One of his paintings as a flat shade, its middle at a place on the screen. */
const shade = (n, x, y, s, rot = 0, flip = 1) => (c) => { c.translate(x, y); c.rotate(rot); c.scale(s * flip, s); c.drawImage(img[n + '#'], -img[n].width / 2, -img[n].height / 2); };

/** Him on the wing, seen from below as a shade on the glass: horns, body, tail and two great scalloped wings; `beat` -1 (down) to 1 (up). */
const flight = (x, y, s, beat, bank = 0) => (c) => {
  c.translate(x, y); c.rotate(bank); c.scale(s, s); c.fillStyle = '#040107'; for (const d of [-1, 1]) { c.save(); c.scale(d, 1); c.rotate(-0.22 * beat); c.beginPath(); c.moveTo(0, -20); c.quadraticCurveTo(110, -40, 200, -150); c.lineTo(222, -178); c.lineTo(226, -250); c.lineTo(256, -184); c.quadraticCurveTo(470, -200, 640, 10); c.quadraticCurveTo(520, -44, 470, 150); c.quadraticCurveTo(404, 4, 330, 236); c.quadraticCurveTo(262, 40, 196, 250); c.quadraticCurveTo(150, 90, 60, 160); c.lineTo(0, 130); c.fill(); c.restore(); }
  c.beginPath(); c.moveTo(-46, -60); c.quadraticCurveTo(-62, 120, -22, 250); c.quadraticCurveTo(30, 360, 6, 470); c.lineTo(34, 520); c.lineTo(34, 440); c.quadraticCurveTo(62, 340, 26, 240); c.quadraticCurveTo(66, 110, 46, -60); c.fill(); c.beginPath(); c.moveTo(-40, -20); c.quadraticCurveTo(-26, -170, -30, -260); c.lineTo(30, -260); c.quadraticCurveTo(26, -170, 40, -20); c.fill(); c.drawImage(img['face#'], 180, 60, 1180, 960, -165, -470, 330, 268);
};
/** The wall at a moment, as panes for the stage: `bulge` towards us, `crack` gold in the lead, `gone` seconds since it burst (under 0: whole), `reach` how far out it breaks, `drawn` how far it has been drawn back in. */
function wall(P, { bulge = 0, crack = 0, gone = -1, reach = 620, drawn = 0, lit = 1, shake = 0, pull = [], holes = [], t = 0 }) {
  const near = [], far = []; for (const p of GLASS) { if (holes.some(([x, y]) => Math.hypot(p.cx - x, p.cy - y) < 30)) continue;
    const dx = p.cx - C[0], dy = p.cy - C[1], r = Math.max(1, p.r), ux = dx / r, uy = dy / r, e = Math.exp(-(r * r) / (330 * 330)); let z = bulge * e; for (const [hx, hy, k] of pull) z += k * Math.exp(-((p.cx - hx) ** 2 + (p.cy - hy) ** 2) / 9000);
    const slope = (2 * r / (330 * 330)) * bulge * e, late = r / 2600 + 0.05 * p.s, own = gone - late, free = own > 0 && r < reach * (0.82 + 0.32 * rnd(p.n + 21)); let ox = 0, oy = 0, oz = z, ax = -uy, ay = ux, rot = Math.atan(slope) * 0.9, size = 1 - 0.05 * crack * e, loose = 0, face = 0, L = lit;
    if (free) { const f = (1 - Math.exp(-2.4 * own)) / 2.4, v = 260 + 620 * rnd(p.n + 5), w = (1500 + 2600 * rnd(p.n + 9)) * (0.35 + 0.65 * Math.exp(-r / 520)); ox = ux * v * f * 1.5; oy = uy * v * f * 1.3 + 260 * own * own; oz = z + w * f * 0.62; const turn = (rnd(p.n + 13) - 0.5) * 9; rot += turn * f; ax = Math.cos(p.n * 2.4); ay = Math.sin(p.n * 2.4); loose = sat(own * 9); face = Math.abs(Math.cos(rot * 1.4 + p.s * 6)); L = 1; }
    if (drawn > 0 && free) { const q = inn(sat(drawn * 1.5 - 0.5 * p.s)), a = q * 2.6; const X = p.cx + ox - C[0], Y = p.cy + oy - C[1]; ox = (X * Math.cos(a) - Y * Math.sin(a)) * (1 - q) + C[0] - p.cx; oy = (X * Math.sin(a) + Y * Math.cos(a)) * (1 - q) + C[1] - p.cy; oz = lerp(oz, -700, q); size *= 1 - 0.5 * q; }
    const jx = shake * (rnd(p.n + Math.floor(t * 24)) - 0.5) * e, c = Math.cos(rot), s = Math.sin(rot); const at = (x, y) => { x = (x - p.cx) * size; y = (y - p.cy) * size; const d = x * ax + y * ay, px = ax * d, py = ay * d, qx = x - px, qy = y - py, side = -x * ay + y * ax; return P(p.cx + ox + jx + px + qx * c, p.cy + oy + jx + py + qy * c, oz + side * s); };
    const [, , sz, depth] = P(p.cx + ox, p.cy + oy, oz); if (free && (oz > 1180 || sz > 7)) continue; const seam = sat(crack * (1.35 * Math.exp(-r / 420) + 0.55 * (rnd(p.n + 31) < 0.35 ? 1 : 0) * Math.exp(-r / 700)) * (0.7 + 0.5 * rnd(p.n + 2)));
    (free && oz > 300 ? near : far).push({ p, at, crack: seam, loose, face, lit: L * (0.86 + 0.28 * rnd(p.n + 17)), depth });
  }
  const by = (a, b) => a.depth - b.depth; return { near: near.sort(by), far: far.sort(by) };
}

/** A man of the host, his feet at a place before the wall: `lean` back from it, `h` his height there; a pike or a banner with some. */
function man(c, P, x, z, i, o = {}) {
  const n = ['orc', 'bone', 'gor', 'orc', 'bone', 'lord', 'orc', 'bone', 'gor', 'chief'][i % 10], [X, Y, s] = P(x, (o.y ?? FLOOR) + (o.up ?? 0), z), h = (o.h ?? 104) * (0.92 + 0.16 * rnd(i + 3)) * s, k = h / 384, flip = rnd(i + 8) < 0.5 ? -1 : 1; c.save(); c.translate(X, Y); c.rotate((o.lean ?? 0) + 0.03 * (rnd(i + 1) - 0.5)); c.scale(k * flip, k); if (o.up) { c.translate(0, -190); c.rotate(o.spin ?? 0); c.translate(0, 190); } c.drawImage(img[n], -128, -380);
  if (i % 3 === 0 && !o.bare) { c.fillStyle = '#000'; c.save(); c.translate(70, -210); c.rotate(-0.06 + 0.16 * (rnd(i + 5) - 0.5) - (o.lean ?? 0) * 0.4); c.fillRect(-3.4, -420, 6.8, 640); c.beginPath(); c.moveTo(0, -480); c.lineTo(13, -424); c.lineTo(0, -404); c.lineTo(-13, -424); c.fill(); if (i % 12 === 0) { c.beginPath(); c.moveTo(0, -400); const w = (q) => 12 * Math.sin(q * 3 + (o.t ?? 0) * 5 + i); c.lineTo(120, -392 + w(1)); c.lineTo(96, -330 + w(2)); c.lineTo(132, -262 + w(3)); c.lineTo(0, -250); c.fill(); } c.restore(); } c.restore(); return [X, Y - h * 0.55, s];
}
const FLOOR = 470;
/** The floor before the wall, with the window's own light lying on it, and going out towards us. */
function ground(c, P, y, k = 1) {
  const L = P(-1000, y, 0), R = P(1000, y, 0), M = P(0, y, 0), F = P(0, y, 760); c.save(); c.beginPath(); c.moveTo(L[0], L[1]); c.lineTo(R[0], R[1]); c.lineTo(W + 900, H + 500); c.lineTo(-900, H + 500); c.closePath(); c.fillStyle = '#060309'; c.fill(); c.clip(); c.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 46; i++) { const p = GLASS[(i * 37 + 11) % GLASS.length], x = (rnd(i + 90) - 0.5) * 1150, z = 40 + 760 * Math.pow(rnd(i + 91), 1.4), [X, Y, s] = P(x, y, z), a = 0.34 * k * (1 - z / 900); c.save(); c.translate(X, Y); c.scale(1, 0.3); const rr = (90 + 90 * rnd(i + 92)) * s, g = c.createRadialGradient(0, 0, 0, 0, 0, rr); const q = p.col.map((v) => Math.round(v * 255)); g.addColorStop(0, `rgba(${q},${a})`); g.addColorStop(1, `rgba(${q},0)`); c.fillStyle = g; c.fillRect(-rr, -rr, rr * 2, rr * 2); c.restore(); }
  const g = c.createLinearGradient(0, M[1], 0, F[1]); g.addColorStop(0, `rgba(255,170,84,${0.5 * k})`); g.addColorStop(0.3, `rgba(150,60,90,${0.22 * k})`); g.addColorStop(1, 'rgba(60,20,90,0)'); c.fillStyle = g; c.fillRect(0, M[1] - 40, W, H); c.restore();
}
/** The host in its ranks, the nearest last; `step` how far they have backed away from the wall. */
function host(c, P, t, { step = 0, lean = 0, from = 110, ranks = 7, to = 760, y = FLOOR } = {}) {
  clear(c); ground(c, P, y, 1.7);
  for (let r = 0; r < ranks; r++) { const z = lerp(from, to, r / (ranks - 1)) + step * (50 + 40 * r / ranks), gap = 66 + r * 5; for (let j = -11; j <= 11; j++) { const i = r * 31 + j + 40, x = (j + (r % 2) * 0.5) * gap + 22 * (rnd(i) - 0.5); man(c, P, x, z + 26 * rnd(i + 2), i, { t, y, lean: lean * (0.6 + 0.8 * rnd(i + 6)) * (x < 0 ? -1 : 1) * 0.5 + 0.02 * Math.sin(t * 3 + i) }); } }
}

/** A chain from `a` to `b` (places in the wall's space), hanging `sag`: links by turns broad and on edge, black iron, the light behind along one side, a violet heat in them. */
function chain(c, P, a, b, { sag = 0, size = 26, taut = 1, gold = 0.9, wave = 0, t = 0, till = 1 } = {}) {
  const len = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.round(len / (size * 1.28))), at = (q) => P(lerp(a[0], b[0], q) + wave * Math.sin(q * 9 + t * 20) * Math.sin(q * 3.14), lerp(a[1], b[1], q) + sag * 4 * q * (1 - q) + wave * Math.cos(q * 7 + t * 17) * Math.sin(q * 3.14), lerp(a[2], b[2], q));
  c.lineCap = 'round'; for (let i = 0; i < n * till; i++) { const p = at(i / n), q = at((i + 1.18) / n), s = p[2] * size, an = Math.atan2(q[1] - p[1], q[0] - p[0]), L = Math.hypot(q[0] - p[0], q[1] - p[1]) / 2; c.save(); c.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); c.rotate(an); const broad = i % 2 === 0, w = broad ? s * 0.42 : s * 0.1; c.beginPath(); c.ellipse(0, 0, L + s * 0.12, w, 0, 0, 7); c.lineWidth = s * 0.27; c.strokeStyle = '#0b0710'; c.stroke(); c.lineWidth = s * 0.075; c.strokeStyle = `rgba(255,170,74,${gold * (0.55 + 0.45 * rnd(i))})`; c.beginPath(); c.ellipse(0, -s * 0.07, L + s * 0.12, w, 0, 3.4, 6.0); c.stroke(); c.strokeStyle = `rgba(150,60,255,${0.55 * gold})`; c.beginPath(); c.ellipse(0, s * 0.08, L + s * 0.1, w, 0, 0.4, 2.4); c.stroke(); c.restore(); }
  return at(1);
}
/** The hook at a chain's end. */
const hook = (c, [x, y, s], r, an) => { c.save(); c.translate(x, y); c.rotate(an); c.scale(s, s); c.strokeStyle = '#0b0710'; c.lineCap = 'round'; c.lineWidth = r * 0.34; c.beginPath(); c.arc(0, r, r, -1.6, 2.5); c.stroke(); c.strokeStyle = 'rgba(255,170,74,0.8)'; c.lineWidth = r * 0.08; c.beginPath(); c.arc(0, r, r * 1.05, -1.4, 1.2); c.stroke(); c.restore(); };

/** Him, from the front: the head `n` with his neck running down out of the light, the wings from his shoulders, the forearms before him. (x, y) the root of his jaw on the screen, `s` his size. */
function king(c, n, x, y, s, o = {}) {
  clear(c); const { wing = 0, spread = 1, arms = 0, tilt = 0, light = 1 } = o;
  if (spread > 0) for (const [w, d] of [['wingL', -1], ['wingR', 1]]) { const [px, py] = d < 0 ? [770, 814] : [40, 600]; c.save(); c.translate(x + d * 130 * s, y + 330 * s); c.rotate(tilt * 0.4 - d * (0.1 + wing)); const k = s * (d < 0 ? 1.05 : 1.22) * spread; c.scale(k, k); c.drawImage(img[w], -px, -py); c.restore(); }
  // (his breast: the root of his neck once more, larger, going down out of the picture)
  if (o.chest !== 0) { c.save(); c.translate(x, y + 560 * s); c.scale(s * 1.75, s * 1.6); c.drawImage(img[n], 180, 1010, 1240, 420, -640, -60, 1240, 520); c.restore(); }
  if (n !== 'face') { c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); for (const [ex, ey] of n === 'roar1' ? [[688, 432], [936, 428]] : [[676, 428], [951, 424]]) { const g = c.createRadialGradient(ex - 820, ey - 640, 0, ex - 820, ey - 640, 46); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.45, '#ffc832'); g.addColorStop(1, 'rgba(255,120,0,0)'); c.fillStyle = g; c.beginPath(); c.ellipse(ex - 820, ey - 640, 46, 30, 0, 0, 7); c.fill(); } c.restore(); }
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.drawImage(img[n], -820, -640, 1536, 1536); c.restore();
  if (n === 'roar' || n === 'jaw') { c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s); c.globalCompositeOperation = 'lighter'; for (const [ex, ey] of [[676, 436], [951, 432]]) for (const [q, a, col] of [[95, 0.42, '255,130,20'], [34, 0.85, '255,190,50']]) { const g = c.createRadialGradient(ex - 820, ey - 640, 0, ex - 820, ey - 640, q); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.fillRect(ex - 820 - q, ey - 640 - q, q * 2, q * 2); } c.restore(); }
  // (his neck goes down into his own dark)
  c.save(); c.globalCompositeOperation = 'source-atop'; const g = c.createLinearGradient(0, y + (o.sink ? 300 : 330) * s, 0, y + (o.sink ? 760 : 980) * s); g.addColorStop(0, 'rgba(6,2,12,0)'); g.addColorStop(1, 'rgba(6,2,12,0.9)'); c.fillStyle = g; c.fillRect(0, y + 200 * s, W, H * 3); c.restore();
  if (arms) for (const d of [-1, 1]) { c.save(); c.translate(x + d * (330 + 30 * arms) * s, y + (330 + 60 * arms) * s); c.rotate(d * (0.5 - 0.42 * arms)); const k = s * (0.9 + 0.42 * arms); c.scale(d * k, k); c.drawImage(img.armR, -40, -60); c.restore(); }
  void light;
}
/** The ring of violet fire over his horns, on the fire's own small canvas. */
const halo = (x, y, rx, ry, w, k = 1) => { fire.save(); fire.setTransform(0.25, 0, 0, 0.25, 0, 0); fire.globalCompositeOperation = 'lighter'; fire.filter = `blur(${w * 0.1}px)`; fire.strokeStyle = `rgb(${190 * k},${150 * k},0)`; fire.lineWidth = w; fire.beginPath(); fire.ellipse(x, y, rx, ry, 0, 0, 7); fire.stroke(); fire.restore(); };
const blaze = (x, y, r, k, hot = 0.6, sy = 1) => { fire.save(); fire.setTransform(0.25, 0, 0, 0.25 * sy, x * 0.25, y * 0.25); fire.globalCompositeOperation = 'lighter'; const g = fire.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, `rgb(${255 * k},${255 * k * hot},0)`); g.addColorStop(0.5, `rgb(${170 * k},${110 * k * hot},0)`); g.addColorStop(1, 'rgb(0,0,0)'); fire.fillStyle = g; fire.beginPath(); fire.arc(0, 0, r, 0, 7); fire.fill(); fire.restore(); };
const eye = (c, x, y, r, k = 1) => { c.save(); c.globalCompositeOperation = 'lighter'; for (const [q, a, col] of [[7, 0.30, '255,150,30'], [2.6, 0.7, '255,196,60'], [1, 1, '255,244,190']]) { const g = c.createRadialGradient(x, y, 0, x, y, r * q); g.addColorStop(0, `rgba(${col},${a * k})`); g.addColorStop(1, `rgba(${col},0)`); c.fillStyle = g; c.save(); c.translate(x, y); c.scale(1, q > 5 ? 1 : 0.62); c.translate(-x, -y); c.beginPath(); c.arc(x, y, r * q, 0, 7); c.fill(); c.restore(); } c.restore(); };

/** His two eyes behind the glass, as his face stands there at (x, y), `s` its size: slits of yellow, higher at their outer ends. */
function eyes(x, y, s, k) { back.setTransform(0.5, 0, 0, 0.5, 0, 0); for (const d of [-1, 1]) { const ex = x + (d < 0 ? -117 : 157) * s, ey = y - 94 * s; back.save(); back.globalCompositeOperation = 'lighter'; const g = back.createRadialGradient(ex, ey, 0, ex, ey, 150 * s); g.addColorStop(0, `rgba(255,150,30,${0.5 * k})`); g.addColorStop(1, 'rgba(255,120,20,0)'); back.fillStyle = g; back.fillRect(ex - 200 * s, ey - 200 * s, 400 * s, 400 * s); back.globalCompositeOperation = 'source-over'; back.translate(ex, ey); back.rotate(-d * 0.42); back.scale(s * 1.9, s * 2.1 * k); back.filter = 'blur(2px)'; back.fillStyle = 'rgb(255,214,70)'; back.beginPath(); back.moveTo(-58, 0); back.quadraticCurveTo(-8, -32, 58, -4); back.quadraticCurveTo(6, 26, -58, 0); back.fill(); back.fillStyle = 'rgb(255,242,92)'; back.beginPath(); back.ellipse(0, -2, 26, 12, 0, 0, 7); back.fill(); back.restore(); back.save(); back.translate(ex, ey - 2 * s); back.fillStyle = '#1a0800'; back.beginPath(); back.ellipse(0, 0, 8 * s, 27 * s * k, -d * 0.1, 0, 7); back.fill(); back.restore(); } }
let st;
const SUN = (P) => { const [x, y] = P(C[0], C[1] + 60, -260); return [x / W, y / H]; };

/** Embers, and the glass's dust with the light in it, on the air. */
function sparks(P, t, n, k = 1) { clear(dust); dust.globalCompositeOperation = 'lighter'; for (let i = 0; i < n; i++) { const q = (rnd(i + 300) + t * (0.12 + 0.2 * rnd(i + 301))) % 1, [x, y, s] = P((rnd(i + 302) - 0.5) * 900 + 60 * Math.sin(t * 2 + i), lerp(FLOOR, -560, q), 60 + 800 * rnd(i + 303)), r = (1.1 + 2.3 * rnd(i + 304)) * s; dust.fillStyle = `rgba(255,${120 + 110 * rnd(i + 305)},${40 + 60 * rnd(i)},${k * Math.sin(q * 3.14)})`; dust.beginPath(); dust.ellipse(x, y, r, r * (1 + 1.6 * rnd(i + 306)), 0.4, 0, 7); dust.fill(); } st.layer('dust', dust.canvas, {}); }
/** 1 and 2: the wall, the host before it, the shadow; then stillness, and his eyes. */
function before(t) {
  const still = io(seg(t, T.eyes - 0.35, T.eyes + 0.1)), P = camera({ at: [0, 40, 0], pitch: lerp(-0.2, -0.26, seg(t, 0, T.chains)), yaw: 0.06 * Math.sin(t * 0.5), zoom: lerp(0.95, 1.04, io(seg(t, 0, T.chains))) }), sh = [];
  for (const [a, b, s, y0, y1, d, blur] of [[0.3, 1.0, 0.36, 250, 330, 1, 3], [1.05, 2.05, 0.6, 640, 560, -1, 1.5]]) { const q = seg(t, a, b); if (q > 0 && q < 1) sh.push({ blur, a: 0.98, draw: flight(lerp(d > 0 ? -640 * s : W + 640 * s, d > 0 ? W + 640 * s : -640 * s, q), lerp(y0, y1, q), s, Math.sin(q * 6.5 - 1.7), d * lerp(0.16, -0.04, q)) }); }
  { const q = seg(t, 2.0, 3.05); if (q > 0 && q < 1) sh.push({ blur: 6, a: 0.98, draw: flight(lerp(-2100, 1000, io(q) * 0.35 + 0.65 * q), lerp(1250, 700, q), 3.4, 0.5 - q, 0.1) }); }
  const wake = out(seg(t, T.eyes + 0.45, T.eyes + 0.75)), come = io(seg(t, T.eyes + 0.1, T.chains)), fs = lerp(0.6, 0.72, come), fy = lerp(392, 372, come); if (still > 0) sh.push({ blur: lerp(20, 8, come), a: 0.96 * still, draw: shade('face', 352, fy + 120, fs) });
  furnace(P, t, lerp(1.25, 1.1, still), sh); if (wake > 0) eyes(352, fy + 120, fs, wake);
  st.begin(back.canvas, t, 0.9); const w = wall(P, { t, lit: 1 }); st.panes(w.far, t, wake); host(men, P, t, { step: io(seg(t, 1.6, T.chains)), lean: 0.1 * seg(t, 1.6, 3) }); st.layer('men', men.canvas, { k: 1.05 * (1 - 0.3 * still), sun: SUN(P) }); sparks(P, t, 34, 0.8); return { vig: 0.6 };
}
/** 3: chains through the panes; the men pull, and the wall comes. */
const HOOKS = [[-230, -330, -420, 420, 0.0], [190, -400, 330, 470, 0.12], [-90, 40, -190, 520, 0.22], [290, -90, 480, 360, 0.3], [-330, -30, -560, 470, 0.4], [60, 80, 130, 560, 0.5], [-40, -470, -330, 640, 0.62], [330, -330, 420, 640, 0.7]];
function chains(t) {
  const HK = HOOKS.map(([a, b, c, d, e]) => [a, b, c, d * 0.74, e]), u = t - T.chains, haul = io(seg(u, 0.75, 1.9)), P = camera({ at: [0, lerp(40, 70, haul), 0], pitch: lerp(-0.26, -0.3, haul), yaw: lerp(0.03, 0.42, io(seg(u, 0, 1.3))), roll: -0.05 * haul, zoom: lerp(1.04, 0.98, haul), off: [lerp(0, 26, haul), lerp(0, -70, haul)] }), bulge = 400 * haul * haul + 14 * hump(u, 0.8, 1.3), throb = 0.5 + 0.5 * Math.sin(u * 9);
  const [hx, hy, hs] = P(C[0], C[1], bulge * 0.35 - 60), s = lerp(0.72, 0.9, haul) * hs, fy = hy + 100; furnace(P, t, lerp(0.9, 1.35, haul), [{ blur: lerp(8, 3, haul), a: 0.96, draw: shade('face', hx - 8, fy, s) }]); eyes(hx - 8, fy, s, 1);
  st.begin(back.canvas, t, 1.3); const shot = HK.filter((h) => u > h[4]); st.panes(wall(P, { t, bulge, crack: haul * (0.85 + 0.15 * throb), shake: 7 * haul, pull: shot.map(([x, y, , , a]) => [x, y, 40 * out(seg(u, a + 0.2, a + 0.6)) + 70 * haul]), holes: shot }).far, t, 1);
  // (the host leaning back on the chains, heels in: two and three men to each)
  host(men, P, t, { step: 1, lean: 0.12, from: 150, to: 800 }); clear(fore); const e = (x, y) => bulge * Math.exp(-((x - C[0]) ** 2 + (y - C[1]) ** 2) / (330 * 330)) + 70 * haul;
  for (const [x, y, mx, mz, a] of shot) { const q = out(seg(u, a, a + 0.22)), tight = io(seg(u, a + 0.22, a + 0.55)), z = e(x, y), B = [lerp(x, mx, q), lerp(y, FLOOR - 74, q), lerp(z, mz + 60, q)], [ox, oy, os] = P(x, y, z), end = (fore.save(), fore.globalCompositeOperation = 'lighter', fore.fillStyle = (() => { const g = fore.createRadialGradient(ox, oy, 0, ox, oy, 95 * os); g.addColorStop(0, 'rgba(255,214,130,0.95)'); g.addColorStop(0.25, 'rgba(255,140,40,0.5)'); g.addColorStop(1, 'rgba(255,90,20,0)'); return g; })(), fore.fillRect(ox - 100 * os, oy - 100 * os, 200 * os, 200 * os), fore.restore(), chain(fore, P, [x, y, z - 30], B, { sag: 90 * (1 - tight), size: 29, wave: 10 * (1 - tight), t })); hook(fore, end, 15, 0.4); const w0 = P(x, FLOOR, 0), m0 = P(mx, FLOOR, mz), dir = m0[0] < w0[0] ? -1 : 1; for (let k = 0; k < 3; k++) man(fore, P, mx + dir * (4 + k * 34), mz + 50 + k * 46, Math.round(mx) + 701 + k * 3, { lean: dir * (0.2 + 0.34 * tight), h: 122, bare: true }); }
  st.layer('men', men.canvas, { k: 1.1, sun: SUN(P) }); st.layer('fore', fore.canvas, { k: 0.75, sun: SUN(P) }); sparks(P, t, 40 * haul, 1); return { kick: [3 * haul * Math.sin(t * 61), 3 * haul * Math.cos(t * 53)] };
}
/** 4: through. */
function burst(t) {
  const u = t - T.burst, slow = 0.34 * u + 0.66 * (1 - Math.exp(-u / 0.13)) * 0.22, come = out(seg(u, 0, 0.95)), P = camera({ at: [0, 0, 0], pitch: lerp(-0.2, -0.1, come), yaw: lerp(-0.18, 0.03, come), roll: 0.05 * Math.sin(u * 3), zoom: 1.02 }); const [hx, hy] = P(C[0], C[1] + 40, 260);
  furnace(P, t, 1.05); st.begin(back.canvas, t, 1.6); const w = wall(P, { t, bulge: 330, crack: 1, gone: slow, reach: 640 }); st.panes(w.far, t); const s = lerp(0.42, 0.74, come);
  clear(fire); halo(hx + 6 * s, hy - 455 * s, 215 * s, 66 * s, 60 * s, 1.15); st.fire(fire.canvas, [hx / W, (hy - 420 * s) / H], t, { out: 0.5, fine: 3 });
  king(him, 'roar1', hx, hy + 30, s, { wing: lerp(0.5, 0.02, come), spread: 1, arms: come, tilt: 0.04 * Math.sin(u * 4) }); st.layer('him', him.canvas, { k: 2.1, sun: [0.5, 0.36], rim: [1, 0.55, 0.18], grade: 1.05 });
  // (the men under him go down like corn)
  clear(men); for (let i = 0; i < 60; i++) { const x = (rnd(i + 60) - 0.5) * 900, z = 260 + 460 * (i / 60), d = x < 0 ? -1 : 1, up = -(120 + 330 * rnd(i + 4)) * Math.sin(Math.min(1, u * 1.1) * 2.5) * Math.exp(-Math.abs(x) / 420); man(men, P, x + d * 210 * come * Math.exp(-Math.abs(x) / 360), z, i, { up: up - 0.01, spin: d * (1 + 2 * rnd(i)) * come * Math.exp(-Math.abs(x) / 420), lean: d * 0.35 * come, y: FLOOR + 30, h: 108 }); }
  st.panes(w.near.slice(0, Math.floor(w.near.length * 0.55)), t); st.layer('men', men.canvas, { k: 1.2, sun: [0.5, 0.4] }); st.panes(w.near.slice(Math.floor(w.near.length * 0.55)), t); sparks(P, t * 2, 90, 1); return { kick: [jolt(u, 0, 20, 5) * Math.sin(t * 71), jolt(u, 0, 20, 5) * Math.cos(t * 59)], vig: 0.45, burn: 1 };
}
/** 5: the roar and the fire; the chains draw the host back through the hole, and everything goes in after it. */
function roar(t) {
  const u = t - T.roar, go = seg(u, 0.15, 1.45), P = camera({ at: [0, 0, 0], pitch: -0.1, yaw: 0.03, roll: 0.05 + 0.12 * u, zoom: 1.0 }), [cx, cy] = P(C[0], C[1] + 230, -80); furnace(P, t, 1.0, []); back.setTransform(0.5, 0, 0, 0.5, 0, 0); const g = back.createRadialGradient(cx, cy, 0, cx, cy, 640); g.addColorStop(0, 'rgba(255,190,255,1)'); g.addColorStop(0.25, 'rgba(176,70,255,1)'); g.addColorStop(0.62, 'rgba(92,20,190,0.96)'); g.addColorStop(0.86, 'rgba(60,12,130,0.6)'); g.addColorStop(1, 'rgba(60,12,110,0)'); back.fillStyle = g; back.fillRect(0, 0, W, H);
  st.begin(back.canvas, t, 1.9); const w = wall(P, { t, bulge: 200, crack: 1, gone: 0.42 + 0.12 * u, reach: 840, drawn: go }); st.panes(w.far, t); clear(fire); fire.setTransform(0.25, 0, 0, 0.25, 0, 0); fire.globalCompositeOperation = 'lighter'; fire.filter = 'blur(10px)'; fire.lineWidth = 120; fire.strokeStyle = 'rgb(150,70,0)'; fire.beginPath(); fire.ellipse(cx, cy, 330, 300, 0, 0, 7); fire.stroke(); fire.filter = 'none'; st.fire(fire.canvas, [cx / W, cy / H], t, { out: -1.3, fine: 1.5 });
  // (the host on its chains, from beside us into the hole)
  clear(men); clear(fore); for (let i = 0; i < 60; i++) { const a = -0.45 + 4.05 * rnd(i + 40) + 0.35 * u, q = (rnd(i + 2) + go * (0.7 + 0.5 * rnd(i))) % 1, far = 1 - q * q, r = lerp(120, 760, far), x = cx + Math.cos(a + 1.1 * q) * r * 0.86, y = cy + Math.sin(a + 1.1 * q) * r, h = lerp(44, 200, far); if (Math.abs(x - cx) < 190 && y < cy + 330) continue; const c = far > 0.5 ? fore : men; const n = ['orc', 'bone', 'gor', 'orc', 'lord'][i % 5], dir = Math.atan2(cy - y, cx - x);
    if (i % 3 === 0) { const flat = (X, Y) => [X, Y, 1, 0]; chain(c, flat, [cx + Math.cos(a + 2.2) * 90, cy + Math.sin(a + 2.2) * 90, 0], [x, y, 0], { size: lerp(9, 30, far), gold: 0.9 }); }
    c.save(); c.translate(x, y); c.rotate(dir - 1.57 + 0.6 * (rnd(i + 6) - 0.5)); c.scale(h / 384, h / 384); c.drawImage(img[n], -128, -190); c.restore(); }
  st.layer('men', men.canvas, { k: 1.4, sun: [cx / W, cy / H], rim: [0.8, 0.35, 1.2] });
  const s = lerp(0.6, 0.74, io(seg(u, 0, 1.45))), hx = 360 + 10 * Math.sin(u * 5), hy = lerp(360, 400, u / 1.45); clear(fire); halo(hx + 6 * s, hy - 455 * s, 215 * s, 66 * s, 62 * s, 1.15); st.fire(fire.canvas, [hx / W, (hy - 420 * s) / H], t, { out: 0.5, fine: 3 });
  king(him, 'roar', hx, hy, s, { wing: 0.05 + 0.08 * Math.sin(u * 5), spread: 1.12, arms: 0, chest: 0, sink: 1, tilt: 0.05 * Math.sin(u * 3) }); st.layer('him', him.canvas, { k: 1.5, sun: [0.5, 0.55], rim: [0.95, 0.42, 1.0], grade: 0.98 });
  st.layer('fore', fore.canvas, { k: 1.6, sun: [0.5, 0.5], rim: [0.9, 0.4, 1.2] });
  // (from his jaws, over us)
  const mx = hx + 24 * s, my = hy + 66 * s, k = seg(u, 0.05, 0.4); clear(fire); blaze(mx, my + 10 * s, 80 * s * (0.6 + k), k * 0.95, 0.9, 1.25); for (let i = 1; i < 8; i++) { const q = i / 7; blaze(mx + (30 + 60 * q) * Math.sin(u * 6 + i * 1.3), my + q * 800 * k, (80 + 430 * q * q) * s, k * (0.72 - 0.25 * q), 0.5 - 0.45 * q, 1); } st.fire(fire.canvas, [mx / W, my / H], t, { out: 1.7, jet: 1 }); clear(fire); blaze(mx, my + 14 * s, 62 * s, k * 0.8, 0.9, 1.5); st.fire(fire.canvas, [mx / W, my / H], t, { out: 1.4, fine: 2.6 }); st.panes(w.near, t); return { kick: [5 * k * Math.sin(t * 71), 5 * k * Math.cos(t * 59)], vig: 0.5, burn: 1 };
}
/** 6: his jaws. */
function jaws(t) {
  const u = t - T.jaws, q = seg(u, 0, LONG - T.jaws), s = lerp(0.95, 3.6, Math.pow(q, 1.5)), shut = io(seg(q, 0.72, 1)), P = camera({}); furnace(P, t, 0.35); st.begin(back.canvas, t, 0.5); const hx = 360 - 34 * s * 0.9, hy = 600 - 90 * s; king(him, q < 0.35 ? 'roar' : 'jaw', hx, hy, s, { spread: q < 0.4 ? 1.1 : 0, wing: 0, chest: 0 }); { const mx = hx + 26 * s, my = hy + 40 * s, g = him.createRadialGradient(mx, my, 150 * s, mx, my, 520 * s); g.addColorStop(0, 'rgba(4,1,8,0)'); g.addColorStop(1, 'rgba(4,1,8,0.93)'); him.save(); him.globalCompositeOperation = 'source-atop'; him.fillStyle = g; him.fillRect(0, 0, W, H); him.restore(); } clear(fire); halo(hx + 6 * s, hy - 455 * s, 215 * s, 66 * s, 62 * s, 1.1); st.fire(fire.canvas, [0.5, (hy - 420 * s) / H], t, { out: 0.5, fine: 2 }); st.layer('him', him.canvas, { k: 0.7, sun: [0.5, 0.45], rim: [0.9, 0.4, 1], grade: 1.05 });
  const mx = hx + 26 * s, my = hy + 70 * s; clear(fire); blaze(mx, my + 10 * s, 92 * s, 0.86, 0.85, 1.35); st.fire(fire.canvas, [mx / W, my / H], t, { out: 1.4, fine: 2.4 }); clear(fore); for (let i = 0; i < 9; i++) { const f = (rnd(i + 4) + q * 0.9) % 1, r = lerp(520, 30, f), a = i * 2.4 + f; fore.save(); fore.translate(mx + Math.cos(a) * r, my + Math.sin(a) * r * 1.3); fore.rotate(a * 2 + u * 3); const h = lerp(230, 34, f); fore.scale(h / 384, h / 384); fore.drawImage(img[['orc', 'bone', 'gor'][i % 3]], -128, -190); fore.restore(); } st.layer('fore', fore.canvas, { k: 1, sun: [mx / W, my / H], rim: [0.9, 0.4, 1.2] });
  void shut; return { vig: 0.5, fade: 1 - 0.0 * shut, burn: 1 };
}

const NAME = { name: 'Vaelkhar', under: 'the Dragon King', t0: 3.3, t1: 4.35, t2: 4.65, y: 160, px: 74, col: '#ffe2a0', sub: '#d8c4ea' };
const get = async (n) => createImageBitmap(await (await fetch(`work/${n}.png`)).blob());
for (const n of ['jaw', 'roar0', 'roar1', 'roar', 'face', 'wingL', 'wingR', 'armR', 'fly0', 'fly1', 'fly2', 'fly3', 'orc', 'bone', 'chief', 'lord', 'gor']) { img[n] = await get(n); const f = new OffscreenCanvas(img[n].width, img[n].height).getContext('2d'); f.drawImage(img[n], 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = '#040107'; f.fillRect(0, 0, img[n].width, img[n].height); img[n + '#'] = f.canvas; }
await Promise.all(["900 40px 'Cinzel Decorative'", "700 40px 'Cinzel Decorative'"].map((f) => document.fonts.load(f)));
st = stage(document.getElementById('film'));
window.FILM = { fps: FPS, total: LONG, frame(t) { wipe([wordsUp]); const o = (t < T.chains ? before : t < T.burst ? chains : t < T.roar ? burst : t < T.jaws ? roar : jaws)(t); nameplate(t, NAME); st.end(wordsUp.canvas, t, { ...o, fade: (o.fade ?? 1) * out(seg(t, 0, 0.4)) }); return document.getElementById('film').toDataURL('image/png'); } };
window.ready = true;
