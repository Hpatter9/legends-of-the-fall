// Bundles tools/fix-paid/moves.ts with esbuild and runs it: what each thing that quickens a hero's step really gives on the 100 ms tick
// (docs/notes/fix-paid-moves.md).
//
//   node tools/fix-paid/moves.mjs [--steps 300] [--even]
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const outdir = 'out/fix-paid-moves'; // (its own folder: it is cleared at the start, and the sweeps keep their results in out/fix-paid)
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({ entryPoints: ['tools/fix-paid/moves.ts'], outfile: `${outdir}/moves.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/moves.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
process.exit(run.status ?? 1);
