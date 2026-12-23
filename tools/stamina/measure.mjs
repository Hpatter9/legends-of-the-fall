// STAMINA: what a day meets (docs/notes/stamina.md). Bundles measure.ts and prints its tables.
//   node tools/stamina/measure.mjs            (then `npm run unlock-pace -- --runs <the runs it prints>` for the pace of unlocks)
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
await esbuild.build({ entryPoints: ['tools/stamina/measure.ts'], outfile: 'out/stamina/measure.cjs', bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty' } });
process.exit(spawnSync(process.execPath, ['out/stamina/measure.cjs', ...process.argv.slice(2)], { stdio: 'inherit' }).status ?? 1);
