// EIDOLON-CALLS 4: Aurelan's films (docs/notes/eidolon-calls-4.md). `sheet`: the lion alone, a still a second.
import { loadLion, bones, layMane, drawLion, drawWisps, drawShadow } from './lion.js';
import { camera, onScreen, begin, finish } from './stage.js';
import { loadWorld, sky, makeLand, land, card, dust, mist, pillar, puff } from './world.js';
import { nrm, sub, add, dot, key, sat, seg, lerp, rnd, PI, chain, T, Ry, Rz, Sc, invR } from './m.js';
let flat, hill;
const crag = (x, z) => { const r = Math.hypot(x * 0.9, z), n = Math.sin(x * 2.3 + z * 1.7) * 0.10 + Math.sin(x * 5.1 - z * 4.3) * 0.05 + Math.sin(z * 8.3 + x * 3) * 0.025; const a = Math.atan2(z, x), k = 1 + 0.16 * Math.sin(a * 5 + 1) + 0.09 * Math.sin(a * 11); const e = 2.75 * Math.exp(-Math.pow(r / (0.98 * k), 2.6)), top = e < 2.2 ? e : 2.2 + 0.10 * (1 - Math.exp(-(e - 2.2) / 0.10)), st = top + 0.055 * Math.sin(top * 15 + a * 2) * sat(top) * sat((2.25 - top) * 6); return st + 0.35 * Math.exp(-Math.pow(r / 1.6, 4)) + n * (0.5 + 1.1 * sat(r * 1.4 - 0.7) * Math.exp(-r * 0.5) - 0.42 * (1 - sat(r - 0.4))) - 0.13 * Math.max(-4, x); };
export async function ready() { await loadLion(); await loadWorld(); flat = makeLand((x, z) => 0.015 * Math.sin(x * 2.1) * Math.sin(z * 1.7), [2, 0]); hill = makeLand(crag, [3, 0], 60, 300); }
const DAWN = { top: [0.010, 0.016, 0.062], low: [0.105, 0.030, 0.058], fog: [0.036, 0.016, 0.028], sunK: [1.0, 0.52, 0.20], sunC: [3.4, 1.9, 0.78], sky: [0.26, 0.36, 0.95], gnd: [0.20, 0.09, 0.09], rose: [0.55, 0.32, 0.36] };
const SHEET = [
  // side; three quarters; the face; running; roaring; the mane at rest and blown
  { cam: [[-0.16, 0.62, 8.3], [-0.16, 0.72, 0], 0.56], sun: [-0.62, 0.42, -0.72], p: { feet: { fl: { x: 0.10 }, fr: { x: -0.10 }, hl: { x: -0.06 }, hr: { x: 0.13 } }, neck: [0.02, 0], head: [-0.06, 0], tail: [0.1, 0.7, 0] }, m: { wind: [-0.25, 0, 0], lift: 0.10 } },
  { cam: [[4.1, 0.75, 3.7], [0.14, 0.72, 0], 0.50], sun: [-0.72, 0.38, -0.50], p: { feet: { fl: { x: 0.16 }, fr: { x: -0.12 }, hl: { x: -0.10 }, hr: { x: 0.14 } }, neck: [0.02, -0.10], head: [-0.10, -0.22], tail: [0.2, 0.7, 0] }, m: { wind: [-0.2, 0, 0.1], lift: 0.12 } },
  { cam: [[3.4, 1.02, 0.0], [0.7, 1.02, 0], 0.42], sun: [-0.86, 0.30, -0.30], p: { neck: [0, 0], head: [-0.05, 0] }, m: { wind: [0, 0, 0], lift: 0.06 } },
  { cam: [[3.4, 0.42, 6.2], [0.12, 0.82, 0], 0.60], sun: [-0.70, 0.34, -0.62], p: { body: { y: 0.16, pitch: 0.10 }, spine: -0.16, chest: 0.05, neck: [-0.22, 0], head: [-0.02, 0], jaw: 0.10, feet: { fl: { x: 0.62, y: 0.42, past: 1.0, paw: 0.8 }, fr: { x: 0.44, y: 0.26, past: 0.8, paw: 0.5 }, hl: { x: -0.42, y: 0.22, past: -1.0, paw: -1.2 }, hr: { x: -0.30, y: 0.12, past: -0.8, paw: -1.0 } }, tail: [1.6, 0.1, 0] }, m: { wind: [-2.4, 0.25, 0], lift: 0.18, curl: 0.34 } },
  { cam: [[3.3, 0.78, 2.4], [0.56, 1.06, 0], 0.46], sun: [-0.76, 0.36, -0.52], p: { chest: 0.06, neck: [0.06, -0.1], head: [0.10, -0.25], jaw: 0.72, tail: [0.6, 0.6, 0] }, m: { wind: [-1.0, 0.5, -0.4], lift: 0.42, curl: 0.34 }, throat: 1.4 },
  { cam: [[1.3, 1.0, 4.0], [0.52, 0.92, 0], 0.50], sun: [-0.62, 0.42, -0.72], p: { head: [-0.08, 0.0] }, m: { wind: [0, 0, 0], lift: 0.02, curl: 0.12 } },
  { cam: [[1.3, 1.0, 4.0], [0.40, 0.96, 0], 0.50], sun: [-0.62, 0.42, -0.72], p: { head: [0.02, 0.0] }, m: { wind: [-2.6, 0.7, 0], lift: 0.45, curl: 0.42 } },
  // (stalking, low)
  { cam: [[4.4, 0.42, 2.3], [0.22, 0.60, 0.1], 0.46], sun: [-0.80, 0.30, -0.42], p: { body: { y: -0.15, pitch: -0.04 }, neck: [-0.30, -0.12], head: [0.12, -0.16], feet: { fl: { x: 0.24 }, fr: { x: -0.20, y: 0.07, past: -0.5, paw: -0.5 }, hl: { x: -0.16 }, hr: { x: 0.18 } }, tail: [0.35, 0.5, 0.3] }, m: { wind: [-0.4, 0.05, 0], lift: 0.12 } },
];
function sheet(t) {
  draw(SHEET[Math.min(SHEET.length - 1, Math.floor(t + 0.001))], t);
}
function draw(K, t) {
  const cam = camera(...K.cam), sun = nrm(K.sun), E = DAWN, env = { ...cam, sun, ...E }, tt = 3.1 + t, M = bones(K.p); layMane(M, tt, K.m);
  begin(); sky(cam, sun, E, tt); land(flat, cam, sun, E, tt, { at: [0.45, 0.9, 0] }); drawShadow(M, env, 0.02, 0.75); drawLion(M, tt, env, { throat: K.throat ?? 0, open: K.p.jaw ?? 0 }); drawWisps(M, tt, env); const s = onScreen(cam, add(cam.eye, sun, 60)); finish({ t, sunAt: s, rays: 0.16, bloom: 0.09 });
}
const FACE = [[[2.6, 1.10, 0], [0.8, 1.09, 0], 0.34], [[2.3, 1.12, 1.2], [0.8, 1.08, 0], 0.32], [[1.1, 1.14, 2.4], [0.86, 1.08, 0], 0.34], [[2.2, 1.0, 1.3], [0.8, 1.08, 0], 0.36]];
function faces(t) { const i = Math.min(3, Math.floor(t + 0.001)); draw({ cam: FACE[i], sun: [-0.80, 0.40, -0.45], p: { jaw: i === 3 ? 0.74 : 0, head: [i === 3 ? 0.08 : 0, 0], neck: [0, 0] }, m: { wind: [-0.4, 0.1, 0], lift: 0.1 }, throat: i === 3 ? 1 : 0 }, 3 + i); }
const CLAY = [[[0, 0.62, 6.4], [0, 0.62, 0], 0.62], [[4.4, 0.8, 4.4], [0.05, 0.62, 0], 0.55], [[1.0, 1.10, 3.0], [0.86, 1.10, 0], 0.26], [[4.0, 1.10, 0], [0.8, 1.09, 0], 0.20], [[3.2, 1.35, 2.0], [0.84, 1.10, 0], 0.22], [[2.6, 1.05, 2.4], [0.84, 1.06, 0], 0.27]];
function clay(t) { const i = Math.min(CLAY.length - 1, Math.floor(t + 0.001)), cam = camera(...CLAY[i]), env = { ...cam, sun: nrm([0.5, 0.8, 0.6]), ...DAWN }, open = i === 5 ? 0.72 : 0, M = bones({ ...SHEET[i % 2].p, head: [0, 0], neck: [0, 0], jaw: open }); begin(); drawLion(M, 0, env, { clay: true, coat: false, mane: false, open }); finish({ rays: 0, bloom: 0, t }); }
// ---- the key pictures ------------------------------------------------------------------------------------------------------------------------------------------------
const RUNS = [ // (four moments of his gallop: gathered; driving; stretched; landing)
  { body: { y: 0.02, pitch: -0.10 }, spine: 0.34, chest: -0.10, neck: [-0.05, 0], head: [0.04, 0], feet: { fl: { x: -0.36, y: 0.10, past: -0.7, paw: -0.9 }, fr: { x: -0.24, y: 0.20, past: -0.9, paw: -1.2 }, hl: { x: 0.52, y: 0.02 }, hr: { x: 0.38, y: 0.05 } }, tail: [1.2, 0.2, 0.2] },
  { body: { y: 0.10, pitch: 0.16 }, spine: 0.02, chest: 0.06, neck: [-0.16, 0], head: [-0.04, 0], feet: { fl: { x: 0.34, y: 0.42, past: 0.9, paw: 0.4 }, fr: { x: 0.18, y: 0.34, past: 0.6, paw: 0.0 }, hl: { x: -0.18, y: 0.0, past: -0.35 }, hr: { x: -0.05, y: 0.02, past: -0.3 } }, tail: [1.5, 0.1, 0] },
  SHEET[3].p,
  { body: { y: -0.02, pitch: -0.08 }, spine: -0.04, chest: -0.06, neck: [0.04, 0], head: [-0.02, 0], feet: { fl: { x: 0.30, y: 0.0, past: 0.3 }, fr: { x: 0.02, y: 0.0, past: -0.2 }, hl: { x: -0.10, y: 0.34, past: -0.9, paw: -1.0 }, hr: { x: 0.10, y: 0.30, past: -0.7, paw: -0.8 } }, tail: [1.4, 0.1, -0.2] }];
const FROST = { ...DAWN, top: [0.004, 0.008, 0.034], low: [0.050, 0.022, 0.062], fog: [0.030, 0.016, 0.030], sunK: [1.25, 0.50, 0.15], sunC: [3.6, 1.65, 0.60], sky: [0.22, 0.34, 0.95], rose: [0.20, 0.17, 0.34] };
function firstDawn(t) {
  const cam = camera([4.05, 0.26, 0.80], [0.9, 0.90, 0.06], 0.98, 0.05), sun = nrm([-0.95, 0.17, 0.10]), E = FROST, env = { ...cam, sun, ...E }, M = bones({ ...RUNS[1], pos: [1.0, 0, 0], yaw: -0.14, jaw: 0.40, head: [-0.30, -0.12, 0.05] }); layMane(M, t, { wind: [-1.9, 0.75, 0.25], lift: 0.42, curl: 0.34, tail: [1.5, 0.1, 0.3] });
  begin(); sky(cam, sun, E, t, { dark: 0.35 }); land(flat, cam, sun, E, t, { at: [1.5, 0.9, 0], day: -1.35, frost: 1, fogK: 0.045, glow: 1.3 }); drawShadow(M, { ...env, shade: nrm([-0.95, 0.30, 0.10]) }, 0.02, 0.80);
  for (let i = 0; i < 46; i++) { const x = -5 - 15 * rnd(i), z = (i % 2 ? 1 : -1) * (1.2 + 6 * rnd(i + 40) + (-x) * 0.12), f = sat((-x) / 22); card(cam, ['skeleton', 'orcGrunt', 'boneCaptain', 'hellImp'][i % 4], [x, 0, z], 0.92 + 0.2 * rnd(i + 3), { col: 0.02, rim: [1.1, 0.50, 0.17], side: z > 0 ? 1 : -1, fog: f * 0.6, fogC: [0.36, 0.15, 0.08], flip: z < 0 }); }
  for (let i = 0; i < 5; i++) mist(cam, [-6 - i * 2.4, 0.9 + i * 0.3, (i - 2) * 1.8], 13, 3.6 + i, [0.60, 0.27, 0.11].map((x) => x * 0.22), t, i * 7);
  drawLion(M, t, env, { throat: 0.7, open: 0.4, vein: 1.6 }); drawWisps(M, t, env, { wisp: 0.4 });
  const ax = nrm([-3.15, 0, -0.74]), pr = (n, d, l, h, o) => card(cam, n, [4.05 + ax[0] * d - ax[2] * l, -0.03, 0.80 + ax[2] * d + ax[0] * l], h, { col: 0.05, rim: [1.9, 0.9, 0.32], ...o }); pr('spear', 2.7, -0.95, 0.95, { lean: 0.22 }); pr('banner1', 1.75, 0.60, 0.80, { lean: 0.20, side: 1 }); pr('banner2', 2.35, -0.78, 0.78, { lean: 0.30, flip: true, side: -1 }); pr('spear', 1.35, -0.18, 0.40, { lean: -0.66, flip: true }); pr('spear', 1.9, 0.18, 0.44, { lean: 0.55 });
  dust(cam, [1.6, 0.8, 0.2], [3.2, 1.2, 2.2], 700, [1.3, 0.70, 0.27], t, [0.10, 0.03, 0]); mist(cam, [2.3, 0.10, 0.2], 5, 0.7, [0.07, 0.05, 0.07], t, 40); finish({ t, sunAt: onScreen(cam, add(cam.eye, sun, 60)), rays: 0.26, bloom: 0.085, rayLen: 0.85 });
}
const STORM = { ...DAWN, top: [0.010, 0.016, 0.070], low: [0.085, 0.026, 0.055], fog: [0.030, 0.016, 0.028], sunK: [1.15, 0.44, 0.13], sunC: [3.2, 1.5, 0.55], sky: [0.26, 0.34, 0.85], cl: [0.012, 0.016, 0.040], clLit: [0.30, 0.13, 0.12] };
function prideOfTheSun(t) {
  const cam = camera([9.8, 0.55, 0.10], [0, 1.95, 0.0], 0.90, 0), sun = nrm([-0.86, 0.50, -0.10]), E = STORM, env = { ...cam, sun, ...E }, y = crag(0.1, 0) - 0.15; begin(); sky(cam, sun, E, t, { cloud: 1, brk: 1, dark: 0.5 }); land(hill, cam, sun, E, t, { at: [0.6, y + 0.9, 0], fogK: 0.035, glow: 1.6, base: [0.036, 0.030, 0.036], wet: 0.10 }); const beam = [1.5, 0.86, 0.38]; for (const [z, w, k, sd] of [[-1.6, 1.3, 0.10, 1], [1.7, 1.6, 0.12, 5], [-3.6, 1.2, 0.08, 9], [3.9, 1.4, 0.07, 14]]) pillar(cam, [-3, 0, z], w, 11, beam.map((x) => x * k), t, sd);
  // (the pride, made of light, down both sides of the crag)
  const PR = []; for (let i = 0; i < 24; i++) { const s = i % 2 ? 1 : -1, u = (i >> 1) / 12, x = lerp(-2.6, 5.4, Math.pow(u, 0.9)) + 0.5 * rnd(i + 70), z = s * (lerp(1.55, 0.86, u) + 0.75 * rnd(i + 5) * (1 - u * 0.7)); PR.push([x, z, i]); } PR.sort((a, b) => a[0] - b[0]);
  for (const [x, z, i] of PR) { const s = 0.58 + 0.14 * rnd(i), M = bones({ ...RUNS[i % 4], pos: [x, crag(x, z), z], yaw: 0.10 * (z > 0 ? -1 : 1), s, jaw: i % 3 ? 0.05 : 0.4 }); layMane(M, t + i, { wind: [-2.2, 0.5, 0], lift: 0.4, curl: 0.34 }); const e2 = { ...env, sunC: [2, 1.3, 0.6] }, near = x > 3; drawLion(M, t + i, e2, { solid: 0.75, tint: i % 5 === 0 ? [1.5, 0.30, 0.26] : [1.7, 0.66, 0.17], few: near ? 0.5 : 0.2, vein: 1.6, hot: 1.15 }); drawWisps(M, t + i, e2, { wisp: 0.45 }); }
  const M = bones({ pos: [0.10, y, 0], yaw: -0.34, s: 1.30, body: { pitch: 0.05 }, chest: 0.04, neck: [0.02, 0.05], head: [-0.06, 0.05], jaw: 0.74, feet: { fl: { x: 0.10 }, fr: { x: -0.06 }, hl: { x: 0.16 }, hr: { x: 0.02 } } }); layMane(M, t, { wind: [-1.0, 0.9, -0.7], lift: 0.55, curl: 0.36, grow: 1.12, tail: [1.1, 0.4, 0.3] }); drawLion(M, t, env, { throat: 1.3, open: 0.74, vein: 1.8 }); drawWisps(M, t, env, { wisp: 0.5 });
  dust(cam, [3.5, 1.2, 0], [4.5, 2, 3], 900, [1.1, 0.6, 0.24], t, [0.12, 0.05, 0]); for (let i = 0; i < 4; i++) mist(cam, [4.6, 0.15, (i - 1.5) * 1.5], 3.4, 1.0, [0.14, 0.065, 0.032], t, i * 11);
const hr = (n, d, z, h, o) => { const x = 9.8 - d; card(cam, n, [x, -1.10, 0.10 + z], h, { col: 0.012, rim: [1.0, 0.38, 0.10], ...o }); }; hr('archer', 3.5, -0.62, 0.98, { side: -1 }); hr('wizard', 3.5, 0.62, 1.04, { side: 1 }); hr('knight', 3.0, -0.27, 0.98, { side: 1 }); hr('samurai', 3.0, 0.24, 0.96, { side: -1, flip: true }); finish({ t, sunAt: onScreen(cam, add(cam.eye, sun, 60)), rays: 0.17, bloom: 0.085, rayLen: 0.8 });
}
const HEAVEN = { ...DAWN, top: [0.010, 0.015, 0.045], low: [0.045, 0.034, 0.066], fog: [0.030, 0.026, 0.050], sunK: [0.8, 0.45, 0.22], sunC: [1.6, 1.0, 0.5], sky: [0.26, 0.34, 0.80], cl: [0.016, 0.021, 0.050], clLit: [0.17, 0.14, 0.24] };
function handOfHeaven(t) {
  const cam = camera([18, 2.5, 0.0], [0, 6.9, 0.0], 0.96, 0), sun = nrm([-0.45, 0.82, -0.25]), E = HEAVEN, env = { ...cam, sun, ...E }; begin(); sky(cam, sun, E, t, { cloud: 1.25, dark: 0.55, pane: 4 });
  const SC = 13.5, px = -1.9, pz = -2.1, LIT = [0.62, 0.36, 0.27], SHD = [0.012, 0.014, 0.040], KL = [0.30, 0.17, 0.17], KS = [0.010, 0.013, 0.036];
  for (let i = 0; i < 9; i++) puff(cam, [-22, 9 + 10 * rnd(i), (i - 4) * 5], 20, 12, KL, KS, t, i * 5, 0.9);
  const M = bones({ pos: [-12.5, -0.9, 0.2], s: SC, yaw: 0.0, neck: [-0.20, 0], head: [-0.34, 0.0], jaw: 0.16, feet: { fl: { x: 0.44, y: 0.066 }, fr: { x: -0.25, y: 0.30 }, hl: {}, hr: {} } }); layMane(M, t * 0.5, { wind: [-0.5, 0.35, 0], lift: 0.42, curl: 0.42, grow: 1.35 });
  land(flat, cam, sun, E, t, { at: [px, 2, pz], fogK: 0.020, glow: 0.4, base: [0.040, 0.036, 0.044], lamp: [px + 0.6, pz, 3.6, 1.5] });
  const men = []; for (let i = 0; i < 620; i++) { const x = -24 + 36 * rnd(i), z = (rnd(i + 900) - 0.5) * (30 + 0.2 * x); if (Math.hypot(x - px - 0.5, z - pz) < 1.9 || x > 15) continue; men.push([x, z, i]); } men.sort((a, b) => a[0] - b[0]);
  for (const [k, w, h, sd] of [[0.20, 3.6, 17, 3], [0.12, 6.5, 17, 8]]) pillar(cam, [px, 0, pz], w, h, [1.0, 0.55, 0.23].map((x) => x * k), t, sd);
  drawLion(M, t, { ...env, sunC: [1.4, 0.8, 0.4] }, { storm: 1, long: 1.7, tail: false, litC: LIT, shadeC: SHD, open: 0.15, throat: 0.8, vein: 3.2, hot: 0.60 }); drawWisps(M, t * 0.5, env, { wisp: 0.30, wide: 2.0 });
  for (const [x, y, z, w, h, sd, al] of [[-7.5, 4.6, 2.4, 11, 8, 1, 1], [-6.0, 2.4, 3.6, 9, 6, 7, 1], [-7.8, 6.6, 5.8, 9, 7, 3, 1], [-7.6, 6.6, -6.4, 8, 7, 12, 1], [-9.6, 2.4, -4.4, 9, 6, 9, 1], [-8.2, 8.0, 0.8, 9, 4.2, 15, 0.75]]) puff(cam, [x, y, z], w, h, KL, KS, t, sd, al);
  for (const [x, z, i] of men) { const d = Math.hypot(x - px - 0.6, z - pz), l = 1 / (0.35 + d * d * 0.05); card(cam, ['skeleton', 'orcGrunt', 'boneCaptain', 'orcWarlord', 'hellImp'][i % 5], [x, 0, z], 0.80 + 0.22 * rnd(i + 3), { col: 0.03 + 0.05 * l, rim: [0.80, 0.40, 0.16].map((v) => v * Math.min(1.6, l)), side: z > pz ? 1 : -1, fog: sat((8 - x) / 60), fogC: E.fog, flip: z > pz, gold: sat(1.5 - d * 0.42) }); }
  for (let i = 0; i < 7; i++) card(cam, i % 2 ? 'banner1' : 'banner2', [-6 + 2.6 * i, 0, (rnd(i + 2) - 0.5) * 12], 2.0, { col: 0.05, lean: (rnd(i) - 0.5) * 0.2, rim: [0.4, 0.2, 0.1], flip: i % 3 === 0 }); mist(cam, [px + 1.5, 0.5, pz], 8, 2.0, [0.20, 0.11, 0.05], t, 3); dust(cam, [px + 2, 3, pz], [4, 3.4, 4], 700, [1.0, 0.58, 0.25], t, [0, 0.05, 0]);
  finish({ t, sunAt: onScreen(cam, [px, 9, pz]), rays: 0.14, bloom: 0.08, rayLen: 0.7 });
}
const KEYS = [firstDawn, prideOfTheSun, handOfHeaven];
export const FILMS = { keys: { total: 3, draw: (t) => KEYS[Math.min(2, Math.floor(t + 0.001))](4.2 + t) }, faces: { total: 4, draw: faces }, clay: { total: CLAY.length, draw: clay }, sheet: { total: SHEET.length, draw: sheet } };
