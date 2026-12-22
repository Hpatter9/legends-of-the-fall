// ORCS-WARLORD: "The Red Tusk Rides". It opens inside the war-drum: its skin fills the picture, and is struck. We fall back from it, and the skin
// is the sun, the warband marching across it. The warlord comes between two fires, roars, and swings his axe at the sun: it booms.

import { play, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, top, topGlow, img, tex, camAll, camSet, toScreen, toScene, poly, ember, fire, banner, lock, shards, ground, groundY, drawPuppet, drawFrame, at, rgb } from '/kit/engine.js';

const SUN = [360, 470, 205], RED = [1, 0.33, 0.08];
/** The drum: when it is struck, all through; how long since the last blow. */
const BEATS = [0.4, 1.2, 2.0, 2.4, 2.8, 3.6, 4.4, 5.2, 6.0, 6.8, 7.4, 8.0, 11.6, 12.4, 13.2, 14.0];
const since = (t) => { let s = 9; for (const b of BEATS) if (t >= b) s = t - b; return s; };
const thump = (t, fall = 5) => Math.exp(-fall * since(t));

const RIGS = {
  warlord: { foot: [470, 1505], patch: 'M 330 425 L 440 345 L 500 500 L 440 640 L 250 640 Z M 690 890 L 800 900 L 800 1060 L 690 1060 Z M 250 560 L 640 640 L 690 860 L 716 960 L 690 1010 L 702 1060 L 660 1110 L 664 1170 L 610 1190 L 590 1260 L 540 1220 L 480 1270 L 440 1190 L 380 1200 L 330 1090 L 260 880 Z', parts: {
    head: { poly: [[285, 0], [660, 0], [660, 215], [600, 300], [430, 300], [385, 215], [285, 215]], pivot: [500, 285], r: 78 },
    cloak: { poly: [[0, 1420], [0, 470], [130, 470], [175, 700], [150, 900], [190, 1100], [130, 1430]], pivot: [150, 480], r: 0, keep: true, wave: { amp: 18, len: 600, speed: 1.9, axis: 'y', step: 6, lap: 9 } },
    hand: { poly: [[745, 470], [850, 420], [850, 330], [1024, 330], [1024, 520], [930, 690], [800, 690], [735, 600]], pivot: [762, 540], r: 62 },
    axe: { poly: [[60, 680], [120, 660], [110, 560], [150, 470], [330, 470], [335, 790], [480, 900], [640, 985], [690, 985], [660, 870], [760, 870], [895, 1040], [880, 1365], [700, 1330], [540, 1290], [440, 1160], [500, 1050], [330, 930], [170, 850], [60, 770]], pivot: [240, 500], r: 92 },
  }, eyes: [[553, 158]] },
};

/** The warlord's head in profile, looking right, its jaw open by `open`: helm and horns, the flat nose, the red tusk. Units of its own, the ear at 0, 0. */
function roar(c, g, x, y, s, open, tilt, t) {
  const b0 = c.getTransform(); c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#000';
  // (the shoulder, spiked; the braids; the neck thrown forward)
  c.beginPath(); c.moveTo(-900, 1500); c.bezierCurveTo(-820, 620, -640, 330, -400, 250); c.bezierCurveTo(-260, 200, -120, 200, 0, 240); c.lineTo(150, 300); c.bezierCurveTo(300, 420, 380, 640, 400, 900); c.lineTo(420, 1500); c.closePath(); c.fill();
  for (const [px, py, a, h] of [[-600, 420, -0.75, 190], [-430, 275, -0.45, 240], [-250, 222, -0.2, 170], [-730, 610, -1.0, 150]]) { poly(c, [[px - 46, py + 34], [px + Math.sin(a) * h, py - Math.cos(a) * h], [px + 52, py - 4], [px + 20, py + 60]]); c.fill(); }
  c.rotate(tilt); c.beginPath(); c.moveTo(-160, 60); c.bezierCurveTo(-200, 200, -240, 300, -260, 420); c.lineTo(210, 460); c.bezierCurveTo(170, 330, 120, 240, 90, 150); c.closePath(); c.fill();
  c.fill(new Path2D('M -170 90 C -215 -60 -150 -215 20 -228 C 120 -230 186 -180 204 -104 L 252 -74 L 214 -48 C 214 -34 220 -26 230 -20 C 262 -8 284 18 280 40 C 276 56 258 58 240 54 L 252 84 L 226 98 L 100 92 L 40 84 L -10 170 L -140 170 Z'));
  for (const d of ['M 40 -214 C -20 -320 60 -440 214 -470 C 140 -400 116 -310 146 -196 Z', 'M -110 -176 C -230 -236 -290 -360 -230 -480 C -216 -376 -150 -290 -30 -224 Z', 'M 120 -190 C 150 -260 230 -300 300 -290 C 250 -250 220 -210 204 -150 Z', 'M -160 -90 C -260 -100 -330 -170 -340 -250 C -290 -200 -220 -170 -130 -160 Z']) c.fill(new Path2D(d));
  // (the upper teeth, then the jaw on its hinge, with the tusk)
  for (let i = 0; i < 5; i++) { const q = 104 + i * 27; poly(c, [[q - 11, 88], [q + 2, 116 + (i % 2 ? 10 : 22)], [q + 13, 90]]); c.fill(); }
  c.save(); c.translate(10, 90); c.rotate(0.62 * open); c.translate(-10, -90); c.fill(new Path2D('M -20 70 L 95 96 L 222 100 C 256 108 262 138 250 170 C 226 216 130 222 56 196 C 4 176 -50 140 -40 84 Z')); for (let i = 0; i < 4; i++) { const q = 96 + i * 26; poly(c, [[q - 10, 104], [q + 2, 76], [q + 12, 104]]); c.fill(); }
  c.fill(new Path2D('M 194 108 C 206 62 244 26 246 -34 C 276 26 268 84 236 112 Z')); for (let i = 0; i < 6; i++) lock(c, 40 + i * 30, 196, 1.5 + 0.06 * i, 110 + 40 * (i % 2), 15, 0.4, t * 1.6, i, 1.4); c.restore();
  for (let i = 0; i < 3; i++) lock(c, -120 - i * 26, 130 + i * 12, 1.9 + 0.14 * i, 330, 24, 0.5, t * 1.3, i * 1.4, 1.6);
  const eye = at(c.getTransform(), [186, -40]), mouth = at(c.getTransform(), [210, 130]); c.restore(); c.setTransform(b0);
  ember(g, eye[0], eye[1], 15 * s * 1.6, [1, 0.62, 0.12], 0.4 + 0.8 * open, 2.0); return mouth;
}

/** The camera's fall back from the skin, on the beat. */
const pull = (t) => io(seg(t, 2.9, 4.6));
function sky(t, G, A, cam, SUN = [360, 470, 205]) {
  const th = thump(t); Object.assign(G, { uTexA: tex.warcamp, uTexB: tex.volcano, uMix: 0.35, uCam: cam, uPat: 5, uPatC: [SUN[0], SUN[1]], uCell: 66, uLead: 2.4, uWarp: 46, uSat: 1.1, uTint: [1.25, 0.46, 0.26], uLight: [SUN[0], SUN[1]], uLightR: 330, uLightI: 0.75 + 0.55 * th, uLightCol: [1, 0.42, 0.16], uAmb: 0.2,
    uDisc: [SUN[0], SUN[1], SUN[2], 0.9 + 0.9 * th], uDiscCol: [1.15, 0.5, 0.16], uRipple: [SUN[0], SUN[1], 60 + 900 * since(t), 1.6 * thump(t, 2.4)] });
  Object.assign(A, { uLightS: toScreen(cam, SUN), uHaze: 0.6, uShaft: 0.85, uWK: 3, uW: 0.36, uWCol: [1, 0.4, 0.1], uWind: [1.1, 1], uFarTint: [0.16, 0.035, 0.02] }); camAll(cam);
}
/** Inside the drum, then the warband across the sun. */
function march(t, G, A) {
  const k = pull(t), z = Math.exp(lerp(Math.log(3.25), 0, k)); const cam = [360, lerp(SUN[1], 640, k), z]; sky(t, G, A, cam); if (t < 0.4) G.uDisc[3] = 0.1 + 0.2 * t; G.uDisc[3] *= lerp(0.75, 1, k);
  // (the drum's hoop and its lacing, left behind as we fall back)
  const hoop = 1 - seg(t, 3.3, 4.2); if (hoop > 0) { mid.save(); mid.lineWidth = 26; mid.beginPath(); mid.arc(SUN[0], SUN[1], SUN[2] + 9 + 46 * (1 - hoop), 0, 7); mid.stroke(); for (let i = 0; i < 22; i++) { const a = i * PI / 11; mid.save(); mid.translate(SUN[0], SUN[1]); mid.rotate(a); poly(mid, [[SUN[2] - 3, -5], [SUN[2] + 70, -13], [SUN[2] + 70, 13], [SUN[2] - 3, 5]]); mid.fill(); mid.restore(); } mid.restore(); }
  if (t > 3.0) {
    far.fillStyle = '#000'; ground(far, 860, 60, 4.1); ground(mid, 1040, 14, 2.2); const m = t - 3.0;
    // (smoke on the horizon: fires, and the tents of nine camps)
    for (let i = 0; i < 5; i++) { const x = 60 + i * 150, y = groundY(x, 860, 60, 4.1), [sx, sy] = toScreen(cam, [x, y]); fire(glow, sx, sy, 34 * cam[2] ** 0.2, t, i, RED); far.save(); far.filter = 'blur(5px)'; far.globalAlpha = 0.5; far.beginPath(); far.moveTo(x - 7, y - 20); for (let q = 0; q <= 12; q++) far.lineTo(x - 8 - q * 3 - 60 * (q / 12) ** 2 + 12 * Math.sin(q * 0.9 - t * 1.6 + i), y - 20 - q * 36); for (let q = 12; q >= 0; q--) far.lineTo(x + 8 + q * 4 - 60 * (q / 12) ** 2 + 12 * Math.sin(q * 0.9 - t * 1.6 + i + 0.3), y - 20 - q * 36); far.fill(); far.restore(); }
    for (let i = 0; i < 11; i++) { const big = i % 4 === 1, x = -190 + i * 118 + 128 * (m - 3.1), step = Math.abs(Math.sin((t - 3.6) / 0.8 * PI + i * 0.3)); if (x < -200 || x > 920) continue; const y = groundY(x, 1040, 14, 2.2) + 8 - 7 * step; drawFrame(mid, big ? img.brute : img.grunt, 5, t * 6.2 + i * 1.7, x, y, big ? 0.86 : 0.74, false, 0.98); if (i % 3 === 0) { mid.fillStyle = '#000'; banner(mid, x - 22, y - 30, 250 + 40 * (i % 2), 92, 116, t, i, 2, 9); } }
    const b = 1160 - 14 * thump(t); for (let i = 0; i < 6; i++) { const x = ((i * 190 + 330 * m) % 1140) - 210; nearRaw.save(); nearRaw.translate(x, b + 150); nearRaw.rotate(0.06 * Math.sin(t * 7 + i)); nearRaw.fillRect(-7, -330, 14, 420); poly(nearRaw, [[-28, -320], [0, -430], [28, -320], [0, -300]]); nearRaw.fill(); nearRaw.restore(); }
  }
  // (the drummer's fists: a bone in each, come down on the beat)
  if (t < 3.6) for (const [i, sd] of [[0, 1], [1, -1]]) { const mine = [[0.4, 2.0, 2.8], [1.2, 2.4, 2.8]][i]; let sw = 0; for (const b of mine) { sw = Math.max(sw, t < b ? io(seg(t, b - 0.55, b - 0.12)) * (1 - inn(seg(t, b - 0.12, b))) : 0); } const hit = mine.reduce((a, b) => Math.max(a, jolt(t, b, 1, 9)), 0); const off = 700 * (1 - out(seg(t, -0.2 + 0.5 * i, 0.3 + 0.5 * i))) + 900 * inn(seg(t, 2.95, 3.5));
    nearRaw.save(); nearRaw.setTransform(1, 0, 0, 1, 0, 0); nearRaw.translate(sd > 0 ? -40 - off : 760 + off, 1240); nearRaw.scale(sd, 1); nearRaw.rotate(-0.62 - 0.62 * sw + 0.05 * hit); nearRaw.fillStyle = '#000'; poly(nearRaw, [[-180, -120], [170, -84], [214, -100], [262, -66], [262, 40], [210, 76], [160, 62], [-180, 170]]); nearRaw.fill(); nearRaw.beginPath(); nearRaw.moveTo(150, -30); nearRaw.lineTo(620, -26); nearRaw.lineTo(620, 26); nearRaw.lineTo(150, 28); nearRaw.fill(); for (const q of [-26, 26]) { nearRaw.beginPath(); nearRaw.arc(640, q, 40, 0, 7); nearRaw.fill(); } nearRaw.restore(); }
  return lerp(5, 9, seg(t, 3, 4));
}
/** He comes between two fires. */
function comes(t, G, A) {
  const cam = [360, lerp(640, 610, io(seg(t, 7.2, 8.9))), 1 + 0.16 * io(seg(t, 7.0, 8.95))]; sky(t, G, A, cam, [352, 420, 236]); far.fillStyle = '#000'; ground(far, 900, 50, 4.1); ground(mid, 1050, 12, 2.2);
  const st = 0.5 * back(seg(t, 6.95, 7.4)) + 0.5 * back(seg(t, 7.55, 8.0)), lift = hump(t, 6.95, 7.4) + hump(t, 7.55, 8.0); const look = io(seg(t, 8.2, 8.7));
  drawPuppet(mid, RIGS.warlord, { x: 352, y: 1066 - 20 * lift + lerp(150, 0, st), scale: lerp(0.36, 0.5, st), rot: 0.05 * lift * (t < 7.5 ? 1 : -1), sy: 1 - 0.03 * jolt(t, 7.4, 1) - 0.03 * jolt(t, 8.0, 1), parts: { head: { rot: 0.1 * Math.sin(t * 2) - 0.12 * look }, hand: { rot: -0.25 * look + 0.05 * Math.sin(t * 3) }, axe: { rot: -0.1 * look + 0.05 * Math.sin(t * 2.4) }, cloak: { wave: 1.6 } } }, t);
  for (const [x, t0] of [[92, 7.4], [628, 8.0]]) { mid.fillStyle = '#000'; poly(mid, [[x - 60, 900], [x + 60, 900], [x + 34, 960], [x + 12, 1080], [x - 12, 1080], [x - 34, 960]]); mid.fill(); const k = back(seg(t, t0, t0 + 0.25)); const [sx, sy] = toScreen(cam, [x, 906]); if (k > 0) fire(glow, sx, sy, (190 + 130 * jolt(t, t0, 1, 4)) * k * cam[2], t, x, RED); banner(mid, x + (x < 360 ? -30 : 30), 1070, 640, 86 * (x < 360 ? 1 : -1), 150, t, x, 2, 9); }
  for (let i = 0; i < 8; i++) { const x = [16, 120, 600, 700, 60, 660, 170, 556][i]; drawFrame(mid, i % 3 ? img.grunt : img.brute, 5, t * 3 + i, x, 1086 + 5 * Math.sin(t * 8 + i), 0.62, x > 360, 0.98); }
  return 8;
}
/** The roar, close. */
function shout(t, G, A) {
  const o = back(seg(t, 9.05, 9.3)) * (1 - 0.75 * io(seg(t, 10.3, 10.6))), cam = [360 - 20 * o, 600, 1.02 + 0.1 * io(seg(t, 8.9, 10.6))]; sky(t, G, A, cam); G.uLight = [470, 470]; G.uDisc = [430, 500, 330, 1.15 + 0.5 * o + 0.12 * Math.sin(t * 40) * o]; G.uRipple = [560, 560, 900 * seg(t, 9.1, 10.0), 1.4 * o]; G.uPatC = [430, 500];
  A.uLightS = toScreen(cam, [430, 500]); A.uWind = [-2.6 * o, 0.7]; A.uW = 0.6; const sh = o * 5; mid.translate(sh * Math.sin(t * 83), sh * Math.cos(t * 71));
  const [mx, my] = roar(mid, glow, lerp(170, 236, o), lerp(566, 560, o), 1.02, o, 0.1 - 0.26 * o, t); for (let i = 0; i < 26; i++) { const q = ((t * 1.7 + rnd(i)) % 1), a = -0.35 + 0.9 * rnd(i + 3); if (o > 0.3) ember(glow, mx + Math.cos(a) * q * 520, my + Math.sin(a) * q * 330, 9 * (1 - q), RED, o * (1 - q)); }
  return 8;
}
/** The blow: the axe drawn back, swung up and round into the sun; the sun rings; he stands before it with his host. */
function blow(t, G, A) {
  const hit = 11.6, SUN = [474, 420, 188], cam = [360, lerp(600, 640, io(seg(t, 11.6, 12.4))), lerp(1.12, 1, io(seg(t, 11.6, 12.6))) + 0.09 * io(seg(t, 12.2, 15.4))]; sky(t, G, A, cam, SUN); const after = Math.max(0, t - hit); if (t >= hit) { G.uDisc[3] += 1.6 * Math.exp(-3 * after); G.uDark = [0, -1, -560 + 20 * after, 0.35 * seg(t, hit, hit + 0.3)]; G.uGrowKind = 2; G.uGrowCol = [1, 0.42, 0.1]; G.uGrow = [SUN[0], SUN[1] + 60, 620 * out(seg(t, hit, hit + 0.8)), 0.55 * Math.exp(-0.5 * after)]; }
  far.fillStyle = '#000'; ground(far, 900, 50, 4.1); ground(mid, 1050, 12, 2.2);
  const wind = io(seg(t, 10.65, 11.2)), sw = inn(seg(t, 11.32, hit)), rest = io(seg(t, 12.3, 13.0)); const arm = lerp(lerp(-3.45 * wind, -1.12, sw) + 0.1 * jolt(t, hit, 1, 6) * Math.sin(after * 30), -2.0, rest) + (0.03 * Math.sin(t * 2.4) + 0.2 * thump(t, 4)) * rest;
  drawPuppet(mid, RIGS.warlord, { x: 236 - 26 * wind + 44 * sw, y: 1070, scale: 0.46, rot: -0.09 * wind * (1 - sw) + 0.05 * sw * (1 - rest), sy: 1 - 0.022 * thump(t, 6) * rest - 0.05 * wind * (1 - sw) + 0.03 * sw * (1 - rest), parts: { head: { rot: 0.16 * wind * (1 - sw) - 0.16 * sw + 0.04 * Math.sin(t * 1.7) }, hand: { rot: 0.35 * wind * (1 - sw) - 0.5 * sw + 0.14 * thump(t) }, axe: { rot: arm }, cloak: { wave: 1.4 + 2 * sw * (1 - rest) } } }, t);
  if (t > 11.3 && t < hit + 0.15) for (let i = 0; i < 9; i++) { const q = inn(seg(t - i * 0.018, 11.32, hit)); const [x, y] = toScreen(cam, [128 + 350 * Math.cos(-2.6 + 2.35 * q), 608 + 350 * Math.sin(-2.6 + 2.35 * q)]); ember(glow, x, y, 22 * (1 - i / 9), RED, 0.55 * (1 - i / 9)); }
  if (t > hit) { const P = Array.from({ length: 34 }, (_, i) => [SUN[0] - 20 + (rnd(i) - 0.5) * 200, SUN[1] + 60 + (rnd(i + 5) - 0.5) * 220, 9 + 16 * rnd(i + 2)]); shards(null, glow, P, after * 0.8, { v: 420, col: [1, 0.5, 0.15], g: 0.7 }); }
  for (const [x, i] of [[612, 1]]) { mid.fillStyle = '#000'; const [sx, sy] = toScreen(cam, [x, 906]); poly(mid, [[x - 60, 900], [x + 60, 900], [x + 34, 960], [x + 12, 1080], [x - 12, 1080], [x - 34, 960]]); mid.fill(); fire(glow, sx, sy, (190 + 150 * thump(t, 3) * (t > hit ? 1 : 0)) * cam[2], t, x, RED); banner(mid, x + (i ? 30 : -30), 1070, 640, i ? -86 : 86, 150, t, x, 2, 9); }
  for (let i = 0; i < 10; i++) { const x = [16, 90, 380, 700, 160, 640, 450, 520, 320, 580][i], up = t > hit ? Math.abs(Math.sin((t - hit) / 0.8 * PI)) : 0; drawFrame(far, i % 3 ? img.grunt : img.brute, 5, t * 5 + i, x, 960 - 26 * up * (0.6 + 0.4 * rnd(i)), 0.56, x > 360, 0.98); far.save(); far.translate(x, 860 - 40 * up); far.rotate(0.1 * Math.sin(t * 6 + i)); far.fillRect(-3, -90, 6, 160); poly(far, [[-12, -86], [0, -130], [12, -86]]); far.fill(); far.restore(); }
  return 8;
}
function before(t, P) {
  // (the foot of the drum's skin in shadow, so the word is read)
  const sh = seg(t, 0.8, 1.3) * (1 - seg(t, 3.0, 3.5)); if (sh > 0) { const g = top.createLinearGradient(0, 960, 0, 1120); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, `rgba(0,0,0,${0.9 * sh})`); top.save(); top.fillStyle = g; top.fillRect(0, 960, W, 320); top.restore(); }
  let k = BEATS.reduce((a, b) => a + jolt(t, b, b < 3.7 ? 13 : b < 7 ? 5 : 9, 9), 0); k += jolt(t, 11.6, 20, 5); if (t > 9.05 && t < 10.5) k += 4; P.uKick = [k * Math.sin(t * 77), k * Math.cos(t * 63)]; P.uFade = 0.9 * (1 - seg(t, 0, 0.4)) * (t < 0.4 ? 1 : 0); P.uGustCol = [0.55, 0.14, 0.05]; P.uGust = seg(t, 6.45, 7.45) * (t < 7.45 ? 1 : 0); if (t > 10.3 && t < 11.0) { P.uFadeCol = [1.9, 0.75, 0.2]; P.uFade = io(seg(t, 10.38, 10.6)) * (1 - out(seg(t, 10.64, 10.95))); }
}
play({ length: 15, rigs: RIGS, before, words: { col: '#ffe3bd' }, captions: [[['Drums.'], 1.2, 2.9, 3.3], [['Smoke on the horizon.'], 3.9, 6.2, 6.7]],
  names: [{ over: 'The Orc Warband', name: 'The Red Tusk Rides', t0: 4.5, t1: 6.3, t2: 6.8, y: 235, px: 50, col: '#ffdca6' }, { name: 'Orc Warlord', under: 'Lord of the Red Tusk', t0: 11.75, t1: 14.6, t2: 15.2, y: 1158, px: 70, col: '#ffc06a' }],
  scenes: [[0, 6.93, march], [6.93, 8.9, comes], [8.9, 10.62, shout], [10.62, 99, blow]] });
