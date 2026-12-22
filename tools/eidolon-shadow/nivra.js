// EIDOLON-SHADOW: Nivra, the Rime Wyrm. Her glass is the ice of a mere, slab on slab, bottle green going down to black, with breath frozen in it. Everything in
// her films is slow, and COILS. Three films, one story: a hunter walks on her; she comes up to ask one question; she winds the keep's hall round.
// Her own surprise: the picture turns over. He walks on the ice, and then the ice is the ceiling and he hangs from it, a spark, with her for a sky.
import { arches, brazier, summoner } from './hall.js';
import { W, H, PI, sat, lerp, seg, io, out, inn, sm, back, rnd, wob, key, far, mid, near, glow, img, tex, camSet, camAll, toScreen, poly, ember, halo, block, flame, figure, frameOf, turned, rig, drawRig } from './kit.js';

const PALE = [0.62, 0.95, 0.84], EYE = [0.30, 1, 0.88], AMBER = [1, 0.62, 0.22];
let head;
const HEAD = { jaw: { poly: [[580, 690], [655, 745], [700, 860], [830, 850], [830, 1080], [640, 1080], [566, 850]], pivot: [598, 722], r: 62 } };

/** A smooth run of points through `P`, `n` of them, with their turns. */
export function spline(P, n) { const R = []; const m = P.length - 1; for (let i = 0; i <= n; i++) { const u = i / n * m, k = Math.min(m - 1, Math.floor(u)), f = u - k, p = [P[Math.max(0, k - 1)], P[k], P[k + 1], P[Math.min(m, k + 2)]]; const c = (a) => 0.5 * (2 * p[1][a] + (p[2][a] - p[0][a]) * f + (2 * p[0][a] - 5 * p[1][a] + 4 * p[2][a] - p[3][a]) * f * f + (3 * p[1][a] - p[0][a] - 3 * p[2][a] + p[3][a]) * f * f * f); R.push([c(0), c(1)]); }
  return R.map((p, i) => { const a = R[Math.max(0, i - 1)], b = R[Math.min(n, i + 1)], an = Math.atan2(b[1] - a[1], b[0] - a[0]); return [p[0], p[1], an]; }); }
/** One crystal, root at (x, y), pointing along `a`: a six-sided shard with its lit edge. */
export function shard(c, x, y, a, h, w, k = 1) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v]; const S = [P(-w * 0.5, -w), P(h * 0.62, -w * 0.8), P(h, -w * 0.1), P(h * 0.74, w * 0.72), P(-w * 0.5, w)]; poly(c, S); c.fill(); if (k <= 0) return; block((g) => { poly(g, S); g.fill(); });
  glow.strokeStyle = `rgba(150,235,210,${0.5 * k})`; glow.lineWidth = Math.max(1.2, w * 0.10); glow.beginPath(); glow.moveTo(...P(h * 0.05, -w * 0.62)); glow.lineTo(...P(h * 0.62, -w * 0.62)); glow.lineTo(...P(h * 0.95, -w * 0.08)); glow.stroke(); glow.strokeStyle = `rgba(150,235,210,${0.22 * k})`; glow.beginPath(); glow.moveTo(...P(h * 0.05, w * 0.15)); glow.lineTo(...P(h * 0.66, w * 0.05)); glow.lineTo(...P(h * 0.95, -w * 0.08)); glow.stroke();
}
/** Her body along points `P` (head end last): `w(u)` its half width, `side` which side her back is (1 or -1), `lit` her scales' shimmer, `tail` a fan of
 *  crystal at the start. Each scale catches the light in its turn as she moves, which is how something this big is seen to move at all. */
export function wyrm(c, P, t, o) {
  const n = o.n ?? 90, S = spline(P, n), side = o.side ?? 1, w = (u) => o.w(u), L = [], R = []; let len = 0; const D = [0]; for (let i = 1; i <= n; i++) D.push(len += Math.hypot(S[i][0] - S[i - 1][0], S[i][1] - S[i - 1][1]));
  // (the crest first, behind the body's edge)
  const at = (d) => { let i = 1; while (i < n && D[i] < d) i++; const f = (d - D[i - 1]) / Math.max(1e-3, D[i] - D[i - 1]); return [lerp(S[i - 1][0], S[i][0], f), lerp(S[i - 1][1], S[i][1], f), S[i][2], d / len]; }; const unit = o.w(0.6);
  if (o.crest !== 0) for (let j = 0, d = unit * 0.4; d < len - unit * 0.3; j++) { const [x, y, a, u] = at(d), ww = w(u), nx = Math.sin(a) * side, ny = -Math.cos(a) * side, big = j % 4 === 0, h = ww * (big ? 1.05 : 0.45 + 0.35 * rnd(j + 3)) * (o.crest ?? 1); shard(c, x + nx * ww * 0.86, y + ny * ww * 0.86, a + PI - side * -(PI / 2) + side * -0.42 * 1 + (rnd(j) - 0.5) * 0.3 + (side > 0 ? 0 : 0), h, ww * (big ? 0.19 : 0.12), (o.lit ?? 1) * 0.9); d += Math.max(12, ww * 0.42); }
  if (o.tail) { const [x, y, a] = S[0], ww = o.tail; for (let j = -3; j <= 3; j++) shard(c, x, y, a + PI + j * 0.24 + 0.05 * Math.sin(t + j), ww * (3.4 - Math.abs(j) * 0.55), ww * 0.42, o.lit ?? 1); }
  for (let i = 0; i <= n; i++) { const [x, y, a] = S[i], ww = w(i / n); L.push([x - Math.sin(a) * ww, y + Math.cos(a) * ww]); R.push([x + Math.sin(a) * ww, y - Math.cos(a) * ww]); }
  const out = [...L, ...R.reverse()]; poly(c, out); c.fill(); block((g) => { poly(g, out); g.fill(); }); const lit = o.lit ?? 1; if (lit <= 0) return S; const g = glow;
  // (the scales: overlapping plates across her, brighter towards her back, the shimmer running down her)
  for (let d = unit * 0.3, r = 0; d < len; r++) { const [x, y, a, u] = at(d), ww = w(u), sh = Math.pow(0.5 + 0.5 * Math.sin(d * 0.011 - t * 1.5 + (o.phase ?? 0)), 4); const sz = ww * 0.44;
    for (let j = -2; j <= 2; j++) { const v = (j + (r % 2) * 0.5) / 2.6 * side, near1 = Math.abs(v); if (near1 > 0.95) continue; const back1 = v * side, px = x + Math.sin(a) * v * ww * 0.92, py = y - Math.cos(a) * v * ww * 0.92, sq = Math.sqrt(1 - v * v * 0.8); const al = lit * (0.10 + 0.55 * sh) * (0.35 + 0.65 * sat(0.5 + back1 * 0.7)) * (0.6 + 0.4 * rnd(r * 7 + j)); if (al < 0.03) continue;
      g.save(); g.translate(px, py); g.rotate(a); g.strokeStyle = rnd(r * 3.3 + j) > 0.86 ? `rgba(90,255,226,${al * 1.3})` : `rgba(140,215,190,${al})`; g.lineWidth = Math.max(1, ww * 0.022); g.beginPath(); g.moveTo(-sz * 0.35, -sz * 0.5 * sq); g.quadraticCurveTo(-sz * 0.95, 0, -sz * 0.35, sz * 0.5 * sq); g.stroke(); g.restore(); }
    d += ww * 0.36; }
  g.strokeStyle = `rgba(150,235,210,${0.30 * lit})`; g.lineWidth = Math.max(1.2, unit * 0.02); g.beginPath(); S.forEach(([x, y, a], i) => { const ww = w(i / n) * 0.97, X = x + Math.sin(a) * ww * side, Y = y - Math.cos(a) * ww * side; i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.stroke(); return S;
}
/** Her head at the end of a neck: `a` the neck's own turn there, `s` its size (its neck is about 190 s to a side), `jaw` how far shut, `look` a turn more, `eye` how open. */
export function face(c, x, y, a, s, o = {}) {
  const flip = o.flip, v = o.inv ? -1 : 1, rot = flip ? a + PI + 0.42 * v - (o.look ?? 0) : a - 0.42 * v + (o.look ?? 0); const find = drawRig(c, head, { x, y, s, flip, rot, sy: v, foot: [170, 400], lit: o.lit ?? 0.8, parts: { jaw: { rot: -0.72 * (o.jaw ?? 1) } } });
  const [ex, ey] = find('body', [734, 608]), k = o.eye ?? 1; halo(glow, ex, ey, 210 * s * (0.4 + 0.8 * k), EYE, 0.55 * k); ember(glow, ex, ey, 40 * s * k, EYE, k, 1.3); if (o.slit) { glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.translate(ex, ey); glow.beginPath(); glow.ellipse(0, 0, 4.5 * s, 24 * s, 0.2, 0, 7); glow.fill(); glow.restore(); }
  return { eye: [ex, ey], mouth: find('body', [830, 820]), nose: find('body', [985, 740]), find };
}

/** The hunter: furs, a bow, a lantern on a staff; `w` the step's phase, `kneel`, `up` his face lifted. */
function hunter(c, x, y, s, w, o = {}) {
  const k = o.kneel ?? 0, d = o.flip ? -1 : 1, bob = 3 * Math.abs(Math.sin(w)) * (1 - k), dn = 34 * k; const draw = (c) => { c.save(); c.translate(x, y); c.scale(s * d, s); c.lineCap = 'round';
    c.lineWidth = 15; for (const q of [0, PI]) { const sw = Math.sin(w + q) * 0.42 * (1 - k), kx = lerp(Math.sin(sw) * 30, q ? 26 : -22, k), ky = -72 + dn * 0.6 + bob + Math.cos(sw) * 30; c.beginPath(); c.moveTo(0, -78 + dn + bob); c.lineTo(kx, ky); c.lineTo(lerp(kx + Math.sin(sw - 0.25) * 34, q ? 22 : -58, k), lerp(-6, -5, k)); c.lineTo(lerp(kx + Math.sin(sw - 0.25) * 34 + 14, q ? 38 : -44, k), -3); c.stroke(); }
    c.translate(0, dn - bob); c.rotate(0.05 + 0.30 * k + (o.lean ?? 0)); const f = 5 * Math.sin(w * 1.3 + 1) + (o.wind ?? 0) * 26; c.beginPath(); c.moveTo(-14, -168); c.quadraticCurveTo(-44, -150, -46 - f * 0.3, -110); c.lineTo(-58 - f, -52); for (let i = 0; i < 6; i++) c.lineTo(-50 - f + i * 17 * (1 + f * 0.004), (i % 2 ? -50 : -38)); c.lineTo(34, -110); c.quadraticCurveTo(38, -152, 12, -170); c.closePath(); c.fill();
    for (let i = 0; i < 7; i++) { c.beginPath(); const a = -2.9 + i * 0.42; c.moveTo(Math.cos(a) * 26, -150 + Math.sin(a) * 16); c.lineTo(Math.cos(a) * 43, -146 + Math.sin(a) * 30); c.lineTo(Math.cos(a + 0.3) * 26, -150 + Math.sin(a + 0.3) * 16); c.fill(); }
    c.save(); c.translate(3, -172); c.rotate((o.up ?? 0) * -0.7 + 0.28 * k); c.beginPath(); c.moveTo(-17, 8); c.quadraticCurveTo(-24, -26, 2, -30); c.quadraticCurveTo(20, -26, 19, -12); c.lineTo(25, -6); c.lineTo(18, -2); c.lineTo(17, 8); c.quadraticCurveTo(8, 18, -17, 8); c.fill(); c.restore();
    c.lineWidth = 4.5; c.beginPath(); c.arc(4, -120, 64, 2.35, 4.35); c.stroke(); c.lineWidth = 1.6; c.beginPath(); c.moveTo(4 + 64 * Math.cos(2.35), -120 + 64 * Math.sin(2.35)); c.lineTo(4 + 64 * Math.cos(4.35), -120 + 64 * Math.sin(4.35)); c.stroke();
    c.lineWidth = 12; c.beginPath(); c.moveTo(14, -144); c.lineTo(42, -122 + 22 * k); c.lineTo(62, -128 + 42 * k); c.stroke(); c.lineWidth = 4; c.beginPath(); c.moveTo(62, -128 + 42 * k); c.lineTo(76, -140 + 60 * k); c.stroke(); c.lineWidth = 2; const sg = 0.12 * Math.sin(w * 2 + 1), lx = 76 + 26 * Math.sin(sg), ly = -140 + 60 * k + 24; c.beginPath(); c.moveTo(76, -140 + 60 * k); c.lineTo(lx, ly); c.stroke(); c.strokeRect(lx - 7, ly, 14, 18); const m = c.getTransform(); c.restore(); return [m, lx, ly + 9]; };
  if (o.dark) return void draw(c); const [m, lx, ly] = draw(c); block((g) => { draw(g); }); const p = c.getTransform().inverse().multiply(m).transformPoint(new DOMPoint(lx, ly)); ember(glow, p.x, p.y, 17 * s, AMBER, 1); halo(glow, p.x, p.y, (150 + 10 * wob(w * 3)) * s, AMBER, 0.5); return [p.x, p.y];
}
/** Ayame: `f` a frame of her sheet (0 to 2 her stance, 3 to 10 her walk, 11 her blades raised); her scarf and hair stream on their own. */
function ayame(c, x, y, s, f, t, wind = 1, o = {}) { frameOf(c, 'ayame', 12, f, { x, y, s, foot: [335, 500], ...o }); const d = o.flip ? -1 : 1; for (const [dx, dy, l, w, q] of [[-60, -330, 330, 15, 0], [-70, -318, 260, 11, 1.4], [-50, -470, 250, 20, 2.6]]) { const L = [], R = []; let px = x + d * dx * s, py = y + dy * s; for (let i = 0; i <= 12; i++) { const u = i / 12, a = PI - 0.15 + 0.35 * wind * Math.sin(t * 3.6 - u * 4 + q) + 0.5 * (1 - wind) * u, ww = w * s * (1 - u * 0.75); L.push([px - Math.sin(a) * ww, py + Math.cos(a) * ww]); R.push([px + Math.sin(a) * ww, py - Math.cos(a) * ww]); px += d * Math.cos(a) * l * s / 12 * (0.55 + 0.45 * wind); py += Math.sin(a) * l * s / 12 + (1 - wind) * l * s / 16; } poly(c, [...L, ...R.reverse()]); c.fill(); } }
function wolf(c, t, x, y, s, flip, sd) { frameOf(c, 'wolf', 11, t * 17 + sd, { x, y, s, flip, foot: [220, 350] }); ember(glow, x + (flip ? -1 : 1) * s * 118, y - 268 * s, 9 * s, PALE, 0.9); }
/** Pines and snow-loaded shore. */
function pine(c, x, y, h, sd) { c.fillRect(x - h * 0.018, y - h * 0.2, h * 0.036, h * 0.2); for (let i = 0; i < 6; i++) { const q = i / 6, w = h * 0.24 * (1 - q * 0.86), yy = y - h * (0.12 + q * 0.72), sk = (rnd(sd + i) - 0.5) * h * 0.03; poly(c, [[x + sk, yy - h * 0.22], [x - w, yy], [x - w * 0.45, yy - h * 0.02], [x, yy + h * 0.012], [x + w * 0.45, yy - h * 0.02], [x + w, yy]]); c.fill(); } }
const ridge = (x, y0, a, sd) => y0 + a * (0.6 * Math.sin(x * 0.0042 + sd) + 0.28 * Math.sin(x * 0.013 + sd * 2.1) + 0.12 * Math.sin(x * 0.037 + sd * 3.3));
function hill(c, y0, a, sd, x0, x1, bottom) { c.beginPath(); c.moveTo(x0, bottom); for (let x = x0; x <= x1 + 12; x += 12) c.lineTo(x, ridge(x, y0, a, sd)); c.lineTo(x1, bottom); c.closePath(); c.fill(); }
function peaks(c, y, pts) { poly(c, [[-900, y], ...pts, [1700, y]]); c.fill(); }
function moon(x, y, r, k) { halo(glow, x, y, r * 3.2, PALE, 0.30 * k); const g = glow; g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = k; g.fillStyle = 'rgba(190,232,212,.42)'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.fillStyle = 'rgba(0,0,0,.0)'; g.restore(); block((c) => { c.globalAlpha = 0.3; for (const [a, b, q] of [[-0.3, -0.2, 0.3], [0.3, 0.25, 0.22], [-0.1, 0.45, 0.16], [0.35, -0.35, 0.12]]) { c.beginPath(); c.arc(x + a * r, y + b * r, q * r, 0, 7); c.fill(); } }); }

export const G0 = { uCell: 74, uLead: 2.1, uTint: [1, 1, 1], uLight: [500, 330], uLightR: 480, uLightI: 1.3, uAmb: 0.34, uLightCol: [0.88, 1.0, 0.94], uCrack: [0, 0, 0, 0], uDeep: [760, 2200, 0, 0], uNet: 0.6, uBubble: 0.8, uFrostAll: 0, uFrostAt: [0, 0, 0], uAwake: 0 };
export const C0 = { uSilt: 0.6, uWind: [0.2, 0.3], uFarTint: [0.012, 0.055, 0.058], uEdge: [0.01, 0.06, 0.055], uDusk: [1.7, 1.15, 1.2], uHaze: 0.6, uShaft: 0.8 };

// ---- 1. Under the Mere -----------------------------------------------------------------------------------------------------------------------------

function prologue(t, G, C) {
  const Y = 760, roll = io(seg(t, 8.5, 11.0)); const cam = [key(t, [[0, 330], [8.0, 372, sm], [11, 372]]), key(t, [[0, 640], [4.5, 640], [8.3, 690, sm], [11.2, 1500], [16.5, 1560, sm]]), key(t, [[0, 1.0], [4.6, 1.06, sm], [8.2, 1.42, sm], [11.2, 0.56], [16.5, 0.60, sm]]), PI * roll]; camAll(cam, 1);
  const deep = seg(t, 9.0, 11.2), wake = seg(t, 12.0, 12.9), crk = seg(t, 13.35, 14.3);
  Object.assign(G, { uTexA: tex.snow, uCam: cam, uRect: [-300, -200, 1400, 1300], uCell: 74, uLight: [530, lerp(300, 900, deep)], uLightR: lerp(430, 900, deep), uLightI: lerp(1.35, 1.5, deep), uAmb: 0.36, uDeep: [Y, 1900, 0, 0], uNet: 0.35 + 0.65 * deep, uAwake: 0.8 * wake, uCrack: [372, Y + 4, 1500 * out(crk), 1.5 * seg(t, 13.35, 13.45) * (1 - 0.45 * seg(t, 14, 15.5))] });
  Object.assign(C, { uLightS: toScreen(cam, [530, lerp(300, 800, deep)]), uSnow: 0.55 * (1 - seg(t, 8.6, 9.6)), uWind: [0.9 * (1 - deep) + 0.1, 0.5], uSilt: 0.2 + 0.8 * deep, uFlash: 0.55 * Math.exp(-7 * Math.max(0, t - 13.4)) * (t > 13.4 ? 1 : 0), uFlashCol: [0.6, 1, 0.88] });
  // (the north by night: a low moon, peaks, pines along the far shore)
  moon(530, 330, 62, 1); far.save(); peaks(far, Y, [[-500, 640], [-330, 480], [-200, 590], [-60, 420], [90, 600], [200, 520], [330, 640], [470, 560], [620, 640], [760, 470], [930, 610], [1200, 500]]); far.restore(); block((g) => { peaks(g, Y, [[-500, 640], [-330, 480], [-200, 590], [-60, 420], [90, 600], [200, 520], [330, 640], [470, 560], [620, 640], [760, 470], [930, 610], [1200, 500]]); });
  for (let i = 0; i < 26; i++) { const x = -640 + i * 78 + 40 * rnd(i); if (Math.abs(x - 372) < 90) continue; pine(mid, x, Y + 2, 90 + 110 * rnd(i + 4), i); }
  // (the ice's edge, a pale line; its cut top)
  glow.fillStyle = 'rgba(170,240,215,.5)'; glow.fillRect(-900, Y - 1.5, 2600, 3); halo(glow, 430, Y, 520, PALE, 0.10);
  // (the pack: running south, the wrong way, past him)
  const hx = key(t, [[0, 118], [5.6, 372, (x) => x]], sm), walk = t < 5.6 ? t * 6.2 : 5.6 * 6.2, kneel = io(seg(t, 6.5, 7.3)) * (1 - 0.0 * roll), lx = hx;
  for (let i = 0; i < 9; i++) { const x = 1050 + i * 118 + 50 * rnd(i) - 440 * t; if (x > -420 && x < 1000) { wolf(mid, t, x, Y + 2, 0.40 + 0.08 * rnd(i + 5), true, i * 4); figure; } }
  const lamp = hunter(mid, lx, Y + 1, 0.82, walk, { kneel, wind: 0.7 * (1 - deep), up: 0.4 * seg(t, 1.2, 1.8) * (1 - seg(t, 3.6, 4.2)), lean: -0.10 * seg(t, 0.8, 1.6) * (1 - seg(t, 3.4, 4)) });
  // (what the ice gives back of him; and it does not stop when he stops)
  const rx = hx + 74 * io(seg(t, 5.7, 7.0)) + 200 * io(seg(t, 7.2, 8.6)), ra = 0.62 * (1 - seg(t, 7.3, 8.5)); if (ra > 0) { mid.save(); mid.translate(0, 2 * Y + 6); mid.scale(1, -1); mid.globalAlpha = ra; hunter(mid, rx, Y, 0.82, t * 6.2 * (t < 8.6 ? 1 : 0), { dark: true, kneel: 0 }); mid.restore(); halo(glow, rx + 62, Y + 98, 90, AMBER, 0.32 * ra / 0.62); }
  if (lamp) { halo(glow, lamp[0], lerp(lamp[1], Y + 60, kneel), 260, AMBER, 0.22 * kneel); }
  // (her: first only a slow dark under his light; then, the picture turned, all of her)
  const show = seg(t, 5.2, 7.4); if (show > 0) {
    const g = t * 0.42, slide = (t - 6) * 95; const W1 = (u) => 118 * Math.min(1, 0.25 + u * 2.2);
    const c1 = []; for (let i = 0; i < 12; i++) { const a = -0.9 + i * 0.62 + g * 0.55; c1.push([372 + 620 * Math.cos(a) * (1 + 0.1 * Math.sin(i)), 1980 + 470 * Math.sin(a) + 40 * Math.sin(t * 0.6 + i)]); }
    far.save(); far.globalAlpha = Math.min(1, show); wyrm(far, c1, t, { w: (u) => 128, side: 1, lit: 0.30 * show, phase: 1 }); far.restore();
    // (the coil that passes just under the ice, under his feet)
    const c2 = []; for (let i = 0; i < 9; i++) c2.push([-900 + i * 330 + slide, 1000 + 70 * Math.sin(i * 1.5 + t * 0.55) + 60 * (1 - show)]); if (t < 11.6) wyrm(t < 8.8 ? far : mid, c2, t, { w: (u) => 84 * Math.min(1, u * 4, (1 - u) * 4 + 0.05), side: -1, lit: 0.5 * show, tail: 0 });
    // (and her neck and head, down out of the dark towards the spark he is; upside down to us she is the right way up to herself)
    if (t > 10.4) { const c = io(seg(t, 10.4, 13.2)), hxx = lerp(-900, -470, c) + 14 * wob(t * 0.8), hyy = lerp(2150, 1290, c) + 16 * wob(t * 0.7, 2) - 40 * wake; const nk = [[-260, 3200], [420 + 60 * wob(t * 0.5), 2850], [1010, 2420], [900 + 30 * wob(t * 0.6), 1900], [420, 1720 - 60 * c], [-300 * c - 250, 1900 - 180 * c], [lerp(-1160, -820, c), lerp(2300, 1570, c)], [hxx - 150, hyy + 90], [hxx, hyy]];
      const S = wyrm(mid, nk, t, { w: (u) => lerp(150, 172, u), side: -1, lit: 0.55 + 0.3 * wake, n: 120 }); const a = S[S.length - 1][2]; face(mid, hxx, hyy, lerp(a, -0.42, 0.75), 0.92, { inv: true, jaw: 1 - 0.25 * seg(t, 13.2, 13.6), look: 0.05 * wob(t) - 0.10 * wake, eye: key(t, [[11.9, 0], [12.4, 1, out], [12.9, 1], [13.0, 0.1, out], [13.2, 1]]), lit: 0.5 + 0.4 * wake, slit: true }); }
  }
}

// ---- 2. The Glass Mere -------------------------------------------------------------------------------------------------------------------------------------

/** A slab of the broken ice, standing on edge. */
function slab(x, y, h, w, a) { const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + ca * u - sa * v, y + sa * u + ca * v], S = [P(-40, -w), P(h * 0.8, -w * 0.9), P(h, -w * 0.2), P(h * 0.9, w * 0.8), P(-40, w)]; poly(mid, S); mid.fill(); block((g) => { poly(g, S); g.fill(); }); glow.strokeStyle = 'rgba(170,245,220,.55)'; glow.lineWidth = 2; glow.beginPath(); glow.moveTo(...P(0, -w * 0.94)); glow.lineTo(...P(h * 0.8, -w * 0.9)); glow.lineTo(...P(h, -w * 0.2)); glow.lineTo(...P(h * 0.9, w * 0.8)); glow.stroke(); }

function trial(t, G, C) {
  const Y = 850, rise = io(seg(t, 4.5, 7.0)), bend = io(seg(t, 6.6, 8.6)), near1 = io(seg(t, 8.4, 10.2)), breathIn = io(seg(t, 12.7, 13.6)), blow = seg(t, 13.75, 15.3);
  const cam = [key(t, [[0, 300], [3.2, 296, sm], [7, 344, sm], [10.2, 262], [16, 256, sm]]), key(t, [[0, 660], [4.3, 640, sm], [6.7, 250], [8.9, 600], [16, 620, sm]]), key(t, [[0, 1.12], [3.6, 0.92, sm], [6.6, 0.80], [9.0, 0.82], [10.4, 0.98], [12.6, 1.0, sm], [13.7, 0.92], [16, 0.95]]), 0];
  camAll(cam, 0.8); Object.assign(G, { uTexA: tex.snow, uCam: [cam[0], cam[1], cam[2], 0], uRect: [-300, -500, 1400, 1700], uCell: 82, uDeep: [Y, 700, 0, 0], uLight: [470, lerp(300, 420, near1)], uLightR: 520 - 160 * breathIn * (1 - blow), uLightI: lerp(1.15, 1.5, near1) - 0.5 * breathIn + 1.3 * seg(t, 13.75, 14.2), uAmb: 0.34 - 0.16 * breathIn, uNet: 0.7, uAwake: 0.3 * rise + 0.5 * blow, uBubble: 0.6,
    uFrostAt: [330, 640, 1500 * out(blow)], uFrostAll: blow > 0 ? 0.92 : 0 });
  Object.assign(C, { uLightS: toScreen(cam, [470, 330]), uSnow: 0.5 + 0.4 * blow, uWind: [0.5 + 2.6 * blow, 0.5], uSilt: 0.3, uFlash: 0.7 * Math.exp(-5 * Math.max(0, t - 13.8)) * (t > 13.8 ? 1 : 0), uFlashCol: [0.6, 1, 0.9] });
  camSet(far, cam, 0.8); peaks(far, Y + 6, [[-500, 760], [-330, 730], [-180, 800], [-20, 815], [120, 800], [260, 735], [400, 775], [560, 690], [700, 640], [880, 730], [1200, 660]]);
  // (the wake of her: humps and spines going round in the open water)
  const circ = (t - 1.6) * 0.62; if (t > 1.6) { const a = seg(t, 1.6, 3.0), P = []; for (let i = 0; i < 16; i++) { const x = 1250 - i * 95 + 46 * Math.sin(circ * 1.4 + i) - (t - 1.6) * 34; P.push([x, Y + 128 - 118 * a * Math.max(0, Math.sin(i * 0.85 - t * 1.5)) + 260 * rise * seg(i, 2, 9)]); } wyrm(mid, P.reverse().map(([x, y]) => [x, y]), t, { w: (u) => 58 * Math.sin(Math.min(1, u * 1.5 + 0.15) * PI * 0.5), side: 1, lit: 0.75, crest: 1.3, tail: 0 }); }
  // (her neck, going up and up, and coming over)
  if (rise > 0) { const top = lerp(Y + 420, -330, rise), hx = lerp(660, lerp(560, 640, near1), bend), sw = 22 * wob(t * 0.7); const tipx = lerp(590, lerp(640, 800, near1), bend) + 24 * breathIn, tipy = lerp(top, lerp(90, 640, near1), bend) - 46 * breathIn + 8 * wob(t * 0.9, 1);
    const crown = lerp(top + 40, lerp(-210, 190, near1), bend); const P = [[lerp(650, 760, bend), Y + 1100], [lerp(700, 820, bend), Y + 620], [lerp(590, 700, bend) + sw * 0.3, Y + 250], [lerp(530, 640, bend) + sw, lerp(Y + 330, Y - 90, rise)], [lerp(620, 960, bend) + sw, lerp(Y + 340, 460, rise)], [lerp(600, 1090, bend) + sw, lerp(top + 220, crown + 170, bend)], [lerp(585, 1000, bend) + sw * 0.6, lerp(top + 90, crown, bend)], [tipx + lerp(-6, 96, bend), tipy + lerp(60, -52, bend)], [tipx, tipy]];
    const S = wyrm(mid, P, t, { w: (u) => lerp(158, 122, u), side: -1, lit: 0.6, n: 130, phase: 2 }); const a = S[S.length - 1][2]; const ex = face(mid, tipx, tipy, lerp(a, PI - 0.05 + 0.22 * (1 - near1) - 0.2 * breathIn, bend), 0.66, { flip: true, jaw: key(t, [[4, 0.96], [7.4, 0.96], [7.6, 0.72], [7.9, 0.9], [8.2, 0.7], [8.5, 0.92], [9.0, 0.74], [9.4, 0.95], [12.6, 0.96], [13.6, 0.1], [16, 0.0]], sm), look: 0.05 * wob(t * 0.8), eye: key(t, [[4, 1], [10.0, 1], [10.1, 0.1, out], [10.3, 1], [16, 1]]), lit: 0.85, slit: true });
    // (what falls from her: water, and rime)
    for (let i = 0; i < 26; i++) { const k = (t * 0.75 + rnd(i)) % 1, x = 560 + 330 * rnd(i + 9) + sw, y0 = lerp(Y, 200 + 460 * rnd(i + 4), rise); ember(glow, x, y0 + (Y - y0) * k * k, 6, PALE, (1 - seg(t, 7.5, 10.0)) * 0.5 * rise * (1 - k)); }
    if (blow > 0) { for (let i = 0; i < 16; i++) { const k = (t * 1.7 + i / 16) % 1, sp = (rnd(i) - 0.5) * 1.0; halo(glow, ex.mouth[0] - 620 * k, ex.mouth[1] + 60 * k + 420 * sp * k, 40 + 150 * k, PALE, 0.30 * (1 - k) * Math.min(1, blow * 6)); } } else if (breathIn > 0) for (let i = 0; i < 12; i++) { const k = 1 - (t * 1.3 + i / 12) % 1; ember(glow, ex.mouth[0] - 330 * k, ex.mouth[1] + 40 * k + 260 * (rnd(i) - 0.5) * k, 10, PALE, breathIn * k * 0.9); }
    else { const p = (t % 1.7) / 1.7; halo(glow, ex.nose[0] - 90 * p, ex.nose[1] + 30 * p, 26 + 70 * p, PALE, 0.22 * (1 - p) * bend); } }
  // (the ice she stands on, broken at its edge)
  const edge = [[-900, Y - 6], [150, Y - 6], [188, Y + 12], [160, Y + 40], [120, Y + 66], [-60, Y + 78], [-300, Y + 70], [-900, Y + 84]]; poly(mid, edge); mid.fill(); block((g) => { poly(g, edge); g.fill(); }); glow.fillStyle = 'rgba(180,245,222,.55)'; glow.fillRect(-900, Y - 8, 1050, 3);
  slab(-150, Y + 10, 190, 44, -1.9); slab(-96, Y + 14, 120, 30, -1.25); slab(1010, Y + 40, 240, 50, -1.2); slab(1090, Y + 40, 170, 40, -1.75); glow.fillStyle = 'rgba(150,235,210,.28)'; for (let i = 0; i < 9; i++) glow.fillRect(200 + i * 92 + 26 * Math.sin(t * 1.2 + i), Y + 6 * Math.sin(t * 1.7 + i * 2), 62, 2.5);
  // (and she does not step back)
  const wx = key(t, [[0, -210], [2.6, 74, (x) => 1 - Math.pow(1 - x, 1.6)]]), st = t < 2.6 ? 3 + Math.floor(t * 9) % 8 : t > 11.1 ? 11 : [0, 1, 2, 1][Math.floor(t * 2.2) % 4]; const gust = Math.max(blow > 0 ? 2.2 : 0, 0.5 + 0.9 * near1); ayame(mid, wx - 5 * seg(t, 13.8, 14.1), Y - 6, 0.46, st, t * (1 + gust * 0.5), Math.min(1.6, gust), { rot: -0.06 * seg(t, 13.8, 14.1), sx: turned([[0, 0], [11.1, 1]], t, 0.12).sx });
  const dr = seg(t, 11.1, 11.35); if (dr > 0) { const k = dr * (1 - 0.45 * seg(t, 11.6, 12.4)); for (const [dx, dy] of [[-92, -146], [86, -150]]) ember(glow, wx + dx * 0.92, Y + dy * 1.21, 15 * k, [0.8, 1, 0.95], k, 2.2); }
}

// ---- 3. The binding ------------------------------------------------------------------------------------------------------------------------------------------

/** When she takes which pose. */
const HANDS = [[0, 'rest'], [3.7, 'reach'], [5.5, 'rest'], [8.05, 'shield'], [11.7, 'reach']];

function binding(t, G, C) {
  const Y = 880, open = seg(t, 4.75, 4.95), since = Math.max(0, t - 4.8), clear = io(seg(t, 5.3, 7.2)), crk = seg(t, 7.9, 8.5), up = io(seg(t, 8.5, 11.2)), low = io(seg(t, 11.0, 12.9)), calm = seg(t, 12.8, 14);
  const cam = [key(t, [[0, 420], [3.2, 322, sm], [4.6, 286, sm], [7.0, 350], [10.6, 356], [13, 322], [16, 316]]), key(t, [[0, 700], [4.6, 640, sm], [7.2, 800], [8.4, 800], [10.6, 520], [13.0, 600], [16, 610, sm]]), key(t, [[0, 1.5], [3.2, 1.12, sm], [4.6, 1.06, sm], [7.2, 0.80], [8.4, 0.82], [10.6, 0.74], [13, 0.83], [16, 0.87, sm]]), 0];
  const quake = crk > 0 ? Math.exp(-3 * (t - 7.9)) : 0; cam[0] += 9 * quake * Math.sin(t * 60); cam[1] += 12 * quake * Math.sin(t * 71); camAll(cam);
  Object.assign(G, { uTexA: tex.temple, uCam: cam, uRect: [-400, -500, 1600, 1800], uCell: 86, uLight: [430, lerp(520, 480, up)], uLightR: 520, uLightI: lerp(1.05, 1.25, clear) + 0.5 * calm, uAmb: 0.34 + 0.12 * calm, uDeep: [Y + 26, 900, 0, 0], uNet: 0.9 * clear, uBubble: 0.7, uAwake: 0.35 * open + 0.4 * calm, uCrack: [430, Y + 30, 1150 * out(crk), 1.3 * seg(t, 7.9, 8.0) * (1 - 0.75 * seg(t, 8.6, 10.5))] });
  Object.assign(C, { uLightS: toScreen(cam, [430, 460]), uSilt: 0.35, uSnow: 0.35 * open, uWind: [0.15, 0.35], uFlash: 0.6 * Math.exp(-6 * Math.max(0, t - 7.92)) * (t > 7.92 ? 1 : 0), uFlashCol: [0.55, 1, 0.9] });
  // (her: a slow dark under the floor as it clears; then up through it, round a pillar, and over)
  const under = clear * (1 - seg(t, 8.4, 9.2)); if (under > 0) { const P = []; for (let i = 0; i < 12; i++) P.push([-700 + i * 190 + (t - 5) * 70, Y + 250 + 74 * Math.sin(i * 0.95 + t * 0.7)]); far.save(); far.globalAlpha = under; wyrm(far, P, t, { w: (u) => 104 * Math.min(1, u * 3 + 0.1), side: 1, lit: 0.6 * under, tail: 0 }); far.restore(); }
  arches(far, Y, -555, 7, 330, 800, 24);
  if (up > 0) { const s1 = 14 * wob(t * 0.6); // (the coil behind the pillars)
    const P = [[-420, Y + 700], [-330, Y + 260], [-120 + s1, lerp(Y + 420, Y - 130, up)], [240, lerp(Y + 460, Y - 260, up)], [620, lerp(Y + 500, Y - 190, up)], [980 + s1, lerp(Y + 540, Y - 360, up)], [1060, lerp(Y + 600, Y - 640, up)]]; wyrm(far, P, t, { w: () => 88, side: 1, lit: 0.7, phase: 1.4 }); }
  block((g) => arches(g, Y, -720, 4, 720, 1100, 70)); arches(mid, Y, -720, 4, 720, 1100, 70);
  const cold = seg(t, 5.0, 5.8); for (const [x, sd] of [[-90, 1], [820, 2]]) brazier(mid, x, Y, 1.1, t, sd, 0.9 - 0.45 * Math.sin(cold * PI), -0.3 * open * (1 - cold), cold);
  if (up > 0) { const tipx = lerp(980, lerp(860, 806, low), up) + 10 * wob(t * 0.8), tipy = lerp(Y + 420, lerp(130, 556, low), up) + 7 * wob(t * 0.9, 2) + 5 * Math.sin(t * 1.6) * calm; const cy = lerp(Y + 380, lerp(-90, 330, low), up);
    const P = [[1060, Y + 900], [1120, Y + 420], [1010, lerp(Y + 420, Y - 60, up)], [1080, lerp(Y + 420, 420, up)], [1130, cy + 90], [lerp(1020, 1010, up), cy], [tipx + 96, tipy - lerp(-60, 60, up)], [tipx, tipy]]; const S = wyrm(mid, P, t, { w: (u) => lerp(150, 124, u), side: -1, lit: 0.6, n: 120, phase: 3 }), a = S[S.length - 1][2];
    const f = face(mid, tipx, tipy, lerp(a, PI + 0.10 * (1 - low) - 0.10 * low, up), 0.64, { flip: true, jaw: key(t, [[8, 0.95], [9.6, 0.95], [10.3, 0.45], [11.0, 0.9], [16, 0.98]], sm), look: 0.04 * wob(t * 0.7), eye: key(t, [[8, 1], [12.4, 1], [13.2, 0.45, sm], [14.5, 0.45], [14.65, 0.05, out], [14.9, 0.45], [16, 0.4]]), lit: 0.85, slit: t < 12.6 }); const p = (t % 2.2) / 2.2; halo(glow, f.nose[0] - 70 * p, f.nose[1] + 16 * p, 24 + 60 * p, PALE, 0.22 * (1 - p) * up);
    for (let i = 0; i < 24; i++) { const k = t - 8.45 - 0.35 * rnd(i); if (k > 0 && k < 1.5) { const x = 760 + 420 * (rnd(i + 3) - 0.35) + 240 * (rnd(i + 8) - 0.5) * k; shard(mid, x, Y - 520 * k * (0.5 + rnd(i)) + 640 * k * k, rnd(i) * 6 + 5 * k, 34 + 40 * rnd(i + 5), 11, 1 - k / 1.5); } } }
  // (the altar, its three pieces lit as they are named)
  const n1 = seg(t, 0.8, 1.3), n2 = seg(t, 1.6, 2.1), n3 = seg(t, 2.4, 2.9), box = (c) => { c.fillRect(256, Y - 140, 290, 28); c.fillRect(274, Y - 115, 254, 120); c.fillRect(260, Y - 25, 282, 28); }; const A = Y - 140; box(mid); block(box);
  const melt = 1 - seg(t, 9.6, 10.4); const sc = (c) => { c.beginPath(); c.moveTo(480, A); c.bezierCurveTo(386, A - 20, 396, A - 116, 426, A - 142); c.quadraticCurveTo(480, A - 190, 534, A - 142); c.bezierCurveTo(564, A - 116, 540, A - 20, 480, A); c.closePath(); }; const g = glow; g.lineWidth = 3;
  if (melt > 0) { mid.globalAlpha = melt; sc(mid); mid.fill(); block((g) => { g.globalAlpha = melt; sc(g); g.fill(); }); g.strokeStyle = `rgba(130,245,220,${(0.18 + 0.8 * n1) * melt})`; sc(g); g.stroke(); g.lineWidth = 2; for (let i = -2; i <= 2; i++) { g.globalAlpha = 0.6; g.beginPath(); g.moveTo(480 + i * 2, A - 10); g.quadraticCurveTo(480 + i * 26, A - 60, 480 + i * 21, A - 158 + Math.abs(i) * 7); g.stroke(); g.globalAlpha = 1; } g.lineWidth = 3;
    mid.beginPath(); mid.arc(386, A - 34, 34, 0, 7); mid.fill(); block((q) => { q.globalAlpha = melt; q.beginPath(); q.arc(386, A - 34, 34, 0, 7); q.fill(); }); g.strokeStyle = `rgba(190,240,225,${(0.2 + 0.75 * n2) * melt})`; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(386, A - 34, 27 - i * 8, t * 0.9 + i * 1.2, t * 0.9 + i * 1.2 + 2.3); g.stroke(); } halo(g, 386, A - 34, 90, PALE, 0.25 * n2 * melt); mid.globalAlpha = 1; }
  if (melt < 1) for (let i = 0; i < 18; i++) { const k = t - 9.6 - 0.5 * rnd(i); if (k > 0 && k < 1.6) ember(g, 300 + 220 * rnd(i + 2) + 60 * Math.sin(k * 3 + i), A - 40 - 330 * k, 11, PALE, 1 - k / 1.6); }
  // (the phial, its cork out: the breath goes down over the altar's edge and along the floor)
  const px = 306, ph = (c) => { c.beginPath(); c.moveTo(px - 8, A - 92); c.lineTo(px - 8, A - 66); c.bezierCurveTo(px - 36, A - 50, px - 30, A, px - 16, A); c.lineTo(px + 16, A); c.bezierCurveTo(px + 30, A, px + 36, A - 50, px + 8, A - 66); c.lineTo(px + 8, A - 92); c.closePath(); }; g.lineWidth = 3; g.strokeStyle = `rgba(200,250,235,${(0.3 + 0.7 * n3) * melt})`; mid.save(); mid.globalAlpha = 0.6 * melt; ph(mid); mid.fill(); mid.restore(); ph(g); g.stroke(); for (let i = 0; i < 3; i++) halo(g, px + 9 * Math.sin(t * 1.3 + i * 2), A - 26 - 7 * i, 24, PALE, (0.25 + 0.4 * n3) * (1 - 0.7 * open) * melt); // (she draws the cork, and keeps it in her hand till she turns away)
  { const u = io(seg(t, 4.5, 4.95)), kx = lerp(px, 250, u), ky = lerp(A - 97, 531, u) - 26 * Math.sin(u * PI), h = turned(HANDS, t), k = t < 5.5 ? (t > 5 ? h.sx : 1) : 0; if (k > 0) { mid.save(); mid.translate(92 + (kx - 92) * k, ky); mid.rotate(-0.5 * u); mid.fillRect(-10 * k, -9, 20 * k, 18); mid.restore(); } }
  if (since > 0) for (let i = 0; i < 22; i++) { const s = i % 2 ? 1 : -1, k = since * 0.62 - 0.03 * i; if (k <= 0) continue; const fall = seg(k, 0, 0.25), run = Math.max(0, k - 0.22), x = px + s * (24 * fall + 900 * run * (0.6 + 0.5 * rnd(i))), y = A - 92 + (Y - A + 74) * inn(fall); halo(g, x, y + 5 * Math.sin(t * 2 + i), 34 + 90 * Math.min(1, run * 2), PALE, 0.32 * Math.exp(-run * 1.7) * (1 - seg(t, 7, 9))); }
  // (the floor: a thin black slab once, ice now, with all the dark under it)
  mid.globalAlpha = 1 - 0.0 * clear; mid.fillRect(-1500, Y, 4000, 26); mid.globalAlpha = 1; if (clear < 1) { mid.save(); mid.globalAlpha = 1 - clear; mid.fillRect(-1500, Y + 20, 4000, 1200); mid.restore(); block((q) => { q.globalAlpha = 1 - clear; q.fillRect(-1500, Y + 20, 4000, 1200); }); } g.fillStyle = `rgba(170,245,220,${0.5 * open})`; const w0 = 900 * out(seg(since, 0.4, 1.9)); g.fillRect(400 - w0, Y - 2, w0 * 2, 3);
  // (the Summoner: her cloak drawn close; her hand out, at the last, to the great jaw)
  const flinch = seg(t, 7.95, 8.2) * (1 - seg(t, 11.2, 11.8)); summoner(mid, HANDS, t, { x: 92, y: Y, s: 0.36, rot: -0.05 * flinch + 0.025 * low + 0.014 * calm * Math.sin(t * 2.2), skew: 0.03 * flinch });
}

export default {
  glass: 'nivra', ink: '#dcf5ea', G0, C0, lands: ['snow', 'temple'],
  pics: ['nivra-head', 'summoner-rest', 'summoner-reach', 'summoner-shield', 'wolf', 'ayame', 'keep'],
  ready() { head = rig('nivra-head', HEAD); },
  films: {
    prologue: { total: 16.5, draw: prologue, words: [[['Under the Mere'], 0.7, 3.6, { title: true, y: 210 }], [['\u201cThe pack ran south.', 'Not hunting. Running.\u201d'], 4.3, 7.9], [['NIVRA', 'the Rime Wyrm'], 13.9, 16.2, { name: true, y: 250 }]] },
    trial: { total: 15.5, draw: trial, words: [[['The Glass Mere'], 0.7, 3.4, { title: true, y: 210 }], [['\u201cYou have the pieces.', 'Do you have the nerve?\u201d'], 7.3, 10.0], [['\u201cWe said that we', 'would come back.\u201d'], 10.8, 13.0]] },
    binding: { total: 16.5, draw: binding, words: [[['The scale. The pearl.', 'The breath.'], 0.8, 3.7], [['Every brazier gutters blue.'], 5.4, 7.6], [['BOUND', 'The Rime Wyrm wakes for the keep.'], 13.0, 16.2, { name: true, y: 1080, px: 84 }]] },
  },
};
