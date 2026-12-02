// Bundles tools/king-first/stand-seeds.ts with esbuild and runs it (see there).
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';

const outdir = `out/kf-stand-seeds-${process.pid}`;
await esbuild.build({ entryPoints: ['tools/king-first/stand-seeds.ts'], outfile: `${outdir}/stand-seeds.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/stand-seeds.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(run.status ?? 1);
