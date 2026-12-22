// FIX-LATE-GAME, part 4: bundles tools/fix-late-game/play-sim.ts with esbuild and runs it: the late game played in the simulation
// (docs/notes/fix-late-game-play.md).
//
//   node tools/fix-late-game/play-sim.mjs [--armies] [--road] [--far] [--daily] [--auto] [--seeds 2] [--days 24] [--max 400]
//   (no part named: all of them)
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';

const outdir = 'out/fix-late-game';
await esbuild.build({ entryPoints: ['tools/fix-late-game/play-sim.ts'], outfile: `${outdir}/play-sim.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const run = spawnSync(process.execPath, [`${outdir}/play-sim.cjs`, ...process.argv.slice(2)], { stdio: 'inherit', env: { ...process.env, LIVES: '1' } });
process.exit(run.status ?? 1);
