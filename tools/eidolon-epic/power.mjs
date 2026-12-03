// Bundles tools/eidolon-epic/power.ts with esbuild (as tools/balance.mjs does) and runs it: each Eidolon's strike, the old one against
// EIDOLON-EPIC's shapes, over many fights (docs/notes/eidolon-epic.md).
//
//   node tools/eidolon-epic/power.mjs                  every Eidolon, the default number of fights
//   node tools/eidolon-epic/power.mjs --seeds 4 --only askel,gorm
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { rmSync } from 'node:fs';

const outdir = `out/eidolon-power-${process.pid}`;
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({
  entryPoints: ['tools/eidolon-epic/power.ts'],
  outfile: `${outdir}/power.cjs`,
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'es2023',
  logLevel: 'warning',
  loader: { '.png': 'empty' },
});
const run = spawnSync(process.execPath, [`${outdir}/power.cjs`, ...process.argv.slice(2)], { stdio: 'inherit' });
rmSync(outdir, { recursive: true, force: true });
process.exit(run.status ?? 1);
