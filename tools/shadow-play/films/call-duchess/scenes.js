// CALL-DUCHESS: "What She Carries". The heath at dusk, a host coming over the hill, and a goat. What people have lost comes up out of the heather and goes to her, thing by thing; her
// horns grow across the window with every one of them hanging there; she is seen whole. She bleats, once, and the torches bend. Then she takes it all over the hill, through them.

import { light, ember, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, hideBehindMid, top, topGlow, img, tex, camAll, toScreen, poly, drawFrame, fire } from '/kit/engine.js';
import { HEARTH, LOST, HEATHER, lit, thing, heather, man, hearth, heath } from '/kit/films/call-duchess/cast.js';

export const RUN = 6.3;
const GO = 0.75, GROW = 2.15, WHOLE = 4.1, CRY = 4.55, HUSH = 5.35, LOW = 5.55, NEAR = 7.75, FILL = 8.0, FULL = 8.42;
const FOOT = [318, 1012], ridge = (x) => 1006 - 26 * Math.sin((x + 60) * 0.0052) - 5 * Math.sin(x * 0.031);
const HOST = []; for (let i = 0; i < 17; i++) HOST.push({ k: i % 3 ? 'grunt' : 'knight', x: 452 + i * 27 + 8 * rnd(i), s: 0.3 + 0.05 * rnd(i + 3), i });
const pole = (c, x, y, h, a) => { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-1.6, -h, 3.2, h); c.restore(); };

/** The one long take: the goat, the lost things, the beast, the bleat, the head going down. */
export function hill(t, G, A) {
  const grow = io(seg(t, GROW - 0.15, WHOLE - 0.35)), cry = out(seg(t, CRY, CRY + 0.5)), hush = io(seg(t, HUSH - 0.3, HUSH)) * (1 - seg(t, RUN - 0.1, RUN)), low = io(seg(t, LOW, RUN));
  const cam = [lerp(lerp(330, 300, io(seg(t, 0, GROW))), 360, grow), lerp(lerp(880, 850, seg(t, 0, GROW)), 596, grow), lerp(lerp(1.62, 1.85, io(seg(t, 0.2, GROW))), 1, grow) + 0.06 * io(seg(t, CRY, RUN))]; const L = [lerp(560, 430, grow), lerp(900, 640, grow)];
  heath(G, A, tex, { glass: { uCam: cam, uLight: L, uLightR: lerp(330, 520, grow), uLightI: (1.05 + 0.25 * grow) * breath(t) * (1 - 0.55 * hush), uAmb: 0.13 * (1 - 0.5 * hush), uDisc: [L[0], L[1], lerp(70, 250, grow), lerp(0.7, 0.42, grow) * (1 - 0.6 * hush)], uDiscCol: [1, 0.6, 0.26], uRipple: [410, 470, 1500 * seg(t, CRY, CRY + 1.0), 0.9 * (1 - seg(t, CRY + 0.5, CRY + 1.05))] }, air: { uLightS: toScreen(cam, L), uFog: [0.35 + 0.3 * grow, 1, 0], uFogCol: [0.2, 0.08, 0.05] } }); camAll(cam);
  // (hills behind, hazed)
  far.fillStyle = '#000'; for (const [y, a, w, p] of [[900, 60, 0.004, 2], [958, 40, 0.007, 4.4]]) { far.beginPath(); far.moveTo(-600, 1700); for (let x = -600; x <= 1400; x += 14) far.lineTo(x, y - a * Math.sin(x * w + p)); far.lineTo(1400, 1700); far.fill(); }
  // (the ground, and the heather on it)
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-400, 1700); for (let x = -400; x <= 1200; x += 10) mid.lineTo(x, ridge(x)); mid.lineTo(1200, 1700); mid.fill();
  // (the beast: what was the dark behind the goat stands up out of the ground mist, the coat first, then the neck, then the horns; and as each lost thing goes in at her brow it is
  // hanging there, lit)
  const S = 0.63 + 0.012 * Math.sin(t * 1.7) * grow, fx = 348, fy = 1030, rise = io(seg(t, GROW - 0.1, WHOLE - 0.35)), lowF = low * 8.4, top0 = lerp(fy + 20, fy - 1190 * S, rise);
  if (t > GROW - 0.1) {
    const lights = lerp(0.3, 0.95, seg(t, GROW + 0.3, WHOLE)) * (1 - 0.35 * hush), up = 1 + 0.018 * hump(t, CRY - 0.15, CRY + 0.9);
    const put = (c, im) => { c.beginPath(); c.moveTo(-600, 1800); for (let x = -600; x <= 1300; x += 20) c.lineTo(x, top0 + 26 * Math.sin(x * 0.02 + t * 2) + 14 * Math.sin(x * 0.05 - t * 3)); c.lineTo(1300, 1800); c.clip(); c.translate(fx, fy); c.scale(S, S * up); c.drawImage(im, -564, -1100, 1152, 1152); };
    if (low <= 0) lit(img.fig, img.figL, put, lights); else lit(img.lower, img.lowerL, (c, im) => drawFrame(c, im, 12, lowF, fx + 2, fy + 4, S * 1.6, false, 0.885), 0.9);
    if (rise < 1) for (let i = 0; i < 13; i++) light(glow, -60 + i * 70 + 30 * Math.sin(t + i * 2), top0 + 16 * Math.sin(i * 1.9 + t * 2), 84, [0.5, 0.42, 0.5], 0.12 * Math.sin(PI * sat(rise * 1.02)), 1.7);
    { const hung = (x, y) => [lerp(x, 228 + x * 0.3, low), lerp(low > 0 ? y * 0.88 : y, -500 + (y + 850) * 0.6, low)]; [[-348, -830], [-259, -764], [341, -846], [-129, -865], [470, -818]].forEach(([x0, y0], i) => { const [x, y] = hung(x0, y0), on = out(seg(t, 2.95 + i * 0.2, 3.25 + i * 0.2)); if (on > 0) light(glow, fx + x * S, fy + y * S * up, 30 * (1 + 0.7 * hump(t, 2.95 + i * 0.2, 3.5 + i * 0.2) + 0.7 * hump(t, CRY - 0.1, CRY + 1)), LOST, 0.3 * on); });
      for (const [x, y] of [[-59, -880], [12, -900], [-190, -905], [300, -930], [420, -905]].map(([a, b]) => hung(a, b))) light(glow, fx + x * S, fy + y * S * up, 12, LOST, (0.6 + 0.3 * Math.sin(t * 3 + x)) * seg(t, 3.7, 4.1));
      if (low <= 0) light(glow, fx + 184 * S, fy - 924 * S * up, 9, [1, 0.66, 0.16], seg(t, 3.5, 3.8)); }
  }
  // (the goat: she walks on to the hill's top and stands; black before the beast, she is simply gone into her)
  if (t < GROW + 0.8) { const w = seg(t, 0, GO + 0.1), x = lerp(150, FOOT[0], out(w) * 0.4 + 0.6 * w), going = w < 1, f = going ? Math.floor((x - 150) / 88 * 6 + 60) % 6 : Math.floor(t * 3) % 6; const put = (c, im) => drawFrame(c, im, 6, f, x, ridge(x) + 6, 0.42, false, 0.935); lit(img[going ? 'goat' : 'stand'], img[going ? 'goatL' : 'standL'], put, 0.8 * (1 - seg(t, GROW + 0.1, GROW + 0.6))); }
  // (the host, coming over from the right: small, with torches; it stops when it sees her, and quails when she cries)
  const come = 1 - io(seg(t, 0, 2.6)), quail = seg(t, GROW + 0.5, WHOLE); for (const h of HOST) { const x = h.x + 210 * come + 34 * cry * rnd(h.i + 9), y = ridge(x) + 5, f = come > 0.02 ? Math.floor(t * 9 + h.i) : 0; man(mid, h.k, x, y, h.s, f, true); glow.save(); glow.globalCompositeOperation = 'destination-out'; man(glow, h.k, x, y, h.s, f, true); glow.restore();
    mid.fillStyle = '#000'; const lean = -0.06 + 0.26 * quail * rnd(h.i) + 0.5 * cry * (1 - hush); if (h.i % 2) pole(mid, x - 6, y - 14, 92, lean); else { pole(mid, x - 8, y - 22, 52, lean); const q = [x - 8 + Math.sin(lean) * 54, y - 22 - Math.cos(lean) * 54], a = (1 - 0.75 * cry) * (1 - 0.6 * hush); const p = toScreen(cam, q); fire(glow, p[0], p[1], 26 * cam[2] * a, t, h.i); light(glow, q[0], q[1], 46, HEARTH, 0.4 * a); } }
  // (what was lost: up out of the heather, each on its own way to her, and in at her brow)
  for (let i = 0; i < 5; i++) { const t0 = 0.72 + i * 0.27, q = seg(t, t0, t0 + 1.5 + i * 0.05); if (q <= 0 || q >= 1) continue; const s = io(q), a = [[208, 1070], [470, 1092], [120, 1110], [402, 1130], [262, 1140]][i], b = [FOOT[0] + 44, lerp(ridge(FOOT[0]) - 84, 560, grow)], x = lerp(a[0], b[0], s * s) + 46 * Math.sin(q * PI) * (i % 2 ? 1 : -1), y = lerp(a[1], b[1], s) - 60 * Math.sin(q * PI);
    thing(i, x, y, 0.36 * (1 - 0.55 * seg(q, 0.7, 1)), 0.35 * Math.sin(t * 2 + i * 2), sat(q * 5) * (1 - seg(q, 0.88, 1))); }
  heather(mid, -40, 780, ridge, 11, 34, t, 3, 1 - 1.6 * cry * (1 - hush), 0.12); nearRaw.fillStyle = '#000'; heather(nearRaw, -80, 820, () => 1190, 30, 150, t, 40, 1);
  return 7;
}
/** She runs, and we run beside her. */
export function run(t, G, A) {
  const u = t - RUN, sp = lerp(500, 1500, sat(u / 0.5)), way = 1500 * u - 1000 * 0.5 * (1 - Math.exp(-u / 0.25)) * 0.5, near = inn(seg(t, NEAR, FULL)), hop = Math.abs(Math.sin(u * 12.6)); const cam = [360 + way * 0.16, 640, 1.04], L = [360 + way * 0.16 + 60, 720];
  heath(G, A, tex, { glass: { uCam: cam, uRect: [-90 + way * 0.16, -150, 900, 1580], uLight: L, uLightR: 520, uLightI: 1.15 * breath(t) + 0.5 * near, uDisc: [L[0], L[1] - 20, 210, 0.5], uDiscCol: [1, 0.6, 0.26] }, air: { uLightS: toScreen(cam, L), uW: 0.7, uWind: [-5, -0.2], uFog: [0.55, 1, 0], uFogCol: [0.24, 0.1, 0.05] } }); camAll([360, 640, 1]);
  const g = (x) => 1040 - 14 * Math.sin((x + way) * 0.006) - 5 * Math.sin((x + way) * 0.027); far.fillStyle = '#000'; far.beginPath(); far.moveTo(-400, 1700); for (let x = -400; x <= 1200; x += 14) far.lineTo(x, 930 - 54 * Math.sin((x + way * 0.35) * 0.005)); far.lineTo(1200, 1700); far.fill();
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-100, 1700); for (let x = -100; x <= 820; x += 10) mid.lineTo(x, g(x)); mid.lineTo(820, 1700); mid.fill();
  const K = lerp(lerp(0.82, 1, io(seg(t, RUN + 0.1, NEAR))), 3.2, near), x = lerp(268, 312, io(seg(t, RUN, NEAR))) - 20 * near, y = lerp(1052, 1700, near) - 26 * hop * (1 - near), f = Math.floor(u * 24 + 1) % 12; const front = x + 270 * K;
  // (the fire's own light low on the hill before her, for the host to stand black against)
  light(glow, 610, g(610) - 96, 300, HEARTH, 0.5 * (1 - near), 1.4);
  // (the host before her: up and over)
  for (let i = 0; i < 15; i++) { const at = 470 + i * 168 + 60 * rnd(i), px = at + 60 - way * 0.98, hit = px < front; let X = px, Y = g(px) + 6, r = 0, s = 0.56 + 0.1 * rnd(i + 5); const k = i % 3 ? 'grunt' : 'knight';
    if (hit) { const d = (front - px) / 1500; X = front + (rnd(i + 2) * 760 - 420) * d; Y -= (1750 + 700 * rnd(i + 3)) * d - 2100 * d * d; r = (3 + 7 * rnd(i + 7)) * d * (i % 2 ? 1 : -1); s *= 1 + 0.5 * d; } if (X > 900 || X < -160 || Y > 1500) continue;
    man(mid, k, X, Y, s, hit ? 1 : Math.floor(t * 8 + i), true, r); glow.save(); glow.globalCompositeOperation = 'destination-out'; man(glow, k, X, Y, s, hit ? 1 : Math.floor(t * 8 + i), true, r); glow.restore(); }
  hideBehindMid();
  const put = (c, im) => drawFrame(c, im, 12, f, x, y, K, false, 0.885); lit(img.charge, img.chargeL, put, 0.95);
  // (petals and turf off her hooves, and the lights of what she carries drawn out behind her)
  for (let i = 0; i < 46; i++) { const q = ((u * 1.6 + rnd(i)) % 1), px = x + 220 - 620 * q * (0.6 + rnd(i + 4)), py = g(px) - (30 + 300 * rnd(i + 8)) * Math.sin(q * PI) * (0.4 + q), s = (4 + 9 * rnd(i + 1)) * (1 + near); mid.save(); mid.translate(px, py); mid.rotate(q * 9 + i); mid.fillStyle = '#000'; mid.beginPath(); mid.ellipse(0, 0, s, s * 0.45, 0, 0, 7); mid.fill(); mid.restore(); if (i % 4 === 0) light(glow, px, py, 12, HEATHER, 0.6 * (1 - q)); }
  glow.save(); glow.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const hx = x + (-120 + i * 52) * K * 1.1, hy = y - (470 + 30 * Math.sin(i * 1.7) - 26 * Math.abs(i - 2)) * K * 0.98, len = (260 + 160 * rnd(i)) * (0.5 + 0.5 * K), wv = 22 * Math.sin(u * 8 + i); const gr = glow.createLinearGradient(hx, 0, hx - len, 0); gr.addColorStop(0, 'rgba(190,255,218,0.5)'); gr.addColorStop(1, 'rgba(150,255,200,0)'); glow.fillStyle = gr;
    glow.beginPath(); glow.moveTo(hx, hy - 5); glow.bezierCurveTo(hx - len * 0.35, hy - 8 + wv, hx - len * 0.7, hy + wv * 0.4, hx - len, hy + wv); glow.bezierCurveTo(hx - len * 0.7, hy + 8 + wv * 0.4, hx - len * 0.35, hy + 7 + wv, hx, hy + 5); glow.fill(); light(glow, hx, hy, 20, LOST, 0.7); } glow.restore();
  heather(mid, -60, 780, g, 15, 44, t, Math.floor(way / 15), -1.6); nearRaw.fillStyle = '#000'; heather(nearRaw, -120 - (way * 1.7 % 44), 860, () => 1230, 44, 190, t, Math.floor(way * 1.7 / 44), -1.4);
  return 9;
}
export function before(t, P) {
  const beat = t > RUN ? 9 * Math.pow(Math.abs(Math.sin((t - RUN) * 12.6)), 6) : 0, k = beat + jolt(t, CRY, 7, 3) + jolt(t, FILL, 18, 5); P.uKick = [0.5 * k * Math.sin(t * 71), k * Math.cos(t * 59)]; P.uFade = 1 - out(seg(t, 0, 0.35));
  hearth(t, inn(seg(t, FILL, FULL)) * 0.35 + 0.65 * seg(t, FILL, FULL), t - FILL);
}
