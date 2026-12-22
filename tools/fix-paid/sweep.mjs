// Bundles tools/fix-paid/sweep.ts and shares its cells and seeds among the cores (docs/notes/fix-paid-moves.md, "The joint sweep").
//   node tools/fix-paid/sweep.mjs --cells 0:0:1,3:1:30 [--runs 400] [--chunk 25] [--out out/fix-paid/sweep.jsonl]
// A cell is army:tier:level. It writes each chunk to --out as it is done, and carries on from what is there, so a stopped sweep loses little.
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

const arg = (n, d) => (process.argv.includes(n) ? process.argv[process.argv.indexOf(n) + 1] : d);
const [runs, chunk, out] = [Number(arg('--runs', 400)), Number(arg('--chunk', 25)), arg('--out', 'out/fix-paid/sweep.jsonl')];
const arms = arg('--arms', 'off,move,blow,both');
mkdirSync('out/fix-paid', { recursive: true });
const js = `out/fix-paid/sweep-${process.pid}.cjs`;
await esbuild.build({ entryPoints: ['tools/fix-paid/sweep.ts'], outfile: js, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const had = existsSync(out) ? readFileSync(out, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
const jobs = [];
// (--start: the first seed, so a second look at a cell plays fights the first look never saw)
const start = Number(arg('--start', 0));
for (let from = start; from < start + runs; from += chunk) for (const cell of arg('--cells', '').split(',')) if (!had.some((h) => h.cell === cell && h.from === from)) jobs.push({ cell, from });
await Promise.all(Array.from({ length: Number(arg('--jobs', 4)) }, async () => {
  for (let j; (j = jobs.shift()); ) {
    const text = await new Promise((ok, bad) => {
      const p = spawn(process.execPath, [js, '--cells', j.cell, '--runs', String(chunk), '--from', String(j.from), '--arms', arms, '--scale', arg('--scale', '1')], { stdio: ['ignore', 'pipe', 'inherit'] });
      let s = '';
      p.stdout.on('data', (d) => (s += d));
      p.on('close', (c) => (c ? bad(new Error(`${j.cell} from ${j.from}: exit ${c}`)) : ok(s)));
    });
    appendFileSync(out, JSON.stringify({ ...j, ...JSON.parse(text) }) + '\n');
  }
}));
// (each cell: the clear rate and the waves won with both off, then what each arm moves the two by, each run against the same run with both
//  off; ± is two standard errors of that)
const all = readFileSync(out, 'utf8').trim().split('\n').map((l) => JSON.parse(l));
const cells = [...new Set(all.map((x) => x.cell))].sort((a, b) => { const [x, y] = [a, b].map((s) => s.split(':').map(Number)); return x[1] - y[1] || x[0] - y[0] || x[2] - y[2]; });
const names = ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic'];
// (what the others are measured against: `off`, or with `--arms tal,pow` the talents as the game ships them)
const base = arms.split(',')[0];
const ks = arms.split(',').slice(1);
console.log(`| Army | Tier | Level | Runs | ${base === 'off' ? 'Both off' : base} | ${ks.join(' | ')} |\n|${' --- |'.repeat(5 + ks.length)}`);
for (const c of cells) {
  const xs = all.filter((x) => x.cell === c);
  const join = (k) => xs.map((x) => x[k]).join('');
  const off = join(base);
  const waves = (k) => xs.flatMap((x) => x[`${k}W`]);
  const offW = waves(base);
  const mean = (v) => v.reduce((a, b) => a + b, 0) / v.length;
  const pair = (v, w, x, dp) => {
    const d = v.map((n, i) => (Number(n) - Number(w[i])) * x);
    const m = mean(d);
    const se = Math.sqrt(d.reduce((a, b) => a + (b - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length);
    return `${m >= 0 ? '+' : ''}${m.toFixed(dp)} ± ${(se * 2).toFixed(dp)}`;
  };
  console.log(`| ${xs[0].army} | ${names[xs[0].t]} | ${xs[0].L} | ${off.length} | ${mean([...off].map((v) => v * 100)).toFixed(1)}%, ${mean(offW).toFixed(2)} waves | ${ks.map((k) => `${pair([...join(k)], [...off], 100, 1)}; ${pair(waves(k), offW, 1, 2)}`).join(' | ')} |`);
}
