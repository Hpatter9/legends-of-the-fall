// Bundles tools/fix-paid/pow.ts with esbuild and runs it: what each talent's `pow` really gives (docs/notes/fix-paid-pow-table.md).
//
//   node tools/fix-paid/pow.mjs
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const outdir = 'out/fix-paid-pow'; // (its own folder: it is cleared at the start, and the sweeps keep their results in out/fix-paid)
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({ entryPoints: ['tools/fix-paid/pow.ts'], outfile: `${outdir}/pow.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/pow.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(run.status ?? 1);
