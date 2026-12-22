// WILDWOOD-WARLORD: the figures, the glass and the scenes; `film.js` plays them, and the army's fall (`films/wildwood-fall`) borrows them.

import { light, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, img, tex, camAll, toScreen, poly, ember, limb, branch, tree, lock, ground, groundY, drawPuppet, drawFrame, at } from '/kit/engine.js';


export const SAP = [1, 0.72, 0.2], MOSS = [0.55, 1, 0.3];
export const RIGS = {
  lord: { foot: [470, 1515], patch: 'M 230 420 L 640 420 L 660 900 L 600 1000 L 300 1000 L 215 800 Z', parts: {
    spear: { poly: [[820, 0], [960, 0], [930, 300], [900, 400], [905, 560], [850, 800], [790, 1200], [760, 1536], [690, 1536], [715, 1100], [750, 760], [660, 650], [640, 540], [660, 440], [720, 470], [790, 440], [790, 200]], pivot: [680, 560], r: 44 },
    head: { poly: [[240, 0], [690, 0], [690, 200], [600, 280], [560, 300], [430, 290], [330, 200], [240, 180]], pivot: [495, 275], r: 78 },
    armL: { poly: [[170, 400], [320, 400], [330, 560], [310, 720], [345, 850], [215, 850], [180, 640]], pivot: [265, 440], r: 62 },
    cloak: { poly: [[50, 640], [190, 560], [210, 800], [270, 1000], [430, 1300], [420, 1400], [50, 1400]], pivot: [210, 640], r: 0, keep: true, wave: { amp: 14, len: 480, speed: 1.6, axis: 'y', step: 6, lap: 9 } },
  } },
};
export function wood(t, G, A, cam, L, o = {}) {
  Object.assign(G, { uTexA: tex.forest, uTexB: tex.swamp, uMix: 0.4, uCam: cam, uPat: 0, uCell: 74, uK: [1.25, 0.7], uWarp: 70, uLead: 2.4, uSat: 1.35, uTint: [0.86, 1.05, 0.6], uPal0: [0.24, 0.5, 0.12], uPal1: [0.75, 0.72, 0.16], uPal2: [0.42, 0.78, 0.26], uPal3: [0.8, 0.45, 0.1], uPalMix: 0.5, uLight: L, uLightR: 330, uLightI: 1.05 * breath(t), uLightCol: [0.95, 0.95, 0.5], uAmb: 0.17 }, o);
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.7, uShaft: 0.95, uWK: 6, uW: 0.6, uWCol: [0.75, 0.95, 0.3], uWind: [0.3, -0.25], uFarTint: [0.055, 0.11, 0.035] }); camAll(cam);
}
/** A root that grows (`g` 0 to 1), leaning towards `aim` as it listens. */
export function root(c, x, y, a, len, w, seed, t, g, aim, depth = 0) {
  if (g <= 0.02) return; const lean = aim * (depth ? 0.28 : 0.14), wig = 0.05 * Math.sin(t * 1.7 + seed * 2.3 + depth); const [ex, ey, ea] = limb(c, x, y, a + wig + lean, len * sat(g * 1.6), w * (0.4 + 0.6 * g), w * 0.5 * g, (rnd(seed) - 0.5) * 1.3 + lean); if (depth > 3) return;
  const n = depth < 2 ? 3 : 2; for (let i = 0; i < n; i++) root(c, ex, ey, ea + (i - (n - 1) / 2) * 0.62 + (rnd(seed + i * 7 + 1) - 0.5) * 0.5, len * (0.62 + 0.2 * rnd(seed + i + 2)), w * 0.56, seed + i * 3.7 + 11, t, sat((g - 0.28) * 1.5), aim, depth + 1);
}
export const STEPS = [0.5, 1.2, 1.9, 2.6, 3.3], WX = (t) => lerp(60, 392, seg(t, 0, 3.3)), SURF = 420;
/** Under the ground; then the turning over. */
export function under(t, G, A) {
  const roll = io(seg(t, 4.95, 6.15)), x = WX(t), near1 = STEPS.reduce((a, b) => (t >= b ? b : a), -9), age = t - near1; const taken = inn(seg(t, 4.3, 4.75)), zoom = 1 + 0.05 * seg(t, 0, 4) + 0.3 * hump(t, 4.95, 6.15); const cam = [lerp(330, 360, seg(t, 0, 3)), 640, zoom]; const L = [lerp(x + 20, 360, roll), lerp(SURF - 90, 470, roll)];
  wood(t, G, A, cam, L, { uRipple: age < 1.1 ? [WX(near1), SURF, 40 + 700 * age, 1.1 * Math.exp(-2.4 * age)] : [0, 0, 0, 0], uLightI: 1.15 * lerp(1, 0.55, taken) * lerp(1, 1.5, roll) }); A.uW = 0.35 + 0.4 * roll;
  mid.save(); mid.translate(360, 640); mid.rotate(PI * roll); mid.translate(-360, -640); glow.save(); glow.translate(360, 640); glow.rotate(PI * roll); glow.translate(-360, -640);
  // (the crust: a skin of earth with grass on it, thickening as it all goes over)
  const thick = lerp(34, 60, roll); mid.beginPath(); mid.moveTo(-700, SURF); for (let i = -700; i <= 1500; i += 12) mid.lineTo(i, groundY(i, SURF, 12, 2)); for (let i = 1500; i >= -700; i -= 12) mid.lineTo(i, groundY(i, SURF + thick, 22, 5)); mid.fill(); if (roll > 0) mid.fillRect(-700, SURF - 1100, 2200, 1100 - 1100 * (1 - sat(roll * 2)));
  for (let i = 0; i < 90; i++) { const gx = -200 + i * 13; lock(mid, gx, groundY(gx, SURF, 12, 2) + 6, -PI / 2 + 0.3 * (rnd(i) - 0.5), 18 + 26 * rnd(i + 3), 6, 0.4, t, i, 1); }
  // (the roots: they grow while he walks, lean where he is, and at last come up for him)
  const listen = (rx) => sat(seg(t, 0.6, 3.6)) * (x > rx ? -1 : 1) * 0.55 * (1 + 0.9 * Math.exp(-3 * age)); const g = lerp(0.35, 1, io(seg(t, 0, 3.6))); for (const [rx, a, l, w, s] of [[70, 1.75, 150, 40, 1], [250, 1.45, 190, 56, 5], [470, 1.65, 190, 60, 9], [650, 1.4, 150, 42, 14]]) root(mid, rx, SURF + 18, a, l, w, s, t, g, listen(rx));
  // (the ranger with a lantern: walks, stops, looks down; is taken)
  const stop = seg(t, 3.3, 3.45), look = io(seg(t, 3.5, 3.8)); if (taken < 1) { const fy = groundY(x, SURF, 12, 2) + 8 + 190 * taken; mid.save(); mid.beginPath(); mid.rect(-700, -900, 2200, 900 + SURF + 14); mid.clip(); mid.save(); mid.translate(x, fy); mid.rotate(0.14 * look + 0.5 * taken); drawFrame(mid, img.ranger, 5, stop ? 0 : t * 7, 0, 0, 0.62, false, 0.97); mid.restore(); mid.restore();
    const lx = x + 58 + 8 * Math.sin(t * 4) * (1 - stop), ly = fy - 78 + 34 * look; light(glow, lx, ly, 34 * (1 - taken), SAP, 1, 1.2); light(glow, lx, ly, 100 * (1 - taken), SAP, 0.35, 1); mid.fillRect(lx - 1.5, ly - 26, 3, 20); poly(mid, [[lx - 34, ly - 24], [lx + 4, ly - 30], [lx + 4, ly - 25], [lx - 32, ly - 18]]); mid.fill(); }
  const grab = back(seg(t, 4.15, 4.4)) * (1 - 0.8 * seg(t, 4.5, 5)); if (grab > 0) for (let i = 0; i < 7; i++) { const s = i % 2 ? 1 : -1, bx = 392 + s * (50 + 17 * i); limb(mid, bx, SURF + 20, -PI / 2 + s * 0.12, (150 + 26 * rnd(i)) * grab, 26, 3, -s * (1.5 + rnd(i + 4)) * grab); }
  mid.restore(); glow.restore();
  // (after the turn: under the crown of roots there is a brow)
  nearRaw.fillStyle = '#000'; for (let i = 0; i < 6; i++) lock(nearRaw, (i % 2 ? -60 : 780), 200 + i * 190, i % 2 ? 0.2 : PI - 0.2, 210 + 60 * rnd(i), 26, 0.7, t, i, 1); return 9;
}
export const HEADP = [495, 210];
/** The lord: his crown fills the picture; we draw back, and he is in the wood. He strikes the ground, and the ground answers. */
export function lord(t, G, A) {
  const z = io(seg(t, 6.1, 8.3)), s = Math.exp(lerp(Math.log(2.5), Math.log(0.56), z)), lift = io(seg(t, 10.1, 10.6)), strike = inn(seg(t, 10.72, 10.95)), hit = t - 10.95, sh = jolt(t, 10.95, 1, 3.2); const L = [330, 440], cam = [360, 640, 1 + 0.06 * io(seg(t, 11.8, 15))]; wood(t, G, A, cam, L, { uLightI: 1.25 * breath(t) * (1 + 0.5 * sh), uRipple: hit > 0 ? [436, 1070, 900 * hit, 1.3 * Math.exp(-1.8 * hit)] : [0, 0, 0, 0], uGrow: [360, 1250, 720 * io(seg(t, 11, 14.5)), 0.5], uGrowKind: 1, uGrowCol: [0.16, 0.3, 0.07] }); A.uW = 0.8;
  const G2 = (x) => groundY(x, 1078, 14, 4);
  // (the wood comes closer: its trees step up behind him, one after another)
  for (let i = 0; i < 7; i++) { const k = out(seg(t, 7.0 + 0.35 * i, 7.9 + 0.35 * i)), sd = i % 2 ? 1 : -1, tx = 360 + sd * lerp(560, 210 + 64 * (i >> 1), k); far.fillStyle = '#000'; tree(far, tx, 1020 + 6 * i, 1160 + 120 * rnd(i), 40 + 14 * rnd(i + 2), i * 3 + 2, t, 0.3 * seg(t, 11, 14), -sd); } far.fillStyle = '#000'; ground(far, 1012, 18, 7);
  // (satyrs piping between the trunks)
  for (let i = 0; i < 4; i++) { const sx = 40 + i * 215 + 30 * Math.sin(t * 0.8 + i), hop = Math.abs(Math.sin(t * 5.2 + i * 1.3)); if (t > 7.6) drawFrame(far, img[i % 2 ? 'satyr1' : 'satyr2'], 8, t * 9 + i * 3, sx, 1010 - 22 * hop, 0.5, i > 1, 0.97); }
  const fx = lerp(330, 238, io(seg(t, 8.2, 9.2))), fy = 1090, hx = lerp(360, fx + (HEADP[0] - 470) * 0.56, z), hy = lerp(860, fy + (HEADP[1] - 1515) * 0.56, z) + 300 * (1 - out(seg(t, 6.0, 6.75))); const x0 = hx - (HEADP[0] - 470) * s, y0 = hy - (HEADP[1] - 1515) * s;
  const m = drawPuppet(mid, RIGS.lord, { x: x0, y: y0 + 10 * strike, scale: s, rot: -0.03 * lift + 0.07 * strike * (1 - 0.5 * seg(t, 11.4, 12.2)), parts: { head: { rot: 0.05 * Math.sin(t * 1.1) + 0.16 * (1 - seg(t, 6.6, 7.3)) - 0.08 * lift + 0.16 * strike * (1 - seg(t, 11.6, 12.4)) }, spear: { rot: 0.03 * Math.sin(t * 1.6) - 0.1 * lift, dy: -130 * lift * (1 - strike) + 30 * sh, dx: 26 * lift }, armL: { rot: 0.12 * Math.sin(t * 1.4) + 0.75 * lift * (1 - strike) + 0.25 * seg(t, 12.4, 13.2) }, cloak: { wave: 1.2 + 2 * sh } } }, t);
  const eye = back(seg(t, 6.75, 7.0)), e1 = at(m.head, [521, 178]); ember(glow, e1[0], e1[1], (6 + 9 * s) * eye * (1 + sh), SAP, 1, 1.5); const gem = at(m.spear, [872, 245]); ember(glow, gem[0], gem[1], 26 * s * (1.3 + 1.6 * lift + 2 * sh), SAP, 0.95 * seg(t, 7, 7.8), 1); ember(glow, gem[0], gem[1], 130 * s * (0.8 + lift + sh), SAP, 0.35 * seg(t, 7, 7.8), 1);
  // (leaves of light on the antlers, as they bud)
  for (let i = 0; i < 16; i++) { const k = seg(t, 7.2 + 0.14 * i, 7.9 + 0.14 * i), p = at(m.head, [300 + 26 * (i % 14) + 8 * rnd(i), 50 + 80 * rnd(i + 2)]); ember(glow, p[0], p[1], 9 * s * back(k), MOSS, 0.55 * k * (0.7 + 0.3 * Math.sin(t * 3 + i)), 1.2); }
  // (three of the keep's knights; the ground's answer runs to them)
  const kx = (i) => lerp(860, 520 + i * 64, out(seg(t, 9.0 + 0.1 * i, 10.2))); for (let i = 0; i < 3; i++) { const u = t - 11.35 - 0.09 * i, fly = Math.max(0, u), y = G2(kx(i)) + 8 - 620 * fly + 760 * fly * fly; if (y > 1500 || t < 9) continue; mid.save(); mid.translate(kx(i) + 60 * fly, y); mid.rotate(3.4 * fly * (i % 2 ? 1 : -1)); drawFrame(mid, img.knight, 8, t < 10.2 ? t * 11 + i * 2 : 0, 0, 0, 0.62, true, 0.97); mid.restore(); }
  for (let i = 0; i < 13; i++) { const px = 440 + i * 24, k = back(seg(t, 11.0 + 0.035 * i, 11.2 + 0.035 * i)) * (1 - 0.12 * seg(t, 12, 13)); if (k > 0) limb(mid, px, G2(px) + 26, -PI / 2 + 0.5 * (rnd(i) - 0.3), (70 + 15 * i + 70 * rnd(i + 3)) * k, 30, 2, 0.8 * (rnd(i + 7) - 0.5) + 0.05 * Math.sin(t * 2 + i)); }
  for (let i = 0; i < 24; i++) { const q = hit - 0.02 * i; if (q < 0 || q > 1.2) continue; mid.beginPath(); mid.arc(440 + i * 11 + 60 * (rnd(i) - 0.5) * q, 1075 - 420 * rnd(i + 3) * q + 520 * q * q, 3 + 8 * rnd(i + 5), 0, 7); mid.fill(); }
  mid.fillStyle = '#000'; ground(mid, 1078, 14, 4); for (let i = 0; i < 70; i++) { const gx = -60 + i * 12.5; lock(mid, gx, G2(gx) + 6, -PI / 2 + 0.4 * (rnd(i) - 0.5), 20 + 34 * rnd(i + 3), 7, 0.5, t, i, 1); }
  // (and near us the thicket shuts, with eyes in it)
  const shut = io(seg(t, 11.6, 14)); nearRaw.fillStyle = '#000'; for (let i = 0; i < 6; i++) { const sd = i % 2 ? 1 : -1; branch(nearRaw, 360 + sd * lerp(620, 470, shut), 180 + i * 190, sd > 0 ? PI + 0.35 * (rnd(i) - 0.5) : 0.35 * (rnd(i) - 0.5), 120, 30, i * 5 + 1, t, 0.4 * shut); }
  for (let i = 0; i < 9; i++) { const k = seg(t, 12 + 0.16 * i, 12.2 + 0.16 * i) * (1 - hump(t, 13 + 0.1 * i, 13.2 + 0.1 * i)), sd = i % 2 ? 1 : -1, ex = sd < 0 ? 44 + 80 * rnd(i) : 560 + 74 * rnd(i), ey = sd < 0 ? 150 + 260 * rnd(i + 4) : 470 + 400 * rnd(i + 4); for (const d of [-7, 7]) ember(glow, ex + d, ey, 7 * k, MOSS, 0.9, 1.2); } return 10;
}
export function before(t, P) {
  const st = STEPS.reduce((a, b) => a + jolt(t, b, 2.5, 9), 0), k = st + jolt(t, 4.2, 9, 5) + (t > 4.95 && t < 6.2 ? 4 : 0) + jolt(t, 10.95, 22, 4) + jolt(t, 11.4, 10, 6); P.uKick = [k * Math.sin(t * 71) * 0.7, k * Math.cos(t * 59)];
  P.uGustCol = [0.2, 0.36, 0.08]; P.uGust = t > 5.6 && t < 6.6 ? seg(t, 5.6, 6.6) : 0; P.uFade = 1 - out(seg(t, 0, 0.5));
}
