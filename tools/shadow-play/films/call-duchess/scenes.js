// CALL-DUCHESS: "What She Carries". The heath at dusk, close and low: a goat in the heather, and what people have lost waking round her. She stands, and the dark behind her stands up too, up and up,
// out of the top of the picture. One lost thing is hung on its horn, and lights. She is seen whole, with a host before her. Her great face; silence; one bleat, and the torches go out and the heath lies
// flat. Then she carries it all through them: beside us first, and then straight at us, into the hearth's light.

import { light, ember, mist, W, H, PI, sat, lerp, seg, io, out, inn, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, hideBehindMid, img, tex, camAll, camSet, toScreen, drawFrame, fire, limb } from '/kit/engine.js';
import { HEARTH, LOST, HEATHER, lit, thing, heather, foe, hearth, heath } from '/kit/films/call-duchess/cast.js';

/** When each shot begins, and the marks within them. */
export const T = { open: 0, rise: 1.3, keep: 3.0, whole: 3.75, face: 5.0, cry: 5.8, run: 6.7, front: 7.4, fill: 8.2, full: 8.62 };
const HUSH = T.cry - 0.3;
/** The five things in her horns, from the foot of the painted figure. */
const HUNG = [[-348, -830], [-259, -764], [-129, -865], [341, -846], [470, -818]], SPARKS = [[-59, -880], [12, -900], [-190, -905], [300, -930], [420, -905]];
const hills = (rows, x0 = -600, x1 = 1400) => { far.fillStyle = '#000'; for (const [y, a, w, p] of rows) { far.beginPath(); far.moveTo(x0, 2200); for (let x = x0; x <= x1; x += 14) far.lineTo(x, y - a * Math.sin(x * w + p)); far.lineTo(x1, 2200); far.fill(); } };
const ground = (y, x0 = -500, x1 = 1300) => { mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(x0, 2200); for (let x = x0; x <= x1; x += 10) mid.lineTo(x, y(x)); mid.lineTo(x1, 2200); mid.fill(); };
/** The painted beast standing, her foot at (x, y); `only` a clip to draw her inside. */
const stand = (x, y, S, up, k, only) => lit(img.fig, img.figL, (c, im) => { only?.(c); c.translate(x, y); c.scale(S, S * up); c.drawImage(im, -564, -1100, 1152, 1152); }, k);
const hungLights = (t, x, y, S, k = 1, big = 0) => { HUNG.forEach(([a, b]) => light(glow, x + a * S, y + b * S, 30 * (1 + 0.8 * big), LOST, 0.32 * k)); for (const [a, b] of SPARKS) light(glow, x + a * S, y + b * S, 12, LOST, (0.6 + 0.3 * Math.sin(t * 3 + a)) * k); light(glow, x + 184 * S, y - 924 * S, 9, [1, 0.66, 0.16], k); };
/** The host: torches, and the light they throw. */
const torch = (cam, x, y, s, t, k, a) => { if (a <= 0) return; const p = toScreen(cam, [x, y]); fire(glow, p[0], p[1], s * cam[2] * a, t, k); light(glow, x, y - s * 0.4, s * 2.2, HEARTH, 0.34 * a); };

/** Low in the heather, close: a goat, and what is lost beginning to shine about her. */
export function open(t, G, A) {
  const push = io(seg(t, 0, T.rise)), cam = [lerp(350, 380, push), lerp(800, 770, push), lerp(1, 1.08, push)], L = [560, 930], y = (x) => 1120 - 14 * Math.sin((x + 60) * 0.008) - 5 * Math.sin(x * 0.031);
  heath(G, A, tex, { glass: { uCam: [360, 640, 1.25], uLight: L, uLightR: 420, uLightI: 1.15 * breath(t), uAmb: 0.12, uDisc: [L[0], L[1], 120, 0.7], uDiscCol: [1, 0.6, 0.26], uCell: 120 }, air: { uLightS: toScreen(cam, L), uFog: [0.55, 1, 0], uFogCol: [0.22, 0.09, 0.06] } }); camAll(cam);
  hills([[1010, 40, 0.005, 2.6]]); ground(y);
  // (far off, the host's torches coming over the hill)
  for (let i = 0; i < 7; i++) { const x = 610 + i * 27 - 30 * push, h = 972 + 10 * Math.sin(i * 2); torch(cam, x, h, 15, t, i, 0.9); }
  const w = seg(t, 0, 0.85), going = w < 1, x = lerp(200, 336, w), f = going ? Math.floor(t * 11) % 6 : Math.floor(t * 3) % 6;
  lit(img[going ? 'goat' : 'stand'], img[going ? 'goatL' : 'standL'], (c, im) => drawFrame(c, im, 6, f, x, y(x) + 14, 2.05, false, 0.935), 0.95);
  heather(mid, -120, 900, (a) => y(a) + 20, 16, 74, t, 3, 1, 0.16);
  for (let i = 0; i < 4; i++) light(glow, 40 + i * 220, 1240, 170, HEATHER, 0.08, 1.5);
  [[600, 1180, 0], [130, 1210, 3], [400, 1230, 4]].forEach(([a, b, i], n) => { const q = seg(t, 0.35 + n * 0.22, 1.6 + n * 0.1); if (q > 0) thing(i, a + 14 * Math.sin(t * 2 + n), b - 150 * io(q), 0.62, 0.25 * Math.sin(t * 1.8 + n * 2), sat(q * 3)); });
  nearRaw.fillStyle = '#000'; heather(nearRaw, -120, 860, () => 1290, 34, 200, t, 40, 1);
  return 9;
}
/** She stands still, small, at the foot of the picture; the dark behind her gets up, and we look up, and up. */
export function rise(t, G, A) {
  const u = seg(t, T.rise, T.keep), up = io(seg(t, T.rise + 0.05, T.keep - 0.25)), tilt = io(seg(t, T.rise + 0.25, T.keep)), z = lerp(1.3, 0.86, io(seg(t, T.rise, T.keep - 0.4)));
  const cam = [lerp(420, 380, tilt), lerp(850, 452, tilt), z], L = [540, lerp(900, 560, tilt)], fx = 262, fy = 1120, S = 1.22, top0 = lerp(fy + 40, fy - 1230 * S, up), y = (x) => 1108 - 12 * Math.sin((x + 60) * 0.006) - 4 * Math.sin(x * 0.031);
  heath(G, A, tex, { glass: { uCam: [lerp(360, 380, tilt), lerp(860, 560, tilt), 1.05 * z / 0.86], uLight: L, uLightR: lerp(330, 560, tilt), uLightI: 1.25 * breath(t), uDisc: [L[0], L[1], lerp(120, 300, tilt), 0.5], uDiscCol: [1, 0.6, 0.26], uCell: 110 }, air: { uLightS: toScreen(cam, L), uFog: [0.5, 1, 0], uFogCol: [0.22, 0.09, 0.06] } }); camAll(cam);
  hills([[1000, 60, 0.004, 2], [1060, 34, 0.007, 4.4]]);
  // (the coat first, then the neck, then the horns, out of the ground mist and out of the top of the picture)
  stand(fx, fy, S, 1, lerp(0.35, 0.9, u), (c) => { c.beginPath(); c.moveTo(-900, 2400); for (let x = -900; x <= 1600; x += 20) c.lineTo(x, top0 + 34 * Math.sin(x * 0.014 + t * 2) + 18 * Math.sin(x * 0.04 - t * 3)); c.lineTo(1600, 2400); c.clip(); });
  if (up < 1) for (let i = 0; i < 15; i++) light(glow, -260 + i * 92 + 30 * Math.sin(t + i * 2), top0 + 20 * Math.sin(i * 1.9 + t * 2), 110, [0.5, 0.42, 0.5], 0.13 * Math.sin(PI * sat(up * 1.02)), 1.7);
  ground(y);
  // (a low light before them; the small one stands black on it beyond the great one's foot)
  light(glow, 640, 1090, 210, HEARTH, 0.3 * seg(t, T.rise + 0.1, T.rise + 0.7), 1.6);
  for (let i = 0; i < 5; i++) { const t0 = T.rise + 0.1 + i * 0.16, q = seg(t, t0, t0 + 1.35); if (q <= 0 || q >= 1) continue; const s = io(q), a = [[180, 1090], [560, 1100], [60, 1120], [470, 1130], [330, 1140]][i], b = [fx + HUNG[i][0] * S, fy + HUNG[i][1] * S]; thing(i, lerp(a[0], b[0], s) + 60 * Math.sin(q * PI) * (i % 2 ? 1 : -1), lerp(a[1], b[1], s), 0.4, 0.35 * Math.sin(t * 2 + i * 2), sat(q * 5)); }
  lit(img.stand, img.standL, (c, im) => drawFrame(c, im, 6, Math.floor(t * 3) % 6, 612, y(612) + 5, 0.56, false, 0.935), 1);
  heather(mid, -200, 960, y, 12, 40, t, 3, 1, 0.12); nearRaw.fillStyle = '#000'; heather(nearRaw, -300, 1100, () => 1290, 34, 170, t, 40, 1);
  return 8;
}
/** Close: a ring somebody lost, let down on to her horn, and lit there. */
export function keep(t, G, A) {
  const u = t - T.keep, on = out(seg(u, 0.24, 0.5)), z = lerp(1, 1.07, seg(u, 0, 0.75)), cam = [360, 640, z];
  heath(G, A, tex, { glass: { uCam: [500, 300, 1.7], uLight: [560, 380], uLightR: 420, uLightI: 0.8 * breath(t), uAmb: 0.1, uDisc: [600, 420, 330, 0.4], uDiscCol: [1, 0.6, 0.26], uCell: 130 }, air: { uLightS: [560, 420], uFog: [0.3, 1, 0], uFogCol: [0.2, 0.08, 0.05] } }); camAll(cam);
  // (the horn's end, from her own painting, without what hangs there: this is the thing being hung)
  lit(img.horn, img.hornL, (c, im) => { c.translate(-300, -30); c.scale(1.25, 1.25); c.beginPath(); c.rect(0, 0, 3072, 960); c.rect(396, 500, 84, 210); c.clip('evenodd'); c.drawImage(im, -120, -60); }, 0.75);
  const sway = 0.16 * Math.exp(-3 * u) * Math.cos(u * 11), px = 250, py = 520, fall = -300 * (1 - out(seg(u, 0, 0.26))), hang = 150;
  mid.save(); mid.translate(px, py); mid.rotate(sway); mid.strokeStyle = '#000'; mid.lineWidth = 7; mid.beginPath(); mid.moveTo(0, -60); mid.lineTo(0, hang + fall); mid.stroke(); mid.restore();
  const x = px - Math.sin(sway) * (hang + 190), y = py + Math.cos(sway) * (hang + 190) + fall;
  light(glow, x, y + 60, 330, LOST, 0.42 * on); light(glow, x - 20, y + 60, 120, LOST, 0.35 * on);
  lit(img.thingA, img.thingAL, (c, im) => { c.translate(x, y); c.rotate(sway); drawFrame(c, im, 3, 0, 0, 0, 1.9, false, 0.5); }, lerp(0.12, 1, on));
  for (let i = 0; i < 16; i++) { const a = i * 2.4 + rnd(i), r = 60 + 260 * out(seg(u, 0.24, 0.75)) * (0.4 + rnd(i + 3)); light(glow, x + Math.cos(a) * r, y + 60 + Math.sin(a) * r - 50 * u, 8, LOST, on * (1 - seg(u, 0.4, 0.8)) * 0.8); }
  return 9;
}
/** The host before her: a rank on the hill, and the near ones large, their backs to us. `gone` how far the cry has thrown them; `out0` how far the torches are out. */
function host(t, cam, y, gone, dark, quail) {
  for (let i = 0; i < 6; i++) { const x = 520 + i * 46 + 6 * rnd(i) + 260 * gone * (0.5 + rnd(i + 4)), s = 0.19 + 0.03 * rnd(i + 3), k = ['orc', 'bone', 'orc'][i % 3], lift = -150 * Math.sin(PI * sat(gone * 1.1)) * (0.4 + rnd(i)); foe(k, x, y(x) + 8 + lift, s, true, -0.12 * quail + 1.5 * gone * (0.6 + rnd(i + 6))); if (i % 2) torch(cam, x - 34, y(x) - 118 * s / 0.2, 26, t, i, (1 - dark) * (1 - gone)); }
  // (their torches' haze on the ground between, which the near ones stand black against; and as the cry goes over it, pale)
  glow.save(); glow.beginPath(); glow.moveTo(-60, 2000); for (let x = -60; x <= 800; x += 20) glow.lineTo(x, y(x) + 6); glow.lineTo(800, 2000); glow.clip(); light(glow, 330, 1150, 250, HEARTH, 0.34 * (1 - dark), 1.9); light(glow, 360, 1150, 260, LOST, 0.24 * dark * (1 - 0.7 * gone), 2); glow.restore();
  for (const [x, yy, i] of [[232, 940, 7], [452, 975, 8]]) { mid.fillStyle = '#000'; mid.save(); mid.translate(x + (x < 360 ? -420 : 420) * gone, yy + 120 * gone); mid.rotate((x < 360 ? -1 : 1) * 1.4 * gone); mid.fillRect(-5, 0, 10, 460); mid.restore(); glow.save(); glow.globalCompositeOperation = 'destination-out'; glow.translate(x + (x < 360 ? -420 : 420) * gone, yy + 120 * gone); glow.rotate((x < 360 ? -1 : 1) * 1.4 * gone); glow.fillRect(-5, 0, 10, 460); glow.restore(); if (dark < 1) { const p = toScreen(cam, [x, yy + 6]); fire(glow, p[0], p[1], 84 * cam[2] * (1 - dark), t, i); light(glow, x, yy - 30, 90, HEARTH, 0.4 * (1 - dark)); } }
  [['chief', 640, 1470, 0.86, 0], ['orc', 92, 1450, 0.92, 1], ['bone', 772, 1560, 0.86, 2], ['orc', -62, 1530, 0.98, 3]].forEach(([k, x, foot, s, i]) => { const d = x < 360 ? -1 : 1, g = gone * (0.8 + 0.4 * rnd(i)); foe(k, x - d * 90 * sat(gone * 20) + d * 400 * g * g, foot - 420 * Math.sin(PI * 0.62 * sat(g)) + 60 * g * g, s * (1 + 0.25 * g), true, d * (0.05 * quail + 1.3 * g) + 0.012 * Math.sin(t * 2 + i), gone > 0); });
}
/** Whole: the great goat against the low sun, everything hung in her horns, and the host with its torches before her. */
export function whole(t, G, A) {
  const q = seg(t, T.whole, T.face), cam = [360, 640, lerp(1, 1.045, q)], L = [420, 610], y = (x) => 990 - 18 * Math.sin((x + 60) * 0.0052) - 5 * Math.sin(x * 0.031);
  heath(G, A, tex, { glass: { uCam: cam, uLight: L, uLightR: 540, uLightI: 1.3 * breath(t), uDisc: [L[0], L[1], 240, 0.42], uDiscCol: [1, 0.6, 0.26] }, air: { uLightS: toScreen(cam, L), uFog: [0.6, 1, 0], uFogCol: [0.2, 0.08, 0.05] } }); camAll(cam);
  hills([[900, 60, 0.004, 2], [950, 40, 0.007, 4.4]]); const S = 0.555 + 0.004 * Math.sin(t * 1.7); stand(346, 985, S, 1, 0.95); hungLights(t, 346, 985, S); ground(y);
  host(t, cam, y, 0, 0, q); heather(mid, -40, 500, y, 11, 30, t, 3, 1, 0.12);
  return 7;
}
/** Her great face, close: the eye, the wool, her breath in the cold. Then nothing moves. */
export function face(t, G, A) {
  const hush = io(seg(t, HUSH - 0.12, HUSH)), z = lerp(1, 1.09, seg(t, T.face, HUSH)), cam = [390, 640, z], ts = Math.min(t, HUSH);
  heath(G, A, tex, { glass: { uCam: [420, 520, 1.9], uLight: [620, 420], uLightR: 420, uLightI: 1.05 * (1 - 0.6 * hush), uAmb: 0.1 * (1 - 0.5 * hush), uDisc: [650, 470, 300, 0.45 * (1 - 0.6 * hush)], uDiscCol: [1, 0.6, 0.26], uCell: 140 }, air: { uTime: ts, uW: 0.5 * (1 - hush), uShaft: 0.7 * (1 - 0.5 * hush), uLightS: [620, 420] } }); camAll(cam);
  lit(img.face, img.faceL, (c, im) => { c.translate(-705, 60); c.scale(1.68, 1.68); c.drawImage(im, 0, 0); }, 0.85 * (1 - 0.4 * hush));
  glow.save(); glow.globalCompositeOperation = 'lighter'; glow.translate(-705, 60); glow.scale(1.68, 1.68); glow.beginPath(); glow.ellipse(533, 286, 31, 19, 0.06, 0, 7); glow.clip(); glow.globalAlpha = 0.8; glow.drawImage(img.eyeL, 0, 0); glow.restore(); light(glow, 207, 544, 70, [1, 0.6, 0.16], 0.12 + 0.08 * hush);
  if (t < HUSH) { const p = toScreen(cam, [617, 760]); mist(glow, p[0], p[1], 1.9, t - T.face + 0.35, 1.1, 1, [0.6, 0.62, 0.7]); }
  // (one of the lost lights hangs from the horn above her brow)
  light(glow, 120, 250, 20, LOST, 0.7 * (1 - 0.4 * hush));
  return 8;
}
/** The cry going out along the ground: a low wall of dust, and the heather it tears up. `half`: the far side of it (-1), drawn before her, or the near (1). */
function dust(u, t, half) {
  const q = seg(u, 0.02, 0.85); if (q <= 0 || q >= 1) return; const R = 70 + 820 * out(q), fade = 1 - seg(q, 0.55, 1), tall = lerp(60, 170, Math.sqrt(q));
  for (let i = 0; i < 46; i++) { const a = PI * (i + 0.5) / 46 + 0.05 * rnd(i), rr = R * (0.9 + 0.16 * rnd(i + 3)), x = 450 + Math.cos(a) * rr, y = 990 + half * Math.sin(a) * rr * 0.27; if (x < -160 || x > 880) continue;
    for (let j = 0; j < 4; j++) { const up = tall * j * 0.27 * (0.6 + 0.7 * rnd(i * 3 + j)), roll = 16 * Math.sin(t * 9 + i * 1.7 + j); light(glow, x - Math.cos(a) * j * 26 + roll, y - up, (58 + 46 * rnd(i + j * 5)) * (0.7 + 0.6 * q), [0.5 - j * 0.05, 0.36 - j * 0.03, 0.27], 0.075 * fade * (0.18 + 0.82 * sat(q * 1.6)) * (1 - j * 0.17), 1.25); }
    const k = i * 2.3 + half, fx = x + 40 * rnd(i + 9), fy = y - tall * (0.2 + 0.9 * rnd(i + 11)) * Math.sin(PI * sat(q * 1.1)), s = 16 + 26 * rnd(i + 6); mid.save(); mid.translate(fx, fy); mid.rotate(k + u * (6 + 5 * rnd(i))); mid.fillStyle = '#000'; const [ex, ey] = limb(mid, 0, 0, 0, s * 1.6, 4, 1, 0.9); for (let n = 0; n < 3; n++) { mid.beginPath(); mid.ellipse(ex * (0.4 + n * 0.25), ey * (0.4 + n * 0.25) + (n % 2 ? 4 : -4), 6, 3, 1, 0, 7); mid.fill(); } mid.restore(); if (i % 4 === 0) light(glow, fx, fy, 9, HEATHER, 0.7 * fade); }
}
/** The bleat: the light runs out through the glass and along the ground; the torches are out, the heather is flat, the men are thrown. */
export function cry(t, G, A) {
  const u = t - T.cry, go = out(seg(u, 0, 0.75)), dark = seg(u, 0.05, 0.2), cam = [360, 640, lerp(1.08, 1, out(seg(u, 0, 0.6)))], L = [420, 610], y = (x) => 990 - 18 * Math.sin((x + 60) * 0.0052) - 5 * Math.sin(x * 0.031), flat = -2.2 * out(seg(u, 0.02, 0.2));
  heath(G, A, tex, { glass: { uCam: cam, uLight: L, uLightR: 540, uLightI: 1.05, uDisc: [L[0], L[1], 240, 0.42], uDiscCol: [1, 0.6, 0.26], uRipple: [450, 430, 1700 * seg(u, 0, 0.75), 1.1 * (1 - seg(u, 0.5, 0.9))] }, air: { uLightS: toScreen(cam, L), uWind: [5 * (1 - go) + 1, -0.2], uFog: [0.45, 1, 0], uFogCol: [0.16, 0.08, 0.07] } }); camAll(cam);
  hills([[900, 60, 0.004, 2], [950, 40, 0.007, 4.4]]); const S = 0.565, k = 1 + 0.03 * hump(u, -0.05, 0.6); dust(u, t, -1); stand(346, 990, S, k, 0.95); hungLights(t, 346, 990, S, 1, hump(u, -0.05, 0.9)); ground(y); heather(mid, -40, 760, y, 11, 38, t, 3, 1 + flat, 0);
  host(t, cam, y, 0.5 * out(seg(u, 0.05, 1.2)) + 0.5 * seg(u, 0.05, 1.0), dark, 1);
  dust(u, t, 1);
  for (let i = 0; i < 60; i++) { const a = rnd(i) * 6.28, r = 90 + 900 * go * (0.5 + 0.6 * rnd(i + 5)), s = 5 + 9 * rnd(i + 2); mid.save(); mid.translate(420 + Math.cos(a) * r, 960 + Math.sin(a) * r * 0.34 - 150 * go * rnd(i + 8)); mid.rotate(a + u * 6); mid.fillStyle = '#000'; mid.beginPath(); mid.ellipse(0, 0, s, s * 0.4, 0, 0, 7); mid.fill(); mid.restore(); }
  return 7;
}
/** She runs, and we run beside her. */
export function run(t, G, A) {
  const u = t - T.run, way = 1500 * u - 140 * (1 - Math.exp(-u / 0.2)), hop = Math.abs(Math.sin(u * 12.6)), L = [430, 800];
  heath(G, A, tex, { glass: { uCam: [360, 640, 1.04], uLight: L, uLightR: 540, uLightI: 1.2 * breath(t), uDisc: [L[0], L[1] - 20, 230, 0.5], uDiscCol: [1, 0.6, 0.26] }, air: { uLightS: L, uW: 0.7, uWind: [-5, -0.2], uFog: [0.55, 1, 0], uFogCol: [0.24, 0.1, 0.05] } }); camAll([360, 640, 1]);
  const g = (x) => 1150 - 14 * Math.sin((x + way) * 0.006) - 5 * Math.sin((x + way) * 0.027), K = lerp(1.08, 1.24, seg(u, 0, 0.7)), x = lerp(190, 300, io(seg(u, 0, 0.7))), y = 1162 - 26 * hop, f = Math.floor(u * 24 + 1) % 12, front = x + 262 * K; hills([[1030, 54, 0.005, way * 0.0017]]); ground(g);
  light(glow, 620, g(620) - 110, 320, HEARTH, 0.5, 1.4);
  // (the men before her, few and plain to see: each over her horns, arms and legs, one after another)
  for (let i = 0; i < 6; i++) { const px = 560 + i * 215 - way * 0.95, hit = px < front; let X = px, Y = g(px) + 8, r = 0.08; if (hit) { const d = (front - px) / 1425; X = front - 40 + (i % 2 ? 210 : -330) * d; Y -= 1650 * d - 1500 * d * d; r = -(2.2 + 1.6 * rnd(i)) * d; } if (X < -260 || X > 900) continue; foe(['orc', 'bone', 'orc'][i % 3], X, Y, 0.42, true, r, hit); }
  hideBehindMid(); lit(img.charge, img.chargeL, (c, im) => drawFrame(c, im, 12, f, x, y, K, false, 0.885), 0.95);
  for (let i = 0; i < 40; i++) { const q = ((u * 1.6 + rnd(i)) % 1), px = x + 220 - 620 * q * (0.6 + rnd(i + 4)), py = g(px) - (30 + 260 * rnd(i + 8)) * Math.sin(q * PI) * (0.4 + q), s = 4 + 8 * rnd(i + 1); mid.save(); mid.translate(px, py); mid.rotate(q * 9 + i); mid.fillStyle = '#000'; mid.beginPath(); mid.ellipse(0, 0, s, s * 0.45, 0, 0, 7); mid.fill(); mid.restore(); if (i % 4 === 0) light(glow, px, py, 12, HEATHER, 0.6 * (1 - q)); }
  for (let i = 0; i < 7; i++) streak(x + (-120 + i * 52) * K * 1.1, y - (470 + 30 * Math.sin(i * 1.7) - 26 * Math.abs(i - 2)) * K * 0.98, PI, 300 + 200 * rnd(i), 22 * Math.sin(u * 8 + i), 5);
  heather(mid, -60, 780, g, 15, 44, t, Math.floor(way / 15), -1.6); nearRaw.fillStyle = '#000'; heather(nearRaw, -120 - (way * 1.7 % 44), 860, () => 1300, 44, 190, t, Math.floor(way * 1.7 / 44), -1.4);
  return 9;
}
/** A lost thing's light, drawn out behind it along `a`. */
function streak(x, y, a, len, wv, w) {
  glow.save(); glow.globalCompositeOperation = 'lighter'; glow.translate(x, y); glow.rotate(a); const gr = glow.createLinearGradient(0, 0, len, 0); gr.addColorStop(0, 'rgba(190,255,218,0.5)'); gr.addColorStop(1, 'rgba(150,255,200,0)'); glow.fillStyle = gr;
  glow.beginPath(); glow.moveTo(0, -w); glow.bezierCurveTo(len * 0.35, -w * 1.6 + wv, len * 0.7, wv * 0.4, len, wv); glow.bezierCurveTo(len * 0.7, w * 1.6 + wv * 0.4, len * 0.35, w * 1.4 + wv, 0, w); glow.fill(); glow.restore(); light(glow, x, y, w * 4, LOST, 0.7);
}
/** And straight at us, her head down, the horns from one side of the picture to the other. */
export function front(t, G, A) {
  const u = t - T.front, q = seg(t, T.front, T.full), K = lerp(0.34, 2.3, Math.pow(q, 2.3)), beat = u * 11, hop = Math.abs(Math.sin(beat)), x = 360 + 16 * Math.sin(beat) * K, foot = lerp(1125, 1800, Math.pow(q, 2.1)) - 46 * hop * K, L = [360, 780];
  heath(G, A, tex, { glass: { uCam: [360, 640, lerp(1, 1.3, q)], uLight: L, uLightR: 560, uLightI: 1.25 + 0.6 * q, uDisc: [360, 770, lerp(250, 380, q), 0.55], uDiscCol: [1, 0.6, 0.26] }, air: { uLightS: L, uW: 0.7, uWind: [0, 2], uFog: [0.6, 1, 0], uFogCol: [0.26, 0.11, 0.05] } }); camAll([360, 640, 1]);
  hills([[1060, 40, 0.006, 1.2]]); const g = (a) => 1125 + 10 * Math.sin(a * 0.013); ground(g); light(glow, 360, 1100, 360, HEARTH, 0.5 + 0.3 * q, 1.7);
  // (behind her, the light and the turf she throws up)
  for (let i = 0; i < 44; i++) { const p = (u * 1.7 + rnd(i)) % 1, d = i % 2 ? 1 : -1, px = x + d * (60 + 420 * p * (0.4 + rnd(i + 3))) * K, py = foot - (40 + 520 * rnd(i + 8)) * Math.sin(p * PI) * K * 0.7, s = (6 + 12 * rnd(i + 1)) * K; mid.save(); mid.translate(px, py); mid.rotate(p * 9 + i); mid.fillStyle = '#000'; mid.beginPath(); mid.ellipse(0, 0, s, s * 0.45, 0, 0, 7); mid.fill(); mid.restore(); }
  hideBehindMid(); beast(x, foot, K, beat, u);
  // (the last of the host, out of her way to either side, near and large)
  [['orc', -1, 0.1, 0.5], ['bone', 1, 0.2, 0.52], ['orc', 1, 0.42, 0.66], ['chief', -1, 0.5, 0.66]].forEach(([k, d, t0, s], i) => { const h = seg(u, t0, t0 + 0.62), X = 360 + d * lerp(260, 700, inn(h) * 0.5 + 0.5 * h), Y = 1250 + i * 30 - 420 * Math.sin(h * PI * 0.9) + 330 * h; if (h < 1) foe(k, X, Y, s * (1 + 0.8 * h), d < 0, d * 2.2 * h, h > 0); });
  heather(mid, -60, 200, g, 15, 50, t, 5, -1.2); heather(mid, 540, 800, g, 15, 50, t, 50, 1.2); nearRaw.fillStyle = '#000'; heather(nearRaw, -120, 860, () => 1300, 40, 190, t, 40, 0.3 * Math.sin(t * 9));
  return 9;
}
const bobOf = (beat) => 26 * Math.sin(beat * 2);
/** Her from before, running: the turned drawing's coat and legs, its face carried low, and her own painted horn on either side of it with what hangs there. */
function beast(x, foot, K, beat, t) {
  const n = 3, fw = 1152, F = (c, im, dx, dy, poly) => { c.save(); c.translate(dx, dy); c.beginPath(); poly.forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); c.clip(); c.drawImage(im, 2 * fw, 0, fw, 1536, -585, -1412, fw, 1536); c.restore(); };
  const at = (dx, dy, r = 0, s = 1) => (put) => (c, im) => { c.translate(x, foot); c.scale(K, K); c.translate(dx, dy); c.rotate(r); c.scale(s, s); put(c, im); }, bob = bobOf(beat), sway = 0.05 * Math.sin(beat);
  // (the coat: long wool, hanging, parted down the middle of her and blown out to either side)
  const wool = (n, at0, len, w, spread, seed) => { mid.save(); mid.translate(x, foot); mid.scale(K, K); mid.fillStyle = '#000'; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n * 2 - 1, [wx, wy] = at0(q); limb(mid, wx, wy, PI / 2 - q * spread + 0.1 * Math.sin(t * 13 + i * 1.7 + seed), len * (0.7 + 0.5 * rnd(i + seed)), w, 2, 0.35 * -q + 0.12 * Math.sin(t * 10 + i)); } mid.restore(); };
  mid.save(); mid.translate(x, foot); mid.scale(K, K); mid.fillStyle = '#000'; mid.beginPath(); mid.ellipse(0, -470, 196, 250, 0, 0, 7); mid.fill(); mid.restore();
  wool(26, (q) => [q * 190, -560 + 150 * q * q], 330, 62, 0.62, 3);
  for (const d of [-1, 1]) { const up = 110 * Math.max(0, d * Math.sin(beat)); lit(img.front, img.frontL, at(0, -up, d * 0.05, 1.25)((c, im) => F(c, im, 0, 0, d < 0 ? [[-300, -300], [0, -300], [0, 30], [-300, 30]] : [[0, -300], [300, -300], [300, 30], [0, 30]])), 0.8); }
  lit(img.front, img.frontL, at(0, -60, 0, 1.3)((c, im) => F(c, im, 0, 0, [[-330, -700], [330, -700], [330, -170], [0, -140], [-330, -170]])), 0.9);
  wool(15, (q) => [q * 170, -420 + 60 * q * q], 250, 40, 0.5, 40);
  // (her own painted locks over it, the great figure's breast, once each way from the middle)
  for (const d of [-1, 1]) { glow.save(); glow.globalCompositeOperation = 'lighter'; glow.translate(x, foot); glow.scale(K * d, K); glow.beginPath(); glow.ellipse(0, -430, 215, 300, 0, 0, 7); glow.clip(); glow.rotate(-0.1 + 0.03 * Math.sin(beat)); glow.scale(1.12, 1.12); glow.translate(-645, -900); glow.beginPath(); glow.rect(645, 250, 260, 640); glow.clip(); glow.drawImage(img.figL, 0, 0); glow.restore(); }
  // (the horns, one painted limb and the same one turned about, carried up and out; and what hangs there, swung back and lit)
  const top0 = -940 + bob; for (const d of [-1, 1]) lit(img.fig, img.figL, at(0, top0, sway)((c, im) => { c.scale(d, 1); c.rotate(0.3); c.scale(1.25, 1.25); c.translate(-655, -170); c.beginPath(); [[40, 0], [735, 0], [735, 120], [640, 180], [560, 175], [540, 215], [40, 235]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); c.clip(); c.drawImage(im, 0, 0); }), 1);
  for (const [d, hx, hy, i] of [[-1, 250, -70, 1], [-1, 455, -110, 0], [1, 250, -70, 2], [1, 455, -110, 4], [1, 610, -120, 3]]) { const sw = d * (0.35 + 0.18 * Math.sin(beat + i)), px = x + d * hx * K, py = foot + (top0 + hy) * K, len = 150 * K, ex = px + Math.sin(sw) * len, ey = py + Math.cos(sw) * len; mid.save(); mid.strokeStyle = '#000'; mid.lineWidth = 6 * K; mid.beginPath(); mid.moveTo(px, py - 30 * K); mid.lineTo(ex, ey); mid.stroke(); mid.restore();
    streak(ex, ey, d > 0 ? -0.55 : PI + 0.55, (240 + 120 * rnd(i)) * (0.4 + K * 0.6), 34 * Math.sin(t * 9 + i), 4 + 3 * K); thing(i, ex, ey + 46 * K, 0.42 * K, -sw, 1); }
  // (the face, long and narrow, and the beard)
  const head = (put) => at(0, -640 + bob, sway)((c, im) => { c.scale(1.22, 1.75); put(c, im); }); mid.save(); mid.translate(x, foot + (-640 + bob) * K); mid.rotate(sway); mid.scale(K, K); mid.fillStyle = '#000'; for (let i = 0; i < 9; i++) { const q = i / 4 - 1; limb(mid, q * 34, -30, PI / 2 - q * 0.16 + 0.16 * Math.sin(t * 11 + i), 210 - 80 * Math.abs(q), 26, 2, 0.25 * Math.sin(t * 8 + i)); } mid.restore();
  lit(img.front, img.frontL, head((c, im) => F(c, im, 0, 690, [[-300, -905], [-170, -1000], [-100, -1010], [100, -1010], [170, -1000], [300, -905], [300, -790], [130, -770], [84, -660], [0, -620], [-84, -660], [-130, -770], [-300, -790]])), 1);
  // (the beard, from her great face, hanging; and her eyes)
  for (const k of [1, 0.8]) lit(img.face, img.faceL, at(0, -640 + bob, sway + 0.12 * Math.sin(t * 11))((c, im) => { c.translate(4, -52); c.scale(1.25, 1.35); c.beginPath(); [[-52, 0], [46, 0], [58, 60], [40, 190], [10, 215], [-40, 180], [-58, 70]].forEach(([a, b], i) => c[i ? 'lineTo' : 'moveTo'](a, b)); c.closePath(); c.clip(); c.drawImage(im, -712, -508); }), k);
  for (const d of [-1, 1]) light(glow, x + (d * 80 + 250 * sway) * K, foot + (-640 + bob - 250) * K, 15 * K, [1, 0.6, 0.12], 0.9);
}
export function before(t, P) {
  const pace = t > T.front ? 11 : 12.6, beat = t > T.run ? 9 * Math.pow(Math.abs(Math.sin((t - (t > T.front ? T.front : T.run)) * pace)), 6) : 0, k = beat + jolt(t, T.cry, 16, 4) + jolt(t, T.fill, 18, 5); P.uKick = [0.5 * k * Math.sin(t * 71), k * Math.cos(t * 59)]; P.uFade = 1 - out(seg(t, 0, 0.3));
  hearth(t, inn(seg(t, T.fill, T.full)) * 0.35 + 0.65 * seg(t, T.fill, T.full), t - T.fill);
}
/** The whole call, in order. */
export const SCENES = [[0, T.rise, open], [T.rise, T.keep, rise], [T.keep, T.whole, keep], [T.whole, T.face, whole], [T.face, T.cry, face], [T.cry, T.run, cry], [T.run, T.front, run], [T.front, 99, front]];
