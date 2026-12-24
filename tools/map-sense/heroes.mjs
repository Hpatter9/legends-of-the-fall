// Bundles tools/map-sense/heroes.ts with esbuild (as tools/balance.mjs does) and runs it:
//   node tools/map-sense/heroes.mjs [level] [stage]
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';
const outdir = `out/map-sense-${process.pid}`;
await esbuild.build({ entryPoints: ['tools/map-sense/heroes.ts'], outfile: `${outdir}/heroes.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/heroes.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
rmSync(outdir, { recursive: true, force: true });
process.exit(run.status ?? 1);
