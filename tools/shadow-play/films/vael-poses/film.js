// The dragon himself, to be looked at: six ways of standing, flying and looking, one a second.
import { play, PI, breath, mid, glow, tex, camAll, toScreen, light } from '/kit/engine.js';
import { beast, camera, render, lay } from '/kit/dragon/body.js';

const G0 = (t, G, A, S, R) => { const cam = [360, 640, 1]; Object.assign(G, { uTexA: tex.crystal, uTexB: tex.crystal, uCam: cam, uPat: 0, uCell: 92, uLead: 2.4, uSat: 0.95, uTint: [0.72, 0.7, 1.1], uPal0: [0.1, 0.14, 0.42], uPal1: [0.2, 0.22, 0.6], uPal2: [0.32, 0.2, 0.6], uPal3: [0.14, 0.32, 0.56], uPalMix: 0.8, uLight: S, uLightR: 480, uLightI: 0.75 * breath(t), uLightCol: [0.8, 0.86, 1], uAmb: 0.24, uDisc: [...S, R, 1], uDiscCol: [1, 1, 1.12] }); Object.assign(A, { uLightS: toScreen(cam, S), uHaze: 0.7, uShaft: 0.8, uWK: 6, uW: 0.2, uWCol: [0.7, 0.76, 1] }); camAll(cam); };
const FLY = [[-3.6, 1.9, 0], [-2.7, 1.75, 0], [-1.6, 1.0, 0], [-0.4, 0.45, 0], [1.2, 0.3, 0], [2.9, 0.1, 0.1], [4.6, -0.3, 0.4], [6.4, -0.6, 0.8], [8.2, -0.1, 1.0], [9.8, 0.9, 0.8]];
const STAND = [[0, 7.0, 3.0], [0, 6.7, 1.7], [0, 5.6, 0.7], [0, 4.0, 0.7], [0, 2.4, 0.1], [0, 0.9, -1.2], [0.7, -0.6, -2.8], [2.6, -1.4, -3.2], [4.8, -1.5, -2.0], [6.4, -1.3, 0.2]], SUP = [[0, 0.7, -0.7], [0, 0.6, -0.8], [0, 0.3, -1], [0, 0.4, -1], [0, 0.6, -0.8], [0, 0.9, -0.4], [0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]];
const PLANT = { hindAt: [[2.0, -1.7, 1.6], [-2.0, -1.7, 1.6]], fore: [1.0, -1.3, -1.5], grip: 0.35, footUp: [0, 1, 0], toes: [0, 0, 1] };
const POSE = [
  // three quarter
  (t) => [{ spine: STAND, ups: SUP, look: [-0.35, -0.3, 1], headUp: [0, 1, 0.3], jaw: 0.14, wings: { open: 0.95, lift: 0.35, bend: -0.2, curl: 0.2, sweep: 0.62 }, legs: PLANT }, { eye: [-10, 0.6, 15], at: [0, 5.0, 0], fov: 60 }, { key: [-0.7, 0.6, 0.7] }],
  // side
  (t) => [{ spine: FLY, look: [-1, -0.12, 0.06], jaw: 0.25, wings: { open: 0.95, lift: 0.95, curl: 0.35 }, legs: { fore: [0.3, -1.0, -0.9], hind: [0.2, -1.0, -1.3], grip: 0.55 } }, { eye: [1.6, 0.6, 26], at: [1.6, 2.0, 0], fov: 46 }, {}],
  // the wings open, from the front
  (t) => [{ spine: STAND, ups: SUP, look: [0, -0.2, 1], headUp: [0, 1, 0.2], jaw: 0.5, chest: 1, wings: { open: 1, lift: 0.2, bend: 0.05, curl: -0.15, sweep: 0.72 }, legs: PLANT }, { eye: [0, -0.4, 20], at: [0, 5.2, 0], fov: 62 }, { heat: 0.8 }],
  // from below, over us
  (t) => [{ spine: FLY.map(([x, y, z]) => [z * 0.6, y * 0.6, -x]), look: [0, -0.45, 1], headUp: [0, 1, 0.4], jaw: 0.35, wings: { open: 1, lift: 0.12, bend: -0.1, curl: 0.25 }, legs: { fore: [0.6, -1.2, -0.6], hind: [0.5, -1.0, -1.2], grip: 0.6 } }, { eye: [1.6, -9.5, 11], at: [0, 0.4, 0], fov: 54 }, { heat: 0.7, key: [-0.5, -0.4, 0.8] }],
  // the head, near
  (t) => [{ spine: STAND, ups: SUP, look: [-0.75, -0.25, 1], headUp: [0, 1, 0.3], jaw: 0.45, wings: { open: 0.6, lift: 0.8 }, legs: PLANT }, { eye: [-2.4, 6.0, 9.6], at: [-0.3, 6.4, 2.6], fov: 44 }, { heat: 0.8, key: [-0.8, 0.6, 0.5] }],
  // the head from the side
  (t) => [{ spine: FLY, look: [-1, -0.15, 0.1], jaw: 0.0, wings: { open: 0.95, lift: 0.95 }, legs: { grip: 0.55 } }, { eye: [-5.4, 1.6, 9.0], at: [-3.6, 2.0, 0], fov: 42 }, {}],
];
const SUNS = [[430, 330, 170], [330, 420, 210], [360, 330, 200], [360, 360, 170], [470, 420, 260], [330, 470, 260]];
function stand(t, G, A) { const i = Math.min(5, Math.floor(t)), [p, c, l] = POSE[i](t), S = SUNS[i]; G0(t, G, A, S.slice(0, 2), S[2]); beast({ t, ...p }); const cam = camera(c); render(cam, { t, back: [S[0], S[1], 330, 1.1], ...l }); lay(mid, glow); if (i === 0 || i === 2) { mid.fillStyle = '#000'; for (const c of [mid, glow]) { c.save(); if (c === glow) c.globalCompositeOperation = 'destination-out'; const y = cam.to([0, -1.75, 1.6])[1]; c.beginPath(); c.moveTo(-50, 1400); for (let x = -50; x <= 770; x += 10) c.lineTo(x, y + 12 + 16 * Math.sin(x * 0.012) + 9 * Math.sin(x * 0.05)); c.lineTo(770, 1400); c.fill(); c.restore(); } } return 7; }
play({ length: 6, fps: 24, scenes: [[0, 99, stand]] });
