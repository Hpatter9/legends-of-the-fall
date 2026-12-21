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
// (TEST-SPLIT: the slowest files first, so none of them is left running alone at the end. `node --test` runs its files in the order of their
// names, whatever order they are given in, so these are built under names that come first)
const SLOW = ['hero-balance', 'hero-balance-ultimates', 'difficulty', 'armies', 'spells-identity', 'stats-blow', 'foes', 'daily'];
const built = (f) => {
  const at = SLOW.indexOf(f.replace('.test.ts', ''));
  return `${at < 0 ? '' : `0${at}-`}${f.replace(/\.ts$/, '')}`;
};
rmSync(outdir, { recursive: true, force: true });
await esbuild.build({
  entryPoints: names.map((f) => ({ in: `test/${f}`, out: built(f) })),
  outdir,
  outExtension: { '.js': '.cjs' },
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'es2023',
  logLevel: 'warning',
  loader: { '.png': 'empty', '.webp': 'empty' },
});
const files = names.map((f) => `${outdir}/${built(f)}.cjs`);
const run = spawnSync(process.execPath, ['--test', ...files], { stdio: 'inherit' });
process.exit(run.status ?? 1);
