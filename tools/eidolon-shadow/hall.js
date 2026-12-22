// EIDOLON-SHADOW: the Rookery's hall, where each Eidolon's story begins and ends: the Summoner, the arches, the braziers, the bell.
import { PI, glow, wob, poly, ember, halo, flame, figure, FIRE, lerp } from './kit.js';

/** The Summoner: her robe's hem sways, her staff's stone burns green. */
export function summoner(c, pose, t, o) { const f = { foot: [380, 1345], ...o, skew: 0.010 * wob(t) + (o.skew ?? 0) }; figure(c, 'summoner-' + pose, f); const d = o.flip ? -1 : 1; ember(glow, o.x + d * o.s * (212 - 380), o.y + o.s * (150 - 1345), 190 * o.s * (1 + 0.1 * wob(t * 2)), [0.25, 0.95, 0.5], (o.stone ?? 0.8)); }
/** A brazier on its stand, its fire leaning by `lean`; `cold` turns its fire to blue. */
export function brazier(c, x, y, s, t, seed, k = 1, lean = 0, cold = 0) { c.save(); c.translate(x, y); c.scale(s, s); poly(c, [[-34, -150], [34, -150], [22, -118], [6, -112], [5, -14], [26, 0], [-26, 0], [-5, -14], [-6, -112], [-22, -118]]); c.fill(); c.restore(); flame(glow, x, y - 146 * s, 62 * s, 130 * s, t, seed, k * (1 - cold), lean); if (cold > 0) flame(glow, x, y - 146 * s, 46 * s, 96 * s, t * 0.7, seed, k * cold, lean, true); halo(glow, x, y - 190 * s, 210 * s, cold > 0.5 ? [0.2, 0.7, 1] : FIRE, 0.22 * k); }
/** The Rookery's hall in section: pillars and pointed arches standing on `y`. */
export function arches(c, y, x0, n, span, h, w) {
  for (let i = 0; i < n; i++) { const x = x0 + i * span; c.fillRect(x - w / 2, y - h, w, h); c.fillRect(x - w * 0.85, y - 26, w * 1.7, 26); c.fillRect(x - w * 0.8, y - h * 0.62, w * 1.6, 16); if (i === n - 1) break;
    c.beginPath(); c.rect(x - 1, y - h - 700, span + 2, 700 + h * 0.62); c.moveTo(x + w / 2, y - h * 0.38); const a = x + w / 2, b = x + span - w / 2, m = (a + b) / 2; c.lineTo(a, y - h * 0.6); c.quadraticCurveTo(a + 6, y - h * 0.86, m, y - h * 1.02); c.quadraticCurveTo(b - 6, y - h * 0.86, b, y - h * 0.6); c.lineTo(b, y - h * 0.38); c.closePath(); c.fill('evenodd'); }
}
export function bell(c, x, y, s, a, k = 1) { c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s); c.beginPath(); c.moveTo(-7, -4); c.lineTo(-7, 14); c.bezierCurveTo(-30, 22, -28, 60, -44, 86); c.lineTo(44, 86); c.bezierCurveTo(28, 60, 30, 22, 7, 14); c.lineTo(7, -4); c.closePath(); c.fill(); c.beginPath(); c.arc(0, -10, 9, 0, 7); c.fill(); c.beginPath(); c.arc(8 * Math.sin(a * 4), 94, 11, 0, 7); c.fill(); c.restore();
  const g = glow; g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.strokeStyle = `rgba(255,226,170,${0.9 * k})`; g.lineWidth = 3; g.beginPath(); g.moveTo(-15, 26); g.bezierCurveTo(-24, 44, -22, 60, -32, 78); g.stroke(); g.lineWidth = 2; g.beginPath(); g.moveTo(-36, 80); g.lineTo(36, 80); g.stroke(); g.restore(); }
