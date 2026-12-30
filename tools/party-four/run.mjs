// Bundles tools/party-four/measure.ts and plays it on every core, each its own share of the saves, then adds the shares up.
//   node tools/party-four/run.mjs [--size 4|5] [--lift 1.2] [--games 60] [--cells orcs:0:1,...] [--lives] [--starter] [--daily [--day 1.1] [--levels 1,30]]
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { availableParallelism, tmpdir } from 'node:os';
import { join } from 'node:path';

const dir = mkdtempSync(join(tmpdir(), 'party-four-'));
await esbuild.build({ entryPoints: ['tools/party-four/measure.ts'], outfile: `${dir}/m.cjs`, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const parts = availableParallelism();
const env = { ...process.env, ...(process.argv.includes('--lives') ? { LIVES: '1' } : {}) };
const got = await Promise.all(Array.from({ length: parts }, (_, i) => new Promise((done, fail) => {
  let out = '';
  const p = spawn(process.execPath, [`${dir}/m.cjs`, ...process.argv.slice(2), '--part', `${i}/${parts}`], { env, stdio: ['ignore', 'pipe', 'inherit'] });
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c ? fail(new Error(`part ${i} stopped (${c})`)) : done(JSON.parse(out))));
})));
rmSync(dir, { recursive: true, force: true });
const all = new Map();
for (const part of got) for (const [k, v] of Object.entries(part)) {
  const a = all.get(k) ?? { n: 0, clear: 0, waves: 0 };
  for (const f of ['n', 'clear', 'waves']) a[f] += v[f];
  all.set(k, a);
}
for (const [k, a] of all) console.log(`${k.padEnd(34)} clear ${((100 * a.clear) / a.n).toFixed(0).padStart(3)}%  waves ${((100 * a.waves) / a.n).toFixed(1).padStart(5)}%  (${a.n})`);
