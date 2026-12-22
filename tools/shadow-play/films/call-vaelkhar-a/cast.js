// What both of Vaelkhar's calls share: a paper figure with a thin rim of light, so that one stands clear of another in the dark; his eye; a man's eyes.

import { mid, glow, light } from '/kit/engine.js';

export const VIOLET = [0.62, 0.24, 1];
/** Where the eyes are in a soldier's strip, from his feet, and its frames. */
export const EYE = { knight: [8, -206], man: [6, -232], grunt: [14, -196] }, FRAMES = { knight: 8, man: 4, grunt: 5 };
const RIMS = new Map();
/** A strip's (or a painting's) upper edges alone, `d` of its own pixels thick, in `col`. */
export function rimOf(im, d = 2.4, col = 'rgb(172,104,255)', dx = 0.6) { if (!RIMS.has(im)) RIMS.set(im, new Map()); const own = RIMS.get(im), key = `${d}|${col}|${dx}`; if (!own.has(key)) { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); g.globalCompositeOperation = 'destination-out'; g.drawImage(im, dx * d, d); own.set(key, c); } return own.get(key); }
/** Draw with `put(ctx, image)` in black on `mid`, out of the light behind it on `glow`, and its rim on `glow`, `k` strong. */
export function rimmed(im, put, k, d, col, dx) { mid.save(); put(mid, im); mid.restore(); glow.save(); glow.globalCompositeOperation = 'destination-out'; put(glow, im); glow.restore(); if (k > 0) { glow.save(); glow.globalCompositeOperation = 'lighter'; glow.globalAlpha = Math.min(1, k); put(glow, rimOf(im, d, col, dx)); glow.restore(); } }
/** An eye of his, cut sharp: an almond with its light, `d` which side, `op` how open. */
export function almond(c, x, y, s, d, op, halo = 0.16) { if (op <= 0.01) return; c.save(); c.translate(x, y); c.rotate(d * -0.2); c.scale(d * s, s); c.globalCompositeOperation = 'lighter'; const h = 40 * op, g = c.createLinearGradient(-86, 0, 96, 0); g.addColorStop(0, 'rgba(236,210,255,1)'); g.addColorStop(0.6, 'rgba(178,92,255,1)'); g.addColorStop(1, 'rgba(96,20,220,0.9)'); c.fillStyle = g; c.beginPath(); c.moveTo(-88, 14); c.quadraticCurveTo(-20, -h * 1.5, 104, -34 * op); c.quadraticCurveTo(40, h, -88, 14); c.fill(); c.globalCompositeOperation = 'destination-out'; c.beginPath(); c.ellipse(4, -3, 8, h * 0.8, 0.1, 0, 7); c.fill(); c.restore(); light(c, x, y, 190 * s, VIOLET, halo * op, 1.2); }
/** The two eyes of a shadow, at places on the canvas. */
export function slits(P, r, k) { if (k <= 0) return; P.forEach(([x, y], i) => { glow.save(); glow.setTransform(1, 0, 0, 1, x, y); glow.globalCompositeOperation = 'lighter'; glow.rotate(i ? -0.25 : 0.25); glow.fillStyle = `rgba(226,188,255,${k})`; glow.beginPath(); glow.ellipse(0, 0, r, r * 0.4 * k, 0, 0, 7); glow.fill(); glow.setTransform(1, 0, 0, 1, 0, 0); light(glow, x, y, r * 2.8, VIOLET, 0.34 * k, 1); glow.restore(); }); }
