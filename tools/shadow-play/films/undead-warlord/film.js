// UNDEAD-WARLORD: "The Graves Open". A drowned graveyard in the rain. Nothing stirs above the water; in its reflection the dead are already
// standing. Then the graves open to match it. They march; the rain turns to snow and the water to ice, and under the ice, upside down, a crown.
// He breaks through: the Lich King was the reflection all along.

import { lock, play, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, clear, behind, nearRaw, glow, spare, wipe, img, tex, camAll, camSet, toScreen, poly, ember, mist, shards, crystal, groundY, drawPuppet, drawFrame, at } from '/kit/engine.js';

const Y0 = 700, COLD = [0.3, 0.78, 1], GRAVE = [0.45, 1, 0.55];   // (the waterline)
const RIGS = {
  lich: { foot: [560, 1500], patch: 'M 250 530 L 430 530 L 430 800 L 300 830 L 250 760 Z', parts: {
    head: { poly: [[425, 0], [650, 0], [655, 285], [520, 290], [425, 235]], pivot: [545, 275], r: 62 },
    staff: { poly: [[745, 0], [1010, 0], [1010, 420], [905, 440], [905, 900], [860, 1390], [770, 1390], [800, 640], [735, 560], [800, 430], [745, 300]], pivot: [770, 545], r: 48 },
    hand: { poly: [[262, 560], [330, 545], [400, 640], [405, 770], [300, 770], [262, 680]], pivot: [300, 570], r: 0 },
    cloak: { poly: [[0, 1500], [40, 900], [110, 560], [215, 260], [260, 420], [200, 700], [215, 1000], [180, 1250], [200, 1500]], pivot: [210, 300], r: 0, keep: true, wave: { amp: 16, len: 700, speed: 1.2, axis: 'y', step: 6, lap: 9 } },
  }, eyes: [[563, 158], [590, 160]] },
};
const STONES = [[70, 0, 1.0], [176, 1, 1.15], [286, 2, 0.9], [398, 0, 1.2], [506, 1, 0.95], [604, 2, 1.1], [690, 0, 0.9]];
function grave(c, x, y, k, s, lean) {
  c.save(); c.translate(x, y); c.rotate(lean); c.scale(s, s); c.beginPath(); if (k === 0) { c.moveTo(-30, 20); c.lineTo(-30, -66); c.arc(0, -66, 30, PI, 0); c.lineTo(30, 20); } else if (k === 1) { c.rect(-8, -128, 16, 150); c.rect(-34, -96, 68, 15); c.moveTo(24, -88); c.arc(0, -88, 24, 0, 7); c.moveTo(15, -88); c.arc(0, -88, 15, 0, 7, true); } else { c.moveTo(-26, 20); c.lineTo(-20, -86); c.lineTo(0, -112); c.lineTo(20, -86); c.lineTo(26, 20); } c.fill(); c.restore();
}
/** The drowned hill and its stones; `open` breaks them in their turn. */
function yard(c, open, t) {
  c.beginPath(); c.moveTo(-200, Y0 + 2); for (let x = -200; x <= 920; x += 10) c.lineTo(x, Y0 - 20 - 26 * Math.sin(x * 0.0072 + 0.9) - 6 * Math.sin(x * 0.05)); c.lineTo(920, Y0 + 2); c.closePath(); c.fill();
  STONES.forEach(([x, k, s], i) => { const o = back(seg(open, i * 0.09, i * 0.09 + 0.3)); grave(c, x, Y0 - 34 - 24 * Math.sin(x * 0.0072 + 0.9), k, s, (rnd(i) - 0.5) * 0.16 + o * (i % 2 ? 0.55 : -0.5)); });
}
const DEAD = [[36, 0, 0], [128, 1, 0.12], [234, 0, 0.3], [340, 1, 0.05], [452, 0, 0.22], [552, 1, 0.38], [650, 0, 0.16]];
// (where each step's face is, over its foot)
const EYES = [[[-1, 228], [6, 228], [9, 234], [13, 234], [15, 234], [9, 232], [-1, 228]], [[31, 235], [48, 237], [45, 239], [53, 252], [51, 240], [45, 237], [30, 231]]];
/** The dead getting up (their fall, backwards), then on their feet. `k` how far each has risen. */
function dead(c, rise, t, walk = 0, eyes = null) {
  DEAD.forEach(([x0, kind, d], i) => { const k = seg(rise, d, d + 0.55); if (k <= 0) return; const x = x0 + walk, y = Y0 - 4 - 14 * Math.sin(x * 0.0072 + 0.9); if (x < -120 || x > 860) return; const s = kind ? 0.94 : 1.0;
    if (k < 1) drawFrame(c, kind ? img.spearFall : img.swordFall, 4, Math.max(0, Math.min(3, Math.floor((1 - k) * 4))), x, y + 26 * (1 - k), s, false, 0.985); else drawFrame(c, kind ? img.spear : img.sword, 7, walk ? t * 8 + i * 2 : 6, x, y - (walk ? 4 * Math.abs(Math.sin(t * 7 + i)) : 0), s, false, 0.985);
    if (eyes) { const e = EYES[kind][walk ? Math.floor(t * 8 + i * 2) % 7 : 6]; eyes(x + e[0] * s, y - e[1] * s * k - (walk ? 4 * Math.abs(Math.sin(t * 7 + i)) : 0), k); } });
}
/** What stands above the water, drawn again below it upside down, broken by the ripples. */
function mirror(c, draw, amp, t) {
  wipe([spare]); spare.setTransform(c.getTransform()); spare.translate(0, 2 * Y0); spare.scale(1, -1); draw(spare); c.save(); const m = c.getTransform(); c.setTransform(1, 0, 0, 1, 0, 0); const top = Y0 * m.d + m.f; for (let y = Math.max(0, Math.floor(top)); y < H; y += 3) { const q = (y - top) / 500, dx = amp * (0.3 + q) * (5 * Math.sin(y * 0.11 - t * 3.1) + 4 * Math.sin(y * 0.047 + t * 1.9)); c.drawImage(spare.canvas, 0, y, W, 4, dx, y, W, 4); } c.restore();
}
/** The water: darker glass under a bright line, its panes the sky's, upside down. */
function world(t, G, A, cam, ice) {
  const L = [470, 330]; Object.assign(G, { uTexA: tex.graveyard, uTexB: tex.snow, uMix: ice, uCam: cam, uPat: 1, uK: [1, 0.5], uCell: 46, uLead: 1.8, uSat: lerp(1.2, 0.7, ice), uTint: [lerp(0.5, 0.62, ice), lerp(1.12, 0.92, ice), lerp(0.62, 1.25, ice)], uPal0: [0.12, 0.5, 0.36], uPal1: [0.3, 0.72, 0.4], uPal2: [0.7, 0.95, 0.6], uPal3: [0.06, 0.25, 0.3], uPalMix: 0.5 * (1 - ice),
    uLight: L, uLightR: 330, uLightI: 1.05 * breath(t), uLightCol: [lerp(0.7, 0.68, ice), lerp(1, 0.88, ice), lerp(0.6, 1, ice)], uAmb: 0.17, uLight2: [L[0], 2 * Y0 - L[1]], uLight2R: 260, uLight2I: 0.62, uLight2Col: [lerp(0.6, 0.6, ice), lerp(1, 0.85, ice), lerp(0.62, 1, ice)] });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.6, uShaft: 0.8, uWK: ice > 0.5 ? 1 : 2, uW: ice > 0.5 ? 0.75 * seg(ice, 0.5, 0.8) : 0.75 * (1 - seg(ice, 0.2, 0.5)), uWCol: ice > 0.5 ? [0.6, 0.72, 0.9] : [0.4, 0.62, 0.5], uWind: [0.6, 1], uFarTint: [0.012, lerp(0.075, 0.03, ice), lerp(0.055, 0.075, ice)], uClearTint: [lerp(0.2, 0.45, ice), lerp(0.55, 0.75, ice), lerp(0.42, 1, ice)] }); camAll(cam);
  const [, wy] = toScreen(cam, [0, Y0]); glow.save(); glow.setTransform(1, 0, 0, 1, 0, 0); glow.globalCompositeOperation = 'lighter'; glow.fillStyle = `rgba(${ice > 0.5 ? '150,205,255' : '110,220,150'},0.28)`; for (let i = 0; i < 16; i++) { const x = ((rnd(i) * 900 + t * (10 + 20 * rnd(i + 3))) % 900) - 90, w = 40 + 130 * rnd(i + 7); glow.beginPath(); glow.ellipse(x, wy + 3 + 26 * rnd(i + 1) * rnd(i + 4), w, 1.4, 0, 0, 7); glow.fill(); } glow.restore();
  clear.fillStyle = `rgba(0,${Math.round(lerp(46, 120, ice))},0,${lerp(0.34, 0.5, ice)})`; clear.fillRect(-300, Y0, 1400, 1200);
}
/** Rain on the drowned yard; then the graves, to match the water. */
function graves(t, G, A) {
  const cam = [lerp(352, 366, seg(t, 0, 6.4)), lerp(712, 690, io(seg(t, 0, 4))), lerp(1.12, 1.0, io(seg(t, 0, 4.4)))]; world(t, G, A, cam, 0); G.uReveal = [470, 330, 60 + 1500 * out(seg(t, 0.05, 2.2))];
  const below = seg(t, 1.3, 3.9) * 1.0, open = seg(t, 4.15, 5.0), above = seg(t, 4.3, 5.7); const burst = 4.2;
  // (a lightning's flicker, by which we see it)
  const fl = Math.max(jolt(t, 2.55, 1, 9), 0.7 * jolt(t, 2.75, 1, 8), jolt(t, 4.15, 0.8, 7)); G.uFlash = 0.22 * fl; G.uFlashCol = [0.6, 1, 0.75];
  far.fillStyle = '#000'; far.beginPath(); far.moveTo(-300, Y0); for (let x = -300; x <= 1000; x += 14) far.lineTo(x, Y0 - 90 - 46 * Math.sin(x * 0.006 + 2.4) - 14 * Math.sin(x * 0.021)); far.lineTo(1000, Y0); far.fill(); poly(far, [[96, Y0 - 60], [96, 520], [120, 470], [120, 400], [128, 340], [136, 400], [136, 470], [230, 500], [250, 560], [250, Y0 - 60]]); far.fill(); mirror(far, (c) => { c.fillStyle = '#000'; c.beginPath(); c.moveTo(-300, Y0); for (let x = -300; x <= 1000; x += 14) c.lineTo(x, Y0 - 90 - 46 * Math.sin(x * 0.006 + 2.4) - 14 * Math.sin(x * 0.021)); c.lineTo(1000, Y0); c.fill(); }, 1, t);
  mid.fillStyle = '#000'; yard(mid, open, t); dead(mid, above, t, 0, (x, y, k) => { const [sx, sy] = toScreen(cam, [x, y]); ember(glow, sx, sy, 7, GRAVE, 0.9 * seg(k, 0.6, 1), 1.5); });
  mirror(mid, (c) => { yard(c, open, t); dead(c, below, t); }, 1, t); dead(spare, below, t, 0, (x, y, k) => { const [sx, sy] = toScreen(cam, [x + 5 * Math.sin(t * 3 + x), 2 * Y0 - y]); ember(glow, sx, sy, 8, GRAVE, 0.95 * seg(k, 0.6, 1), 1.6); });
  if (t > burst) { const P = []; STONES.forEach(([x], i) => { for (let j = 0; j < 6; j++) P.push([x + (rnd(i + j) - 0.5) * 50, Y0 - 30, 7 + 10 * rnd(j)]); }); mid.save(); P.forEach(([x, y, r], i) => { const k = t - burst - 0.09 * Math.floor(i / 6); if (k > 0 && k < 1.2) { const a = -PI / 2 + (rnd(i) - 0.5) * 1.8, v = 330 * (0.5 + rnd(i + 3)); mid.beginPath(); mid.arc(x + Math.cos(a) * v * k, Math.min(Y0, y + Math.sin(a) * v * k + 460 * k * k), r * 0.7, 0, 7); mid.fill(); } }); mid.restore(); }
  // (rings where the rain falls)
  glow.save(); glow.globalCompositeOperation = 'lighter'; glow.lineWidth = 1.5; for (let i = 0; i < 22; i++) { const q = (t * 1.3 + rnd(i)) % 1, n = Math.floor(t * 1.3 + rnd(i)), x = 720 * rnd(i * 3 + n), y = Y0 + 40 + 480 * rnd(i * 5 + n); glow.strokeStyle = `rgba(120,220,160,${0.26 * (1 - q)})`; glow.beginPath(); glow.ellipse(x, y, 40 * q, 9 * q, 0, 0, 7); glow.stroke(); } glow.restore();
  nearRaw.fillStyle = '#000'; for (const [x, s] of [[-6, 1.5], [716, 1.4]]) { nearRaw.save(); nearRaw.translate(x, 1330); nearRaw.scale(s, s); for (let i = 0; i < 9; i++) { nearRaw.save(); nearRaw.rotate((i - 4) * 0.13 + 0.05 * Math.sin(t * 1.7 + i)); nearRaw.beginPath(); nearRaw.ellipse(0, -110, 5, 130 + 40 * rnd(i), 0, 0, 7); nearRaw.fill(); nearRaw.restore(); } nearRaw.restore(); }
  return 9;
}
/** The march, the frost, and what is under the ice; he breaks through. */
function crown(t, G, A) {
  const crash = 10.55, ice = seg(t, 6.7, 8.6), up = back(seg(t, crash, 11.5)); const shake = jolt(t, crash, 1, 4); const cam = [360, lerp(lerp(690, 800, io(seg(t, 7.8, 9.6))), 620, io(seg(t, crash, 11.5))), lerp(lerp(1, 1.06, io(seg(t, 6.4, 10))), 1, io(seg(t, crash, 11.4))) + 0.06 * io(seg(t, 12, 15.4))]; world(t, G, A, cam, ice);
  // (frost out over the water from the middle)
  G.uGrow = [360, Y0 + 90, 760 * out(seg(t, 6.9, 9.4)), 0.8]; G.uGrow2 = [80, 200, 300 * seg(t, 8, 11), 0.6]; G.uFlash = 0.1 * jolt(t, crash, 1, 5); G.uFlashCol = [0.6, 0.85, 1]; G.uLight2I *= 1 - 0.45 * seg(t, 9.6, 10.4);
  const walk = 118 * (t - 6.0) - 60, kneel = seg(t, 11.9, 12.5); far.fillStyle = '#000'; far.beginPath(); far.moveTo(-300, Y0); for (let x = -300; x <= 1000; x += 14) far.lineTo(x, Y0 - 90 - 46 * Math.sin(x * 0.006 + 2.4) - 14 * Math.sin(x * 0.021)); far.lineTo(1000, Y0); far.fill();
  // (the crown under the ice, then he himself)
  const head = { rot: 0.1 * Math.sin(t * 0.9) - 0.1 * kneel }, lift = back(seg(t, 11.75, 12.25)) * (1 - inn(seg(t, 13.3, 13.5))) + 1.7 * io(seg(t, 12.85, 13.2)) * (1 - inn(seg(t, 13.3, 13.5))), blow = jolt(t, 13.5, 1, 3);
  if (t < crash) { const k = io(seg(t, 8.0, 9.6)), pound = jolt(t, 9.95, 1, 7) + jolt(t, 10.3, 1.3, 7), S = 0.35, fy = lerp(300, 712, k) + 34 * pound; far.save(); far.beginPath(); far.rect(-300, Y0 + 2, 1400, 1300); far.clip(); far.translate(0, 2 * Y0); far.scale(1, -1);
    const m = drawPuppet(far, RIGS.lich, { x: 372, y: fy, scale: S, parts: { head, staff: { rot: -0.05, dy: 90 * pound } } }, t); for (let i = 0; i < 17; i++) lock(far, 282 + i * 11, fy - 26 - 10 * (i % 3), PI / 2 + 0.5 * Math.sin(t * 1.3 + i * 0.5), 150 + 90 * rnd(i), 30, 0.7, t, i, 1); far.restore(); for (const e of RIGS.lich.eyes) { const [sx, sy] = at(m.head, e); ember(glow, sx, sy, 11, COLD, seg(t, 9.2, 9.7), 1.5); } }
  mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-200, Y0 + 2); for (let x = -200; x <= 920; x += 10) mid.lineTo(x, Y0 - 6 - 8 * Math.sin(x * 0.0072 + 0.9)); mid.lineTo(920, Y0 + 2); mid.fill(); if (t < crash) dead(mid, 2, t, walk - 120, (x, y) => { const [sx, sy] = toScreen(cam, [x, y]); ember(glow, sx, sy, 7, ice > 0.5 ? COLD : GRAVE, 0.9, 1.5); });
  for (let i = 0; t < crash && i < 6; i++) { const x = walk - 330 - i * 112; if (x > -100) drawFrame(mid, i % 2 ? img.spear : img.sword, 7, t * 8 + i * 1.3, x, Y0 - 6 - 4 * Math.abs(Math.sin(t * 7 + i)), i % 2 ? 0.94 : 1, false, 0.985); }
  // (the ice cracks where he strikes it)
  const cr = seg(t, 9.95, 10.5); if (cr > 0 && t < crash + 0.3) { glow.save(); glow.globalCompositeOperation = 'lighter'; glow.strokeStyle = `rgba(170,230,255,${0.75 * (1 - seg(t, crash, crash + 0.3))})`; glow.lineWidth = 3; for (let i = 0; i < 11; i++) { let a = 0.1 + i * 0.29, x = 372, y = Y0 + 10; glow.beginPath(); glow.moveTo(x, y); for (let j = 0; j < 8 * cr; j++) { a += (rnd(i * 9 + j) - 0.5) * 0.8; x += Math.cos(a) * 46; y += Math.sin(a) * 52; glow.lineTo(x, Math.max(Y0 + 4, y)); } glow.stroke(); } glow.restore(); }
  if (t >= crash) {
    const y = lerp(1420, Y0 + 12, up), m = drawPuppet(mid, RIGS.lich, { x: 360, y, scale: 0.42, sy: 1 + 0.02 * jolt(t, 11.0, 1), rot: 0.03 * Math.sin(t * 0.8), parts: { head, staff: { rot: 0.1 * (1 - up) - 0.06 * lift + 0.015 * Math.sin(t), dy: -70 * lift }, hand: { rot: -1.0 * lift + 0.1 * Math.sin(t * 2), dx: -60 * lift, dy: -30 * lift }, cloak: { wave: 1.2 + 2 * (1 - seg(t, 11, 12.4)) } } }, t);
    const [fx, fy] = at(m.staff, [885, 150]), fk = seg(t, 11.5, 11.8); if (fk > 0) { for (let i = 0; i < 6; i++) ember(glow, fx + 9 * Math.sin(t * 6 + i * 2), fy - i * 15 * fk, (38 - i * 5) * fk * breath(t * 3, i), COLD, 0.7, 0.75); G.uLight2 = [496, 130]; G.uLight2R = 190; G.uLight2I = 0.9 * fk + 1.4 * blow; G.uRipple = t > 13.5 ? [496, 130, 900 * (t - 13.5), 1.1 * Math.exp(-1.6 * (t - 13.5))] : [0, 0, 0, 0]; }
    for (const e of RIGS.lich.eyes) { const [sx, sy] = at(m.head, e); ember(glow, sx, sy, 9 * (1 + jolt(t, 11.4, 1.4, 5) + 1.5 * blow), COLD, seg(t, 11.3, 11.5), 1.5); } mist(glow, ...at(m.head, [630, 215]), 0.9, t, 2.2);
    // (the hole he made: slabs of ice standing round him; the dead on their knees)
    for (let i = 0; i < 15; i++) { const x = 110 + i * 36 + 14 * rnd(i), g = back(seg(t, crash + 0.02 * Math.abs(i - 7), crash + 0.02 * Math.abs(i - 7) + 0.25)); crystal(clear, x, Y0 + 5, (50 + 120 * rnd(i + 4) * (0.3 + Math.abs(i - 7) / 8)) * g * (1 + 0.45 * back(seg(t, 13.5 + 0.03 * Math.abs(i - 7), 13.8 + 0.03 * Math.abs(i - 7)))), 22 + 16 * rnd(i + 2), (i - 7) * 0.06, 0.88); }
    mid.fillStyle = '#000'; mid.beginPath(); mid.moveTo(-200, Y0 + 2); mid.lineTo(920, Y0 + 2); mid.fill();
    for (const [x, kind, f] of [[36, 1, 0], [118, 0, 0], [612, 0, 1], [694, 1, 1]]) drawFrame(mid, kneel > 0.4 ? (kind ? img.spearFall : img.swordFall) : (kind ? img.spear : img.sword), kneel > 0.4 ? 4 : 7, kneel > 0.4 ? 1 : 6, x, Y0 - 2 + 4 * kneel, 1, !!f, 0.985);
    const P = Array.from({ length: 60 }, (_, i) => [372 + (rnd(i) - 0.5) * 420, Y0 + 10 - 40 * rnd(i + 3), 12 + 24 * rnd(i + 6)]); shards(clear, glow, P, (t - crash) * 0.8, { v: 620, col: [0.6, 0.88, 1], g: 0.45 });
    // (and now the water gives him back the right way: a king, standing, and his dead)
    mirror(far, (c) => { drawPuppet(c, RIGS.lich, { x: 360, y, scale: 0.42, parts: { head, staff: { rot: -0.06 * lift, dy: -70 * lift } } }, t); for (const [x, kind, f] of [[36, 1, 0], [118, 0, 0], [612, 0, 1], [694, 1, 1]]) drawFrame(c, kind ? img.spear : img.sword, 7, 6, x, Y0, 1, !!f, 0.985); }, 0.5, t);
  }
  nearRaw.fillStyle = '#000'; return 8 + 0 * shake;
}
function before(t, P) { const k = jolt(t, 4.18, 10, 5) + jolt(t, 9.95, 9, 7) + jolt(t, 10.3, 12, 7) + jolt(t, 10.55, 22, 4) + jolt(t, 11.9, 8, 6) + jolt(t, 13.5, 16, 5); P.uKick = [k * Math.sin(t * 71), k * Math.cos(t * 59)]; }
play({ length: 15, rigs: RIGS, before, words: { col: '#dff5e6' }, captions: [[['The graves were opened.'], 1.6, 3.7, 4.1], [['From the inside.'], 4.7, 6.7, 7.2]],
  names: [{ name: 'Lich King', under: 'The Frozen Crown', t0: 12.0, t1: 14.6, t2: 15.2, y: 1176, px: 76, col: '#cfeaff', sub: '#a9cfee' }],
  scenes: [[0, 6.4, graves], [6.4, 99, crown]] });
