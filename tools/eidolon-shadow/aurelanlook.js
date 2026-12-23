// EIDOLON-SHADOW: the lion's own sheet: him walking, running, leaping, roaring, close to, and his face, for looking at (`render.mjs --film aurelanlook-a --still ...`).
import base from './aurelan.js';
import { W, H, PI, lerp, mid, glow, tex, camAll } from './kit.js';
import { beast, face, walk, bound, STAND, RUN, mix, foot } from './lion.js';
const put = (G, C, D, sun) => { Object.assign(G, { uTexA: tex.plains, uCam: [360, 640, 1, 0], uSun: sun, uDawn: D, uCell: 150, uLead: 4, uStar: 1 }); Object.assign(C, { uShaft: 0.3, uHaze: 0.25 }); camAll([360, 640, 1, 0]); mid.fillStyle = '#000'; };
function a(t, G, C) { const n = Math.floor(t + 0.001); put(G, C, 0.55, [360, 700]);
  if (n < 4) { [0, 1, 2].forEach((i) => { const y = 400 + i * 400; mid.fillRect(-50, y, 900, 6); if (n === 0) beast(mid, i, i ? walk(i * 0.25) : STAND, { x: 360, y, s: 2.5, lit: 1, wind: 0.15 }); if (n === 1) beast(mid, i, bound(i * 0.18), { x: 330, y, s: 2.3, lit: 1, wind: 0.9 }); if (n === 2) beast(mid, i, bound(0.54 + i * 0.16), { x: 330, y, s: 2.3, lit: 1, wind: 0.9 }); if (n === 3) beast(mid, i, [{ ...STAND, jaw: 0.75, neck: -0.25, head: -0.12 }, { ...STAND, head: 0.2, neck: 0.2 }, STAND][i], { x: 360, y, s: 2.5, lit: [1, 0.15, 1][i], wind: 0.4, sun: i === 2 ? 1 : 0 }); }); }
  if (n === 4) beast(mid, 1, { ...STAND, jaw: 0.0 }, { x: -60, y: 1500, s: 8, lit: 1, wind: 0.35 });
  if (n === 5) beast(mid, 1, { ...STAND, jaw: 0.8, neck: -0.2, head: -0.15 }, { x: -60, y: 1500, s: 8, lit: 1, wind: 0.6 });
  if (n === 6) face(mid, 1, { x: 360, y: 640, s: 2.6 }); if (n === 7) face(mid, 1, { x: 360, y: 640, s: 2.6, jaw: 1, mane: { back: 1 } }); if (n === 10) face(mid, 1, { x: 330, y: 560, s: 2.7, yaw: 0.55 }); if (n === 11) face(mid, 1, { x: 330, y: 540, s: 2.7, yaw: 0.55, jaw: 1, mane: { back: 1 } }); if (n === 8) { face(mid, 1, { x: 360, y: 330, s: 1.7, yaw: 0.6 }); face(mid, 1, { x: 360, y: 950, s: 1.7, yaw: -0.9, open: 0 }); }
  if (n === 9) face(mid, 1, { x: 360, y: 640, s: 2.1, mane: { sun: 1, len: 150, wind: 0.3 } });
}
export default { ...base, glass: 'aurelan', lands: ['plains'], pics: [], ready() {}, films: { a: { total: 12, fadeIn: 0, fadeOut: 0, draw: a, words: [] } } };
