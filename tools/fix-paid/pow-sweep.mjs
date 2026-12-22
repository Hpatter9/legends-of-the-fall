// Bundles tools/fix-paid/pow-sweep.ts, plays it on every core and prints the heroes whose place moves (docs/notes/fix-paid-pow.md).
//   node tools/fix-paid/pow-sweep.mjs [--jobs 4] [--all] and pow-sweep.ts's own arguments
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';
const args = process.argv.slice(2);
const jobs = args.includes('--jobs') ? Number(args[args.indexOf('--jobs') + 1]) : 4;
const js = `out/fix-paid/pow-sweep-${process.pid}.cjs`;
await esbuild.build({ entryPoints: ['tools/fix-paid/pow-sweep.ts'], outfile: js, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const parts = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise((ok, bad) => {
  const p = spawn(process.execPath, [js, ...args, '--part', `${i}/${jobs}`], { stdio: ['ignore', 'pipe', 'inherit'] });
  let s = '';
  p.stdout.on('data', (d) => (s += d));
  p.on('close', (c) => (c ? bad(new Error(`exit ${c}`)) : ok(JSON.parse(s))));
})));
const table = (k) => {
  if (!parts[0][k]) return null;
  const kinds = Object.keys(parts[0][k].n);
  const win = Object.fromEntries(kinds.map((h) => [h, (100 * parts.reduce((a, p) => a + p[k].w[h], 0)) / Math.max(1, parts.reduce((a, p) => a + p[k].n[h], 0))]));
  const avg = kinds.reduce((a, h) => a + win[h], 0) / kinds.length;
  return { avg, lift: Object.fromEntries(kinds.map((h) => [h, win[h] - avg])) };
};
const [off, on] = [table('off'), table('on')];
console.log(`average: ${off ? `${off.avg.toFixed(1)}% off, ` : ''}${on.avg.toFixed(1)}% on; ± about ${(200 * Math.sqrt(0.25 / ((parts.reduce((a, p) => a + Object.values(p.on.n)[0], 0))))).toFixed(1)} a hero`);
const f = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`;
for (const h of Object.keys(on.lift).sort((a, b) => on.lift[a] - on.lift[b])) if (args.includes('--all') || Math.abs(on.lift[h]) > 6 || (off && Math.abs(off.lift[h]) > 6) || (off && Math.abs(on.lift[h] - off.lift[h]) > 3)) console.log(`${h.padEnd(18)} pow ${String(parts[0].picks[h].toFixed(2)).padEnd(5)} ${off ? `off ${f(off.lift[h]).padStart(6)}  ` : ''}on ${f(on.lift[h]).padStart(6)}`);
