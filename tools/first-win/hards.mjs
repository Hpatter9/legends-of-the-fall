//   node tools/first-win/hards.mjs [saves, 9] [from level, 7] [to level, 11]        (each save tries the first three armies' Hards)
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
const out = 'out/first-win/hards.cjs';
await esbuild.build({ entryPoints: ['tools/first-win/hards.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const [saves = '9', lo = '7', hi = '11'] = process.argv.slice(2);
const all = (await Promise.all([0, 1, 2, 3].map((i) => new Promise((ok, no) => execFile(process.execPath, [out, String(i), '4', saves, lo, hi], { env: { ...process.env, LIVES: '1', BOT_SPELLS: 'decree' }, maxBuffer: 1e8 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(JSON.parse(so.trim().split('\n').at(-1))))))))).flat();
const table = (name, f) => { const m = new Map(); for (const r of all) { const k = f(r); const x = m.get(k) ?? [0, 0, 0]; x[0]++; x[1] += +r[4]; x[2] += r[5]; m.set(k, x); } console.log(`\n${name}`); for (const [k, [n, w, s]] of [...m].sort((a, b) => (a[0] > b[0] ? 1 : -1))) console.log(`  ${k.padEnd(34)} ${w}/${n} won (${Math.round((100 * w) / n)}%), last wave ${(s / n).toFixed(1)}`); };
table('by the word', (r) => `${r[2]}`); table('by army and word', (r) => `${r[0]} ${r[2]}`); table('by army and level', (r) => `${r[0]} level ${String(r[1]).padStart(2, '0')}`); table('by strength over target', (r) => (Math.floor(r[3] * 10 + 1e-9) / 10).toFixed(1));
if (process.env.JSON) (await import('node:fs')).writeFileSync(process.env.JSON, JSON.stringify(all));
