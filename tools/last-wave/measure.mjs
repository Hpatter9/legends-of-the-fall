// LAST-WAVE RETRY: what the one more try does to each army's tries (docs/notes/last-wave-retry.md). Bundles measure.ts, runs it over four processes.
//   node tools/last-wave/measure.mjs [saves, 48] [army ids...]
// A fresh player's own first hours are `RETRY=1 node tools/first-win/secondHour.mjs`, beside the same without it.
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
const out = 'out/last-wave/measure.cjs';
await esbuild.build({ entryPoints: ['tools/last-wave/measure.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const [saves = '48', ...ids] = process.argv.slice(2);
const N = Number(process.env.PROCS ?? 4);
const rows = (await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok, no) => execFile(process.execPath, [out, String(i), String(N), saves, ...ids], { env: { ...process.env, LIVES: '1' }, maxBuffer: 1e9 }, (e, s) => (e ? no(e) : ok(s.trim().split('\n').filter(Boolean).map((l) => JSON.parse(l))))))))).flat();
const mean = (a) => a.reduce((x, y) => x + y, 0) / a.length;
console.log('army            level  tries before  after  change  first run cleared, before  after  the try taken  won');
for (const id of [...new Set(rows.map((r) => r.army))]) {
  const of = (retry) => rows.filter((r) => r.army === id && r.retry === retry);
  const [a, b] = [of(false), of(true)];
  const [ta, tb] = [mean(a.map((r) => r.tries)), mean(b.map((r) => r.tries))];
  const taken = b.reduce((n, r) => n + r.taken, 0);
  const pct = (x) => `${Math.round(100 * x)}%`;
  console.log(`${id.split(':')[0].padEnd(16)}${String(a[0].level).padEnd(7)}${ta.toFixed(2).padEnd(14)}${tb.toFixed(2).padEnd(7)}${`${tb <= ta ? '-' : '+'}${pct(Math.abs(1 - tb / ta))}`.padEnd(8)}${pct(mean(a.map((r) => +(r.tries === 1)))).padEnd(27)}${pct(mean(b.map((r) => +(r.tries === 1)))).padEnd(7)}${String(taken).padEnd(15)}${taken ? pct(b.reduce((n, r) => n + r.won, 0) / taken) : '-'}`);
}
