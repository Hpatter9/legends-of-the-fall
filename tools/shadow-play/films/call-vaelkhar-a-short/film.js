// CALL-VAELKHAR-A: "Crown of Night". A great lit window, a line of soldiers, their shadows long on the floor before them. He comes in behind them as a man
// would, at a walk, and the panes go out as he passes. The shadows let go of their feet, turn, kneel, and look back at their owners. He lifts one hand, and
// they stand up. The dark rises like water till only two eyes are left; and they close.

import { play, light, top, topGlow, W, H, PI, sat, lerp, seg, io, out, inn, back, rnd, breath, jolt, hump, far, mid, behind, nearRaw, glow, hideBehindMid, img, tex, camAll, toScreen, poly, limb, lock, drawFrame } from '/kit/engine.js';
import { VIOLET, EYE, almond, slits, rimmed } from '/kit/films/call-vaelkhar-a/cast.js';

const PALE = [0.86, 0.76, 1], FLOOR = 842, KNEEL = 1.55, LOOK = 1.98, STAND = 2.86, FLOOD = 3.34;
const MEN = [['knight', 8], ['man', 4], ['knight', 8], ['grunt', 5], ['man', 4], ['knight', 8], ['man', 4]].map(([k, n], i) => ({ k, n, x: 66 + i * 98, s: k === 'knight' ? 0.66 : k === 'man' ? 0.7 : 0.64 }));
const STEPS = [0.34, 0.98, 1.62];
/** How far in he has come (0 to 1): three steps, each a slow lean and a stop. */
const walk = (t) => STEPS.reduce((a, s, i) => a + [0.4, 0.34, 0.26][i] * io(seg(t, s - 0.34, s + 0.12)), 0);
/** The window's own leading: tall lights, each of which goes out at its own time, the nearest to him first. */
const PANE = []; for (let c = 0; c < 6; c++) for (let r = 0; r < 6; r++) PANE.push([c, r, 0.42 + 0.19 * (5 - c) + 0.05 * ((r * 7 + c * 3) % 6)]);
/** One shadow: 0 lying from its owner's feet; `off` let go and away; `turn` 0 to 1 over itself till it kneels, head up; `up` 0 to 1 a giant. */
function shade(m, i, t, o) {
  const im = img[m.k], frame = t * 1.5 + i, giant = o.up, y0 = FLOOR + 8 + 46 * o.off, k = o.turn, kneel = o.kneel * (1 - giant);
  // (lying: its feet at its owner's, its head towards us. Turned: its feet towards us, its head up towards him)
  const flip = Math.cos(k * PI), len = lerp(2.1 * Math.abs(flip), 1.16, k) + 0.01, y = lerp(y0, y0 + 262, k); const x = m.x + (m.x - 360) * lerp(0.16, 0.3, k) * (1 - giant) + (i - 3) * 16 * giant;
  mid.save(); mid.translate(x, lerp(y, 1240 + 60 * (i % 2), giant)); mid.transform(1, 0, (m.x - 360) * -0.0007 * (1 - k), 1, 0, 0); const S = lerp(1.3, 3.5 + 1.5 * rnd(i * 2 + 3), giant), sway = 0.03 * Math.sin(t * 2.2 + i) * giant;
  mid.rotate(sway); mid.scale(S * lerp(1, 1.12, kneel), S * lerp(len, 1, giant) * (flip > 0 ? -1 : 1) * lerp(1, 0.72, kneel)); const q = mid.getTransform(); mid.restore(); rimmed(im, (c, a) => { c.setTransform(q); if (c === mid) c.globalAlpha = lerp(0.93, 1, k); drawFrame(c, a, m.n, frame, 0, 0, m.s, i % 2 === 1, 0.965); }, 0.55 * k * (1 - giant) + 0.8 * giant, giant > 0.3 ? 1.2 : 2.2, giant > 0.3 ? 'rgb(178,110,255)' : 'rgb(172,104,255)'); return (px, py) => { const p = new DOMPoint(px * m.s * (i % 2 ? -1 : 1), py * m.s).matrixTransform(q); return [p.x, p.y]; };
}
const eyes = (at, m, k, r) => slits([-9, 9].map((d) => at(EYE[m.k][0] + d, EYE[m.k][1])), r, k);
function hall(t, G, A) {
  const w = walk(t), step = STEPS.reduce((a, s) => a + jolt(t, s, 1, 5), 0), hold = seg(t, LOOK, LOOK + 0.2), up = back(seg(t, STAND, STAND + 0.42)), blow = jolt(t, STAND + 0.04, 1, 3.4), gone = seg(t, 0.4, 1.7);
  const push = io(seg(t, 1.35, 2.05)) * (1 - io(seg(t, 2.38, 2.7))), cam = [360, lerp(620, 640, io(seg(t, 0, 1.2))) + 215 * push, lerp(1.06, 1, io(seg(t, 0, 1.2))) + 0.42 * push]; const L = [360, lerp(lerp(330, 800, gone), 430, up)];
  Object.assign(G, { uTexA: tex.crystal, uTexB: tex.graveyard, uMix: 0.3, uCam: cam, uPat: 1, uCell: 62, uK: [1, 0.62], uLead: 1.9, uSat: 0.9, uTint: [0.9, 0.84, 1.12], uPal0: [lerp(0.5, 0.42, up), lerp(0.46, 0.1, up), 0.86], uPal1: [lerp(0.76, 0.66, up), lerp(0.72, 0.24, up), 0.98], uPal2: [0.34, 0.24, 0.66], uPal3: [0.62, 0.42, 0.86], uPalMix: 0.76, uLight: L, uLightR: lerp(520, 420, gone), uLightI: lerp(0.95, 0.72, gone) * breath(t) + 0.7 * blow + 0.45 * up - 0.2 * hold * (1 - up), uLightCol: [lerp(0.9, 0.7, gone), lerp(0.88, 0.5, gone), 1], uAmb: 0.24 + 0.2 * blow + 0.22 * up, uRipple: t > STAND ? [360, 800, 1500 * (t - STAND), 1.3 * Math.exp(-2.4 * (t - STAND))] : [0, 0, 0, 0] });
  Object.assign(A, { uLightS: toScreen(cam, L), uHaze: 0.8, uShaft: 0.9, uWK: 1, uW: 0.7 * (1 - hold), uWCol: [0.8, 0.78, 1], uWind: [-0.5, 0.8], uFarTint: [0.07, 0.045, 0.14] }); camAll(cam);
  // (the window: its lights and the stone between; and the floor, where the light lies in long bars)
  behind.fillStyle = 'rgb(3,1,8)'; const X0 = -40, PW = 134, PH = 146, Y0 = -60; for (const [c, r, t0] of PANE) { const k = inn(seg(t, t0, t0 + 0.09)); if (k > 0) { behind.globalAlpha = (r === 5 ? 0.55 : 0.93) * k * (1 - 0.86 * up); behind.fillRect(X0 + c * PW, Y0 + r * PH, PW, PH); behind.globalAlpha = 1; } const fl = jolt(t, t0, 1, 12); if (fl > 0.05 && t > t0) light(glow, X0 + (c + 0.5) * PW, Y0 + (r + 0.5) * PH, 70, PALE, 0.22 * fl, 1); }
  for (let c = 0; c <= 6; c++) behind.fillRect(X0 + c * PW - 7, -300, 14, 1200); for (let r = 1; r < 6; r++) behind.fillRect(-200, Y0 + r * PH - 4, 1200, 8); behind.fillRect(-300, FLOOR - 22, 1400, 26);
  for (let c = 0; c <= 6; c++) { const x = X0 + c * PW; poly(behind, [[x - 6, FLOOR], [x + 6, FLOOR], [360 + (x - 360) * 1.9 + 16, 1500], [360 + (x - 360) * 1.9 - 16, 1500]]); behind.fill(); } { const g = behind.createLinearGradient(0, FLOOR, 0, 1330); g.addColorStop(0, 'rgba(2,0,6,0.1)'); g.addColorStop(1, 'rgba(2,0,6,0.72)'); behind.fillStyle = g; behind.fillRect(-300, FLOOR, 1400, 700); }
  // (him: the whole height of the hall, black; the light in his seams, and his eye)
  const D = 0.425, lift = io(seg(t, 2.36, STAND - 0.06)), dx = lerp(1180, 440, w), dy = FLOOR + 30 + 14 * step - 20 * hump(t, 0.1, 0.34) - 16 * hump(t, 0.7, 0.98), rot = -0.025 * step - 0.05 * lift + 0.012 * Math.sin(t * 1.3); const put = (c, im) => { c.save(); c.beginPath(); c.rect(-600, -900, 2000, 900 + FLOOR - 10); c.clip(); c.translate(dx, dy); c.rotate(rot); c.scale(D, D); c.drawImage(im, -1024, -2048); c.restore(); };
  rimmed(img.dragon, put, 0.95 * seg(t, 0.4, 0.9), 12, 'rgb(176,140,255)', 1);
  // (one hand, lifted: it comes up out of the dark at the right, and opens)
  hideBehindMid(); if (lift > 0) { const hy = lerp(860, 446, lift), op = out(seg(t, 2.5, STAND)), px = 176 + 8 * Math.sin(t * 2), py = hy; const hand = (c, g = 0) => { c.save(); c.beginPath(); c.rect(-300, -300, 1400, 300 + FLOOR - 4); c.clip(); c.fillStyle = '#000'; const L = Math.hypot(120, FLOOR + 30 - hy); limb(c, px + 118, FLOOR + 30, Math.atan2(hy + 40 - FLOOR - 30, -118), L, 150 - g, 82 - g, 0); c.beginPath(); c.ellipse(px, py + 14, 84 - g / 2, 58 - g / 2, 0, 0, 7); c.fill(); for (let f = 0; f < 5; f++) { const q = (f - 2) / 2, a = -PI / 2 + q * lerp(0.5, 0.95, op), bx = px + 66 * q, by = py - 6 + 16 * q * q; const [ex, ey, ea] = limb(c, bx, by, a, 92 - 12 * Math.abs(f - 2), 38 - g / 2, 24 - g / 2, -0.55 * q * op); lock(c, ex, ey, ea, 70, 12 - g / 5, -0.9 * q, 0, 0, 0); } c.restore(); };
    const fk = lift * (0.85 + 0.15 * Math.sin(t * 23)); light(glow, px, py - 90, 230 + 160 * up, VIOLET, 0.55 * fk, 1); light(glow, px, py - 78, 74, [0.86, 0.66, 1], fk, 1); for (let i = 0; i < 9; i++) lock(Object.assign(glow, { fillStyle: 'rgba(190,120,255,0.55)' }), px + (i - 4) * 9, py - 40, -PI / 2 + 0.12 * (i - 4), (90 + 60 * rnd(i)) * fk * (1 + 0.8 * up), 12, 0.6 * Math.sin(t * 9 + i), t, i, 2);
    hand(mid); glow.save(); glow.globalCompositeOperation = 'destination-out'; hand(glow); glow.restore(); }
  glow.save(); glow.globalAlpha = 0.85 + 0.15 * Math.sin(t * 5); put(glow, img.dragonL); glow.globalAlpha = 0.5 * lift; put(glow, img.dragonL); glow.restore(); { const c = Math.cos(rot), s = Math.sin(rot), ax = (945 - 1024) * D, ay = (662 - 2048) * D; light(glow, dx + ax * c - ay * s, dy + ax * s + ay * c, 54 + 34 * step, [1, 0.8, 0.2], 0.2 + 0.1 * lift, 1); }
  // (the soldiers, facing him; they see him, step back, and then see their own feet)
  const fear = seg(t, 0.9, 1.4), seen = io(seg(t, LOOK - 0.1, LOOK + 0.25)); MEN.forEach((m, i) => { const bx = m.x - 5 * fear * Math.sin(t * 31 + i * 2) * 0.35 - 14 * fear; rimmed(img[m.k], (c, a) => { c.translate(bx, FLOOR + 6); c.rotate(-0.1 * fear * (1 - seen) + 0.12 * seen * (i % 2 ? 1 : -1)); drawFrame(c, a, m.n, t * 5 + i, 0, 0, m.s, false, 0.965); }, 0.7 * seg(t, 0.7, 1.3), 2.6, 'rgb(190,170,255)'); });
  // (the shadows)
  const o = (i) => ({ off: io(seg(t, KNEEL - 0.32 + 0.03 * i, KNEEL + 0.1 + 0.03 * i)), turn: io(seg(t, KNEEL + 0.03 * i, KNEEL + 0.42 + 0.03 * i)), kneel: io(seg(t, KNEEL + 0.2, KNEEL + 0.5)), up }); for (const i of [0, 6, 2, 4, 1, 5, 3]) { const m = MEN[i], S = shade(m, i, t, o(i)); eyes(S, m, out(seg(t, LOOK + 0.035 * i, LOOK + 0.16 + 0.035 * i)), lerp(6.5, 17, up) * cam[2]); }

  for (let i = 0; i < 26; i++) { const q = (t * (0.5 + 0.5 * rnd(i)) + rnd(i + 9)) % 1; light(glow, 740 * rnd(i + 2), 1300 - 900 * q, 5 + 6 * rnd(i + 4), VIOLET, 0.5 * seg(t, 1.6, 2.2) * Math.sin(q * PI) * (1 - hold * (1 - up)), 1); }
  flood(t); return 6;
}
/** The dark, come up like water: over the soldiers, over their shadows, over him. Then his eyes. */
function flood(t) {
  const k = seg(t, FLOOD, 4.02); if (k <= 0) return; const y0 = lerp(1330, -90, Math.pow(k, 1.55)); top.save(); top.fillStyle = 'rgb(2,0,5)'; top.beginPath(); top.moveTo(-20, 1400); const wave = (x) => y0 + 26 * Math.sin(x * 0.012 + t * 7) + 13 * Math.sin(x * 0.031 - t * 11) - 60 * Math.exp(-Math.pow((x - 720 * ((t * 0.9) % 1)) / 90, 2)); for (let x = -20; x <= 740; x += 6) top.lineTo(x, wave(x)); top.lineTo(740, 1400); top.fill(); top.restore();
  topGlow.save(); topGlow.globalCompositeOperation = 'destination-out'; topGlow.fillRect(0, 0, 0, 0); topGlow.globalCompositeOperation = 'lighter'; topGlow.lineWidth = 5; topGlow.strokeStyle = 'rgba(150,70,255,0.8)'; topGlow.beginPath(); for (let x = -20; x <= 740; x += 6) topGlow.lineTo(x, wave(x)); topGlow.stroke(); topGlow.lineWidth = 20; topGlow.strokeStyle = 'rgba(120,40,255,0.2)'; topGlow.stroke();
  const shut = io(seg(t, 4.34, 4.6)), op = out(seg(t, 3.72, 3.98)) * (1 - shut); for (const d of [-1, 1]) almond(topGlow, 360 + d * 150, 560, 1.1, d, op, 0.2);
  topGlow.restore();
}
function before(t, P) { const k = STEPS.reduce((a, s) => a + jolt(t, s, 12, 6), 0) + jolt(t, STAND + 0.04, 24, 5) + (t > FLOOD && t < 4 ? 3 : 0); P.uKick = [0.4 * k * Math.sin(t * 73), k * Math.cos(t * 57)]; P.uFade = 1 - out(seg(t, 0, 0.16)); }
play({ length: 4.8, fps: 24, rigs: {}, before, names: [{ name: 'Vaelkhar', under: 'the Dragon King', t0: 3.6, t1: 4.52, t2: 4.74, y: 880, px: 84, col: '#d9b8ff', sub: '#a98ad8' }], scenes: [[0, 99, hall]] });
