//   node tools/first-win/daily.mjs [days, 112]
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
const out = 'out/first-win/daily.cjs';
await esbuild.build({ entryPoints: ['tools/first-win/daily.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const days = process.argv[2] ?? '112';
const all = (await Promise.all([0, 1, 2, 3].map((i) => new Promise((ok, no) => execFile(process.execPath, [out, String(i), '4', days], { env: { ...process.env, LIVES: '1', BOT_SPELLS: process.env.BOT_SPELLS ?? 'decree' }, maxBuffer: 1e8 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(JSON.parse(so.trim().split('\n').at(-1))))))))).flat();
for (const r of all) r[5] = `${r[1]} + ${r[2]}`;
if (process.env.JSON) (await import('node:fs')).writeFileSync(process.env.JSON, JSON.stringify(all));
const by = (i) => { const m = new Map(); for (const r of all) { const x = m.get(r[i]) ?? [0, 0]; x[0]++; x[1] += +r[4]; m.set(r[i], x); } return [...m].sort((a, b) => a[1][1] / a[1][0] - b[1][1] / b[1][0]); };
console.log(`${all.filter((r) => r[4]).length} of ${all.length} won`);
for (const [name, i] of [['by theme', 1], ['by boss', 2], ['by theme and boss', 5]]) console.log(`${name}: ${by(i).map(([k, [n, w]]) => `${k} ${w}/${n}`).join(' · ')}`);
const dates = by(0); console.log(`days: ${dates.filter(([, [n, w]]) => w === n).length} won by all three bands, ${dates.filter(([, [n, w]]) => w > 0 && w < n).length} by some, ${dates.filter(([, [, w]]) => !w).length} by none`);
