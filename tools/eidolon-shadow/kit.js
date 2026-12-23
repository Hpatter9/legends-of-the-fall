// EIDOLON-SHADOW: what every Eidolon's films share: easing, the paper planes and their camera, puppets with their light, a creature's head split
// at its joints, fire of cut paper, words lit a letter after another, and the stepping of frames. Nothing reads a clock: `FILM.frame(t)`
// draws the frame at `t` seconds, the same every time.
import { makeGL } from './gl.js';

export const W = 720, H = 1280, FPS = 24, PI = Math.PI;
export const sat = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, seg = (u, a, b) => sat((u - a) / (b - a));
export const io = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2), out = (x) => 1 - Math.pow(1 - x, 3), inn = (x) => x * x * x, sm = (x) => x * x * (3 - 2 * x);
export const back = (x) => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
export const rnd = (n) => { const s = Math.sin(n * 127.1 + 31.7) * 43758.5453; return s - Math.floor(s); };
export const wob = (t, k = 0) => Math.sin(t * 1.3 + k) * 0.6 + Math.sin(t * 2.3 + k * 2.3) * 0.4;
/** Keys along time: [[t, value(s)], ...], each eased into the next. */
export function key(t, ks, ease = io) {
  if (t <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) { const [a, va] = ks[i - 1], [b, vb] = ks[i], k = (ks[i][2] ?? ease)(seg(t, a, b)); return Array.isArray(va) ? va.map((v, j) => lerp(v, vb[j], k)) : lerp(va, vb, k); }
  return ks[ks.length - 1][1];
}

const layer = () => { const c = new OffscreenCanvas(W, H).getContext('2d'); c.imageSmoothingQuality = 'high'; return c; };
export const far = layer(), mid = layer(), near = layer(), glow = layer(), wordsUp = layer(), lit = layer();
export const img = {}, tex = {}; let glx;
const wipe = (cs) => { for (const c of cs) { c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.strokeStyle = '#000'; c.filter = 'none'; c.lineCap = 'round'; c.lineJoin = 'round'; } glow.globalCompositeOperation = 'lighter'; };
/** `lit`: where a film with `under` set paints its light: a pane opens as the light painted at its middle grows (red: how open; green: how bright). */
/** The camera: [x, y, zoom, turn], what it looks at in the middle of the frame; `par` how far a plane follows it. */
export const camSet = (c, cam, par = 1) => { const z = cam[2]; c.setTransform(1, 0, 0, 1, 0, 0); c.translate(W / 2, H / 2); c.rotate(cam[3] ?? 0); c.scale(z, z); c.translate(-(360 + (cam[0] - 360) * par), -(640 + (cam[1] - 640) * par)); };
export const camAll = (cam, farPar = 1) => { camSet(far, cam, farPar); for (const c of [mid, near, glow]) camSet(c, cam); };
export const toScreen = (cam, [x, y]) => { const a = cam[3] ?? 0, dx = (x - cam[0]) * cam[2], dy = (y - cam[1]) * cam[2]; return [W / 2 + dx * Math.cos(a) - dy * Math.sin(a), H / 2 + dx * Math.sin(a) + dy * Math.cos(a)]; };

export const poly = (c, pts) => { c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); };
/** A burning point. */
export function ember(c, x, y, r, col, k = 1, wide = 1) {
  if (k <= 0 || r <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; c.translate(x, y); c.scale(wide, 1);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, r), s = (a, w) => `rgba(${col.map((v) => Math.round(255 * lerp(v, 1, w))).join(',')},${a * Math.min(1, k)})`;
  g.addColorStop(0, s(1, 0.7)); g.addColorStop(0.3, s(0.75, 0.15)); g.addColorStop(1, s(0, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.restore();
}
/** A wide soft light, with no white heart to it. */
export function halo(c, x, y, r, col, k = 1) { if (k <= 0) return; c.save(); c.globalCompositeOperation = 'lighter'; const g = c.createRadialGradient(x, y, 0, x, y, r), s = (a) => `rgba(${col.map((v) => Math.round(255 * v)).join(',')},${a * Math.min(1, k)})`; for (const [q, a] of [[0, 1], [0.25, 0.72], [0.5, 0.34], [0.75, 0.1], [1, 0]]) g.addColorStop(q, s(a)); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); c.restore(); }
export const FIRE = [1, 0.42, 0.08];
/** A tongue of fire of cut coloured paper, standing at (x, y): three flames one in another, each licking a little later. */
export function flame(c, x, y, w, h, t, seed = 0, k = 1, lean = 0, blue = false) {
  if (k <= 0 || h <= 1) return; c.save(); c.globalCompositeOperation = 'lighter';
  for (const [q, col, sp] of blue ? [[1, 'rgba(10,60,150,.55)', 5.3], [0.72, 'rgba(30,140,220,.6)', 6.7], [0.42, 'rgba(180,240,255,.75)', 8.1]] : [[1, 'rgba(170,30,6,.55)', 5.3], [0.72, 'rgba(235,96,14,.6)', 6.7], [0.42, 'rgba(255,196,70,.75)', 8.1]]) {
    const hh = h * k * q * (0.86 + 0.2 * Math.sin(t * sp + seed * 5) + 0.1 * Math.sin(t * sp * 1.7 + seed)), ww = w * q * (0.6 + 0.4 * k), n = 8, L = [], R = [];
    for (let i = 0; i <= n; i++) { const u = i / n, wd = ww * 0.5 * Math.pow(1 - u, 0.75) * (0.72 + 0.6 * Math.sin(Math.min(1, u * 1.7) * PI)), cx = x + lean * u * u * h + w * 0.3 * u * Math.sin(t * sp * 0.8 - u * 4.4 + seed * 3); L.push([cx - wd, y - u * hh]); R.push([cx + wd, y - u * hh]); }
    c.fillStyle = col; const P = [...L, ...R.reverse()]; c.beginPath(); c.moveTo(...P[0]); for (let i = 1; i < P.length; i++) { const [a, b] = [P[i - 1], P[i]]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); c.fill(); }
  c.restore();
}

/** Where a figure goes: its paper on its plane, its paper again rubbed out of the light behind it (what stands in front of a fire hides it), and
 *  its own light. All three by the plane's own camera. */
const planes = (c, paper, light, o) => [[c, paper, o.alpha ?? 1], [glow, paper, c === glow ? 0 : o.block ?? 1, true], [glow, light, o.lit ?? 1]];
/** Rub a shape out of the light: `draw(ctx)` fills it. */
export function block(draw) { glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.fillStyle = glow.strokeStyle = '#000'; draw(glow); glow.restore(); }
/** A creature's picture: its paper on `c` and its light on the light plane. `o`: x, y (where `foot` stands), s, flip, rot, lit (its light, 0 to 1),
 *  foot [x, y] in the picture, sy. */
export function figure(c, name, o) {
  const im = img[name], li = img[name + '-light']; const base = c.getTransform(); for (const [ctx, pic, a, block] of planes(c, im, li, o)) { if (!pic || a <= 0) continue;
    ctx.save(); ctx.setTransform(base); if (block) ctx.globalCompositeOperation = 'destination-out'; ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0); if (o.skew) ctx.transform(1, 0, o.skew, 1, 0, 0); ctx.scale(o.s * (o.flip ? -1 : 1) * (o.sx ?? 1), o.s * (o.sy ?? 1)); ctx.translate(-o.foot[0], -o.foot[1]); ctx.globalAlpha = Math.min(1, a); ctx.drawImage(pic, 0, 0); if (a > 1 && pic === li) { ctx.globalAlpha = a - 1; ctx.drawImage(pic, 0, 0); } ctx.restore(); }
}
/** Which pose a puppet is in at `t`, and how wide it stands: `acts` is [[from, pose], ...], and it goes from one to the next as a paper puppet does, turned
 *  edge-on (`half` seconds either side) and showing its other side, never in one frame. */
export function turned(acts, t, half = 0.15) { let i = 0; while (i + 1 < acts.length && t >= acts[i + 1][0]) i++; let d = 9; for (const [a] of acts.slice(1)) d = Math.min(d, Math.abs(t - a)); const u = Math.min(1, d / half); return { pose: acts[i][1], sx: Math.max(0.07, Math.sin(u * PI / 2)) }; }
/** One frame of a strip of `n` square cells; `foot` in the cell. */
export function frameOf(c, name, n, f, o) {
  const im = img[name], li = img[name + '-light'], w = im.width / n, h = im.height; f = ((Math.floor(f) % n) + n) % n;
  const base = c.getTransform(); for (const [ctx, pic, a, block] of planes(c, im, li, o)) { if (!pic || a <= 0) continue; ctx.save(); ctx.setTransform(base); if (block) ctx.globalCompositeOperation = 'destination-out'; ctx.translate(o.x, o.y); ctx.rotate(o.rot ?? 0); ctx.scale(o.s * (o.flip ? -1 : 1) * (o.sx ?? 1), o.s * (o.sy ?? 1)); ctx.globalAlpha = Math.min(1, a); const [fx, fy] = o.foot ?? [w / 2, h]; ctx.drawImage(pic, f * w, 0, w, h, -fx, -fy, w, h); ctx.restore(); }
}

// ---- jointed heads and figures ------------------------------------------------------------------------------------------------------------

/** Split a picture (and its light) at its joints: each part is the picture inside a polygon plus a disc at its pivot, the body the rest (`cut`: a smaller piece
 *  taken from the body, where it must not open a gap as the part turns). */
export function rig(name, parts) {
  const R = { parts: {}, w: img[name].width, h: img[name].height, order: Object.keys(parts) };
  const cut = (pic, part, only) => { const cv = new OffscreenCanvas(R.w, R.h), c = cv.getContext('2d'); if (only) { c.beginPath(); part.poly.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); if (part.r) { c.moveTo(part.pivot[0] + part.r, part.pivot[1]); c.arc(...part.pivot, part.r, 0, 7); } c.clip(); } c.drawImage(pic, 0, 0); return [cv, c]; };
  for (const kind of ['paper', 'light']) { const pic = img[kind === 'paper' ? name : name + '-light']; if (!pic) continue; const [body, b] = cut(pic);
    for (const [n, part] of Object.entries(parts)) { (R.parts[n] ??= { ...part })[kind] = cut(pic, part, true)[0]; b.save(); b.globalCompositeOperation = 'destination-out'; poly(b, part.cut ?? part.poly); b.fill(); b.restore(); if (part.r) { b.save(); b.beginPath(); b.arc(...part.pivot, part.r, 0, 7); b.clip(); b.drawImage(pic, 0, 0); b.restore(); } }
    R[kind] = body; }
  return R;
}
/** Draw a rig: `o` as `figure`, with `parts: { name: { rot, dx, dy } }`; a part may hang on another (`on`). Hands back a point finder. */
export function drawRig(c, R, o) {
  const local = new DOMMatrix().translateSelf(o.x, o.y).rotateSelf((o.rot ?? 0) * 57.2958).scaleSelf(o.s * (o.flip ? -1 : 1), o.s * (o.sy ?? 1)).translateSelf(-o.foot[0], -o.foot[1]); const ms = { body: local };
  const mOf = (n) => { if (ms[n]) return ms[n]; const p = R.parts[n], q = o.parts?.[n] ?? {}; return (ms[n] = mOf(p.on ?? 'body').translate(p.pivot[0] + (q.dx ?? 0), p.pivot[1] + (q.dy ?? 0)).rotate((q.rot ?? 0) * 57.2958).scale(q.sx ?? 1, q.sy ?? 1).translate(-p.pivot[0], -p.pivot[1])); };
  const base = c.getTransform(); for (const [ctx, kind, a, block] of planes(c, 'paper', 'light', o)) { if (!R[kind] || a <= 0) continue; ctx.save(); if (block) ctx.globalCompositeOperation = 'destination-out'; ctx.globalAlpha = Math.min(1, a);
    for (const n of ['body', ...R.order]) { ctx.setTransform(base.multiply(mOf(n))); ctx.drawImage(n === 'body' ? R[kind] : R.parts[n][kind], 0, 0); } ctx.restore(); }
  return (n, [x, y]) => { const p = mOf(n).transformPoint(new DOMPoint(x, y)); return [p.x, p.y]; };
}

// ---- words ----------------------------------------------------------------------------------------------------------------------------------

export function words(str, x, y, px, k, o = {}) {
  const c = wordsUp; c.save(); c.font = `${o.style ?? ''} ${o.weight ?? 400} ${px}px '${o.font ?? 'IM Fell English'}'`; c.letterSpacing = `${o.space ?? 1.5}px`; const span = () => [...str].reduce((n, ch) => n + c.measureText(ch).width, 0) - (o.space ?? 1.5); let wide = span(); if (wide > 536) { px *= 536 / wide; c.font = `${o.style ?? ''} ${o.weight ?? 400} ${px}px '${o.font ?? 'IM Fell English'}'`; } /* (what the tallest phone shows, and a little to spare) */ let cx = x - span() / 2; const n = str.length; c.fillStyle = o.col ?? '#ffe6c4';
  for (let i = 0; i < n; i++) { const a = sat(k * (n + 3) - i); if (a > 0) { c.globalAlpha = a * (o.alpha ?? 1); c.fillText(str[i], cx, y + (1 - a) * (o.rise ?? 6)); } cx += c.measureText(str[i]).width; } c.restore();
}
/** A film's words: [lines, from, until (then half a second to go), { title, name, y }]. A title is set in the display face near the top, a name large
 *  with its byline under it, a line of the story low in the frame. All inside x 85 to 635, which every phone shows. */
function legend(t, L, col) {
  for (const [lines, t0, t1, o = {}] of L) { const a = 1 - seg(t, t1, t1 + 0.5); if (t < t0 || a <= 0) continue; const total = lines.join('').length, d = Math.min(1.4, 0.045 * total); let done = 0;
    lines.forEach((s, i) => { const k = seg(t, t0 + d * done / total, t0 + d * (done + s.length) / total); done += s.length; if (k <= 0) return;
      if (o.name) i === 0 ? words(s, 360, o.y ?? 1096, o.px ?? 88, k, { font: 'Cinzel Decorative', weight: 900, space: 5, alpha: a, col }) : words(s, 360, (o.y ?? 1096) + 56 * (o.px ?? 88) / 88, 36, k, { alpha: a, col });
      else if (o.title) words(s, 360, (o.y ?? 250) + i * 62, 50, k, { font: 'Cinzel Decorative', weight: 700, space: 2.5, alpha: a, col });
      else words(s, 360, (lines.length > 1 ? 1130 : 1156) + i * 54, 44, k, { alpha: a, col }); }); }
}

/** Load an Eidolon's pictures and hang its film on the page. */
export async function run(E, part) {
  const get = async (n) => createImageBitmap(await (await fetch(`work/${n}`)).blob()); glx = makeGL(document.getElementById('film'), E.glass);
  await Promise.all(E.pics.flatMap((n) => [n, n + '-light']).map(async (n) => { const r = await fetch(`work/${n}.png`); if (r.ok) img[n] = await createImageBitmap(await r.blob()); }));
  for (const l of E.lands) tex[l] = glx.tex(await get(`land-${l}.jpg`), true);
  await Promise.all(["40px 'IM Fell English'", "900 40px 'Cinzel Decorative'", "700 40px 'Cinzel Decorative'"].map((f) => document.fonts.load(f)));
  E.ready?.(); const film = E.films[part];
  const frame = (t) => { wipe([far, mid, near, glow, wordsUp, lit]); const G = { uTime: t, uCam: [360, 640, 1, 0], uRect: [-90, -150, 900, 1580], uLight2: [0, 0], uLight2R: 100, uLight2I: 0, uLight2Col: [1, 1, 1], ...E.G0 };
    const C = { uTime: t, uLightS: [360, 560], uWind: [0, 1], uHaze: 0.5, uShaft: 0.7, uSnow: 0, uEmber: 0, uSilt: 0, uWarp: 0, uKeep: 0, uSeed: Math.round(t * FPS) % 251, uFarTint: [0.05, 0.02, 0.02], uEdge: [0, 0, 0], uDusk: [1, 1, 1], uFlash: 0, uFlashCol: [1, 1, 1], uFade: Math.max(film.fadeIn === 0 ? 0 : 1 - seg(t, 0, film.fadeIn ?? 0.5), film.fadeOut === 0 ? 0 : seg(t, film.total - (film.fadeOut ?? 0.6), film.total - 0.05)), ...E.C0 };
    film.draw(t, G, C); legend(t, film.words, E.ink); glx.draw(G, C, { uFar: far.canvas, uMid: mid.canvas, uNear: near.canvas, uGlow: glow.canvas, uWords: wordsUp.canvas }, E.under ? { uLit: lit.canvas } : {}); return document.getElementById('film').toDataURL('image/png'); };
  window.FILM = { fps: FPS, total: film.total, frame }; window.ready = true;
}
