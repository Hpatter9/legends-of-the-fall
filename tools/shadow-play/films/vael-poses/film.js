// A test sheet: the dragon in one pose a second, before a plain window.
import { play, W, H, PI, sat, lerp, breath, far, mid, glow, img, tex, camAll, toScreen, drawPuppet, drawFrame } from '/kit/engine.js';
import { dragon, bust, FRONT } from '/kit/dragon/dragon.js';
const RIGS = { front: FRONT('front'), lit: FRONT('frontL') };
const POSE = [
  (t) => dragon({ t, r: 78, up: 1, spine: [[232, 400], [300, 450], [356, 570], [330, 690], [400, 800], [520, 880], [600, 980], [520, 1070], [340, 1090], [200, 1040]], wings: { open: 1, lift: 1, size: 5.4, turn: 0.75 }, legs: {}, jaw: 0.1 }),
  (t) => dragon({ t, r: 58, up: 1, spine: [[220, 600], [280, 590], [350, 620], [430, 660], [520, 670], [600, 630], [670, 540], [760, 500]], wings: { open: 1, lift: 0.8, size: 7, sweep: -0.3 }, jaw: 0.9, fire: 1, heat: 1 }),
  (t) => dragon({ t, r: 58, up: 1, spine: [[220, 640], [280, 630], [350, 650], [430, 680], [520, 690], [600, 650], [670, 600], [760, 620]], wings: { open: 1, lift: -0.7, size: 7 }, jaw: 0.3 }),
  (t) => bust([520, 640], [-1, 0.05], [-0.05, -1], 0.5, { t, jaw: 0.9, fire: 1, heat: 0.6 }),
  (t) => dragon({ t, r: 50, up: 1, spine: Array.from({ length: 14 }, (_, i) => { const a = -2.3 + i * 0.52, r = 232 + 9 * i; return [360 + Math.cos(a) * r, 560 + Math.sin(a) * r]; }), wings: { open: 0.1, size: 4 }, jaw: 0 }),
  (t) => { const p = { x: 360, y: 1330, scale: 0.62, parts: { head: { rot: 0.05 }, armL: { rot: -0.1 }, armR: { rot: 0.1 } } }; drawPuppet(mid, RIGS.front, p, t); drawPuppet(glow, RIGS.lit, p, t); },
];
function show(t, G, A) { const cam = [360, 640, 1], M = [360, 560]; Object.assign(G, { uTexA: tex.crystal, uTexB: tex.graveyard, uMix: 0.4, uCam: cam, uPat: 0, uCell: 90, uLead: 2.2, uSat: 0.95, uTint: [0.86, 0.8, 1.14], uPal0: [0.2, 0.16, 0.5], uPal1: [0.44, 0.34, 0.8], uPal2: [0.3, 0.36, 0.74], uPal3: [0.6, 0.34, 0.74], uPalMix: 0.8, uLight: M, uLightR: 420, uLightI: 0.8, uLightCol: [0.86, 0.84, 1], uAmb: 0.34, uDisc: [...M, 250, 1], uDiscCol: [1, 0.98, 1.15] }); Object.assign(A, { uLightS: toScreen(cam, M), uHaze: 0.7, uShaft: 0.6, uFarTint: [0.06, 0.05, 0.14] }); camAll(cam); POSE[Math.floor(t)](t); mid.fillStyle = '#000'; mid.fillRect(0, 1160, 720, 200); return 7; }
play({ length: 6, fps: 24, rigs: RIGS, scenes: [[0, 99, show]] });
