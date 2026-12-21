// Bundles test/*.test.ts and runs them with Node's built-in test runner.
//
//   npm test               every file
//   npm test -- battle     only the files whose names contain one of these words
import * as esbuild from 'esbuild';
import { spawnSync } from 'node:child_process';
import { readdirSync, rmSync } from 'node:fs';

const wanted = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const all = readdirSync('test').filter((f) => f.endsWith('.test.ts'));
const names = wanted.length ? all.filter((f) => wanted.some((w) => f.includes(w))) : all;
if (!names.length) {
  console.error(`No test file matches ${wanted.join(', ')}`);
  process.exit(1);
}
const outdir = 'out/test';
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({
  entryPoints: names.map((f) => `test/${f}`),
  outdir,
  outExtension: { '.js': '.cjs' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'es2023',
  logLevel: 'warning',
  loader: { '.png': 'empty', '.webp': 'empty' },
});
// (TEST-SPLIT: the slowest files first, so none of them is left running alone at the end; the rest in their own order)
const SLOW = ['hero-balance.test.ts', 'hero-balance-ultimates.test.ts', 'difficulty.test.ts', 'stats-blow.test.ts', 'spells-identity.test.ts', 'daily.test.ts', 'foes.test.ts', 'armies.test.ts'];
const late = (f) => (SLOW.includes(f) ? SLOW.indexOf(f) : SLOW.length);
const files = [...names].sort((a, b) => late(a) - late(b)).map((f) => `${outdir}/${f.replace(/\.ts$/, '.cjs')}`);
const run = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(run.status ?? 1);
