// Every hero's own name, title, class, two lines and strike, read from the game's rules into data.json for the pictures.
import { createRequire } from 'node:module'; import { writeFileSync } from 'node:fs'; import * as esbuild from 'esbuild';
const W = process.env.WORK + '/';
const e = ['.png', '.webp', '.opus', '.css', '.mp4', '.woff2'];
esbuild.buildSync({ stdin: { contents: "export {classOf} from './src/sim/armyWeakness';export {traitById} from './src/sim/traits';export {HERO_NAMES} from './src/sim/heroNames';export {CLASS_SIGIL_ORDER} from './src/classSigilOrder';export {isSecret} from './src/sim/secretHeroes';export {UNITS,ALL_HEROES} from './src/sim/units';export * as meta from './src/sim/meta';export * as skills from './src/sim/abilities'", resolveDir: '.', loader: 'ts' }, bundle: true, platform: 'node', format: 'cjs', outfile: W + 'd.cjs', logLevel: 'error', loader: Object.fromEntries(e.map((x) => [x, 'empty'])) });
const d = createRequire(import.meta.url)(W + 'd.cjs');
const kinds = Object.keys(d.HERO_NAMES);
const info = Object.fromEntries(kinds.map((k) => { const c = d.classOf(k); return [k, { name: d.HERO_NAMES[k].name, title: d.HERO_NAMES[k].title, unit: d.UNITS[k]?.name, role: d.UNITS[k]?.role, cls: c, clsName: d.traitById(c ?? '')?.name, secret: d.isSecret({ unlocked: [], stars: {} }, k), hp: d.UNITS[k]?.hp, atk: d.UNITS[k]?.atk }]; }));
writeFileSync(W + 'data.json', JSON.stringify({ kinds, info, order: d.CLASS_SIGIL_ORDER }));
const by = {}; for (const k of kinds) (by[info[k].cls] ??= []).push(k + (info[k].secret ? '*' : '')); console.log(by, d.CLASS_SIGIL_ORDER, info.knight, JSON.stringify(d.UNITS.knight).slice(0, 900));
