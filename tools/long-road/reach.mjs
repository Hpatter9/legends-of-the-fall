// Bundles tools/long-road/reach.ts with esbuild and runs it: how far a bot gets on the Long Road (docs/notes/long-road-1.md).
//
//   node tools/long-road/reach.mjs [--levels 10,20,30,40,60] [--castles none,half,maxed] [--saves 6] [--tries 4] [--talents] [--start 0.5] [--early 2.3] [--knee 5] [--late 1.1]
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const outdir = `out/long-road-${process.pid}`; // (its own folder, so two can run side by side)
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({ entryPoints: ['tools/long-road/reach.ts'], outfile: `${outdir}/reach.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/reach.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(run.status ?? 1);
