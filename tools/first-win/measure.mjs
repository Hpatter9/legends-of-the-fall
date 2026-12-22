// Bundles measure.ts and runs it, a starter band to a process, side by side.
//   node tools/first-win/measure.mjs [saves a band, 40]
// (BOT_SPELLS=1: the bot casts, as after the Mage Tower; FIRST_TRY=1: the first-try winner, level 7; GROW=8: and the Undead Legion
//  after up to eight more Orc runs)
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
const out = 'out/first-win/measure.cjs';
await esbuild.build({ entryPoints: ['tools/first-win/measure.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const saves = process.argv[2] ?? '40';
const one = (i) => new Promise((ok, no) => execFile(process.execPath, [out, String(i), saves], { env: { ...process.env, LIVES: '1', BOT_SPELLS: process.env.BOT_SPELLS ?? 'decree' }, maxBuffer: 1e8 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(JSON.parse(so.trim().split('\n').at(-1))))));
const all = await Promise.all([0, 1, 2].map(one));
const pct = (a, b) => `${Math.round((100 * a) / Math.max(1, b))}%`;
for (const r of all) if (r.at.n) console.log(`${r.pack}: ${r.at.n} of ${r.saves} saves won the first army, ${(r.tries / r.saves).toFixed(1)} tries; then level ${(r.at.lv / r.at.n).toFixed(1)}, stars 1/2/3: ${r.at.stars.slice(1).join('/')}, ${Math.round(r.at.crowns / r.at.n)} crowns, ${(r.at.stones / r.at.n).toFixed(1)} ravens; the camp points: ${r.points.map(([k, n]) => `${k} x${n}`).join(', ')}`);
const keys = [...new Set(all.flatMap((r) => r.rows.map(([k]) => k)))];
console.log(`\n${'fight'.padEnd(46)}${all.map((r) => r.pack.padEnd(15)).join('')}all    mean wave  open  called`);
for (const k of keys) {
  const rs = all.map((r) => new Map(r.rows).get(k) ?? { n: 0, won: 0, waves: 0, open: 0, label: [] }); const sum = (f) => rs.reduce((n, r) => n + f(r), 0); const lab = {};
  for (const r of rs) for (const [l, n] of r.label) lab[l] = (lab[l] ?? 0) + n;
  console.log(k.padEnd(46) + rs.map((r) => pct(r.won, r.n).padEnd(15)).join('') + `${pct(sum((r) => r.won), sum((r) => r.n))} of ${sum((r) => r.n)}`.padEnd(12) + (sum((r) => r.waves) / sum((r) => r.n)).toFixed(1).padEnd(7) + pct(sum((r) => r.open), sum((r) => r.n)).padEnd(6) + JSON.stringify(lab));
}
