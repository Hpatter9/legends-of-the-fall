// EIDOLON-CALLS 3: Gorm's three attacks told as films (docs/notes/eidolon-calls-3.md).
import { Stage, STAND, titan, head, T, S, I, chain, RY } from './titan.js';
import { PI, sat, lerp, seg, io, out, inn, sm, rnd, key, far, mid, near, glow, tex, img, halo } from './kit.js';
let st;
const DAY = { uSun: [0.35, 0.75, -0.9], uSunCol: [1.0, 0.74, 0.40], uKey: [-0.5, 0.5, 0.8], uKeyCol: [0.16, 0.17, 0.19], uAmb: [0.05, 0.05, 0.06] };
function sheet(t, G, C) {
  G.uTexA = tex.volcano; const v0 = Math.floor(t + 1e-6);
  const views = [ { eye: [0, 5.5, 30], at: [0, 6.0, 0], fov: 30 }, { eye: [15, 2.0, 15], at: [0, 6.2, 0], fov: 38 }, { eye: [0, 0.6, 13], at: [0, 7.2, 0], fov: 66 }, { eye: [0.7, 8.6, 6.4], at: [0, 9.0, 1.2], fov: 32 }, { eye: [2, 6, 28], at: [0, 6.6, 0], fov: 36 }, { eye: [-3.5, 2.6, 10], at: [-3.1, 2.4, 1.6], fov: 32 }][v0];
  st.begin(views); const pose = v0 === 4 ? { L: [3.0, 12, 1.0], R: [-2.8, 12.2, 1.0], curlL: 0.95, curlR: 0.95, chest: [-0.1, 0, 0], head: [-0.1, 0, 0], jaw: 1 } : v0 === 5 ? { curlR: 0.1, Rh: [-0.3, 0, 0] } : {}; titan(st, I, pose); st.end(t, DAY); st.lay(mid, glow);
}
export default {
  glass: 'gorm', lands: ['volcano', 'autumn', 'forge'], pics: [], ink: '255,226,170', G0: { uCell: 132, uLead: 6.5, uTint: [1.2, 1.1, 0.9], uLight: [360, 420], uLightR: 420, uLightI: 1.2, uAmb: 0.35, uLightCol: [1, 0.8, 0.5], uCoal: 0, uGrind: 0, uQuake: 0, uDawn: 1, uGround: 1000 },
  ready() { st = new Stage(); },
  films: { sheet: { total: 6, fadeIn: 0, fadeOut: 0, draw: sheet, words: [] } },
};
