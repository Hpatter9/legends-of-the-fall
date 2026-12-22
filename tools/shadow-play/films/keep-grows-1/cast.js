// KEEP-GROWS: what the keep's five films share: the hill, the keep in its six stages (the war table's own miniatures) with its windows lit, flags, men.

import { W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, glow, img, camAll, toScreen, poly, light, lock, ground, groundY, drawFrame } from '/kit/engine.js';

export const LAMP = [1, 0.72, 0.3];
/** Where the keep stands (its foot), and how wide each stage is drawn. */
export const KX = 360, KY = 985, WIDE = [390, 410, 550, 560, 550, 620];
/** The box of stage n: x, y, w, h on the scene. */
export const box = (n, k = 1) => { const w = WIDE[n] * k, h = w * img[`keep${n}`].height / img[`keep${n}`].width; return [KX - w / 2, KY - h * 0.94, w, h]; };
export const keep = (c, n) => { const [x, y, w, h] = box(n); c.drawImage(img[`keep${n}`], x, y, w, h); };
/** Its windows; `on(i)` how lit the i-th band from the ground is (8 bands). */
export function windows(n, on, t) { const [x, y, w, h] = box(n), I = img[`win${n}`]; glow.save(); glow.globalCompositeOperation = 'lighter'; for (let i = 0; i < 8; i++) { const a = on(i) * (0.92 + 0.08 * Math.sin(t * 7 + i * 2)); if (a <= 0) continue; const y0 = 1 - (i + 1) / 8; glow.globalAlpha = Math.min(1, a); for (let q = 0; q < 3; q++) glow.drawImage(I, 0, y0 * I.height, I.width, I.height / 8, x, y + y0 * h, w, h / 8); } glow.globalAlpha = 1; glow.filter = 'blur(7px)'; for (let i = 0; i < 8; i++) { const a = on(i); if (a <= 0) continue; const y0 = 1 - (i + 1) / 8; glow.globalAlpha = Math.min(1, a); for (let q = 0; q < 3; q++) glow.drawImage(I, 0, y0 * I.height, I.width, I.height / 8, x, y + y0 * h, w, h / 8); } glow.restore(); }
const RIMS = {};
/** Light along the edge of stage n that faces the sun (`dx`, `dy` in the painting's own pixels, towards the shade), so that it is stone and not a hole. */
export function rim(n, k, dx = 7, dy = 7, col = 'rgb(255,214,140)') { if (k <= 0) return; const I = img[`keep${n}`]; if (!RIMS[n]) { const c = RIMS[n] = document.createElement('canvas'); c.width = I.width; c.height = I.height; const g = c.getContext('2d'); g.drawImage(I, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(I, dx, dy); } const [x, y, w, h] = box(n); glow.save(); glow.globalCompositeOperation = 'lighter'; glow.globalAlpha = k; glow.drawImage(RIMS[n], x, y, w, h); glow.restore(); }
/** The hill it stands on, with the road up to it, and men at work round its foot. */
export function hill(c) { c.fillStyle = '#000'; c.beginPath(); c.moveTo(-300, 1500); for (let x = -300; x <= 1020; x += 10) c.lineTo(x, 1120 - 168 * Math.exp(-Math.pow((x - KX) / 330, 4)) - 8 * Math.sin(x * 0.03)); c.lineTo(1020, 1500); c.fill(); }
export const hillY = (x) => 1120 - 168 * Math.exp(-Math.pow((x - KX) / 330, 4)) - 8 * Math.sin(x * 0.03);
export function men(t, list, mood = 0) { for (const [x0, v, s, d, k] of list) { const x = x0 + v * t; if (x < -60 || x > 780) continue; const y = hillY(x) + 5; drawFrame(mid, img[k ?? 'man'], k ? 8 : 4, v ? t * 9 + d : 0, x, y - (mood ? 12 * mood * Math.abs(Math.sin(t * 8 + d)) : 0), s, v < 0, k ? 0.97 : 0.965); } }
/** A long pennant on a pole at (x, y), streaming; `k` how far it has run out. */
export function pennant(c, x, y, h, L, t, k, dir = 1) { if (k <= 0) return; c.fillRect(x - 1.5, y - h * Math.min(1, k * 3), 3, h * Math.min(1, k * 3)); c.beginPath(); c.moveTo(x, y - h); const n = 12; for (let i = 0; i <= n; i++) { const q = i / n * k; c.lineTo(x + dir * L * q, y - h + 8 * q * L / 60 * Math.sin(t * 6 - i * 0.8) * q + 6 * q); } for (let i = n; i >= 0; i--) { const q = i / n * k; c.lineTo(x + dir * L * q * (i === n ? 0.86 : 1), y - h + 8 * q * L / 60 * Math.sin(t * 6 - i * 0.8) * q + 6 * q + (L * 0.2) * (1 - 0.7 * q)); } c.fill(); }
/** Dust round its foot. */
export function dust(t, t0, n = 26, col = [0.6, 0.55, 0.48], wide = 240) { const q = t - t0; if (q <= 0 || q > 2) return; for (let i = 0; i < n; i++) { const s = rnd(i) < 0.5 ? -1 : 1, u = q / (1.1 + 0.9 * rnd(i + 2)); if (u >= 1) continue; light(glow, KX + s * (wide * (0.3 + 0.7 * rnd(i + 3)) + 120 * out(u)), KY - 10 - 70 * out(u) * rnd(i + 4), 30 + 70 * u, col, 0.055 * (1 - u), 1.3); } }
/** The words every one of them opens with. */
export const NAMES = (roman, name, under, t0, L, col, px = 58) => [{ over: `The keep, ${roman}`, name: 'The Keep Grows', t0: 0.35, t1: Math.min(2.3, t0 - 0.8), t2: Math.min(2.7, t0 - 0.4), y: 210, px: 58, col }, { name, under, t0, t1: L - 0.35, t2: L + 0.2, y: 1176, px, col }];
/** Birds, far off, turning. */
export function birds(c, t, n, x, y, R) { c.lineWidth = 3; for (let i = 0; i < n; i++) { const a = t * 0.6 + i * 1.7, X = x + Math.cos(a) * R * (0.6 + 0.4 * rnd(i)), Y = y + Math.sin(a) * R * 0.35 + 20 * rnd(i + 2), w = 9 * Math.sin(t * 9 + i * 2); c.beginPath(); c.moveTo(X - 14, Y - w); c.quadraticCurveTo(X - 6, Y - 3, X, Y); c.quadraticCurveTo(X + 6, Y - 3, X + 14, Y - w); c.stroke(); } }
