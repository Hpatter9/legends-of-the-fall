// KEEP-MAP: the map's geometry as JSON for the Blender build (tools/keep-map/blender/build.py), read from the game's own rules so the
// renders and the game agree to the pixel: the world frame, the rings' corners, the plots, the keep, the gate at each ring, and the full
// castle's streets (every plot built). Run: node tools/keep-map/geometry.mjs > out/keep-map/geometry.json
import { build } from 'esbuild';
import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('out/keep-map', { recursive: true });
await build({ entryPoints: ['src/keepMapRules.ts'], bundle: true, platform: 'node', format: 'esm', outfile: 'out/keep-map/rules.mjs', logLevel: 'error' });
const R = await import(`${process.cwd()}/out/keep-map/rules.mjs`);
const K = await import(`${process.cwd()}/out/keep-map/rules.mjs`);
void K;
const PLOTS = ['N1', 'NE1', 'SE1', 'SW1', 'NW1', 'N2', 'NE2', 'SE2', 'SW2', 'NW2'];
const full = { plots: Object.fromEntries(PLOTS.map((p, i) => [p, `s${i}`])) };
const paths = R.keepPaths(full);
const out = {
  world: R.WORLD, centre: R.C, rings: R.RINGS, corners: R.CORNERS, walk: R.WALK, keep: R.KEEP_BOX,
  plots: Object.fromEntries(PLOTS.map((p) => [p, R.plotBox(p)])),
  gates: [0, 1, 2].map((r) => R.gateOf({ N: r, NE: r, SE: r, SW: r, NW: r, S: r })),
  ringCorners: [0, 1, 2].map((r) => R.CORNERS.map((a) => R.corner(a, r))),
  paths: { pts: paths.pts, edges: paths.edges, names: paths.names },
};
writeFileSync('out/keep-map/geometry.json', JSON.stringify(out));
console.log('wrote out/keep-map/geometry.json', paths.pts.length, 'street points');
