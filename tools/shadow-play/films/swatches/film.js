// The kit's swatches: `python3 tools/shadow-play/make.py look swatches 0.5,1.5,2.5,...` shows each glass, growth and weather by its number.
import { play, mid, far, glow, img, tex, camAll, ground, fire, banner, toScreen } from '/kit/engine.js';

const S = [
  ['0 shards, warped; embers', 'warcamp', { uPat: 0, uWarp: 90, uK: [1, 0.5], uTint: [1.2, 0.7, 0.45] }, { uWK: 3, uW: 0.7, uWCol: [1, 0.5, 0.15] }],
  ['1 diamonds; rain', 'graveyard', { uPat: 1, uCell: 52, uK: [1, 0.7], uTint: [0.6, 1.1, 0.8] }, { uWK: 2, uW: 0.8, uWCol: [0.4, 0.6, 0.6], uWind: [0.9, 1] }],
  ['2 courses; sand', 'temple', { uPat: 2, uCell: 74, uK: [1, 1.8] }, { uWK: 5, uW: 0.8, uWCol: [0.8, 0.6, 0.35], uWind: [1, 0] }],
  ['3 scales; leaves', 'autumn', { uPat: 3, uCell: 62 }, { uWK: 4, uW: 0.6, uWCol: [1, 0.5, 0.15], uWind: [1.6, 0.9] }],
  ['3 scales, 3 rings: waves', 'shrine', { uPat: 3, uCell: 78, uRings: 3 }, { uWK: 4, uW: 0.5, uWCol: [1, 0.6, 0.75] }],
  ['4 hexagons; snow', 'forge', { uPat: 4, uCell: 58 }, { uWK: 1, uW: 0.6 }],
  ['5 a web', 'graveyard', { uPat: 5, uCell: 84, uPatC: [360, 420] }, {}],
  ['6 a maze', 'temple', { uPat: 6, uCell: 64, uLead: 5 }, {}],
  ['0 cut; frost', 'snow', { uPat: 0, uFacet: 1, uK: [1, 0.46], uGrow: [360, 600, 420, 0.95] }, { uWK: 1, uW: 0.5 }],
  ['1 moss; fireflies', 'forest', { uPat: 1, uGrowKind: 1, uGrowCol: [0.12, 0.3, 0.06], uGrow: [100, 900, 700, 1] }, { uWK: 6, uW: 0.7, uWCol: [0.7, 1, 0.3] }],
  ['4 glowing cracks', 'volcano', { uPat: 4, uGrowKind: 2, uGrowCol: [1, 0.4, 0.08], uGrow: [360, 1000, 620, 1] }, { uWK: 3, uW: 0.6, uWCol: [1, 0.4, 0.1] }],
  ['0 panes fallen out', 'warcamp', { uPat: 0, uHole: [420, 380, 380, 0.7], uHoleCol: [0.16, 0.2, 0.4] }, {}],
  ['0 dead panes, cracked', 'volcano', { uPat: 0, uDark: [0, -1, -520, 0.6] }, {}],
  ['1 stars', 'graveyard', { uPat: 1, uCell: 34, uTint: [0.35, 0.5, 1.1], uStars: 1, uAmb: 0.12 }, {}],
  ['3 northern light', 'snow', { uPat: 3, uTint: [0.5, 0.6, 1], uAurora: 0.9, uAmb: 0.1 }, {}],
  ['2 saddle bars; two panes mixed', 'warcamp', { uPat: 2, uBars: 236, uMix: 0.5, B: 'snow' }, {}],
];
function swatch(t, G, A) {
  const [, land, g, a] = S[Math.min(S.length - 1, Math.floor(t))], cam = [360, 640, 1]; Object.assign(G, { uTexA: tex[land], uTexB: tex[g.B ?? land], uCam: cam }, g); Object.assign(A, a, { uLightS: toScreen(cam, G.uLight) }); camAll(cam);
  ground(far, 940, 40, 2); ground(mid, 1040, 16, 1); mid.drawImage(img.keep, 260, 850, 200, 212); banner(mid, 560, 1050, 260, 110, 70, t); fire(glow, 130, 1050, 90, t);
}
play({ length: 16, scenes: [[0, 99, swatch]], captions: S.map(([s], i) => [[s], i + 0.02, i + 0.97, i + 1]), words: { pace: 0.001 } });
