// HERO-WINDOWS: every hero's class, read from the game's own rules, for leads.py.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import * as esbuild from 'esbuild';
mkdirSync('out', { recursive: true });
const loader = Object.fromEntries(['.png', '.webp', '.opus', '.css', '.mp4', '.woff2'].map((x) => [x, 'empty']));
esbuild.buildSync({ stdin: { contents: "export { classOf } from './src/sim/armyWeakness'; export { ALL_HEROES } from './src/sim/units';", resolveDir: '.', loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: 'out/hero-windows-classes.cjs', logLevel: 'error', loader });
const d = createRequire(import.meta.url)('../../out/hero-windows-classes.cjs');
console.log(JSON.stringify(Object.fromEntries(d.ALL_HEROES.map((k) => [k, d.classOf(k)]))));
