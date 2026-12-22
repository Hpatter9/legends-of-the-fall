// Bundles secondHour.ts, runs it over four processes, and says where the saves stall.
//   node tools/first-win/secondHour.mjs [saves, 60]        (SHOW=1: every save's runs, a line each)
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
const out = 'out/first-win/second-hour.cjs';
await esbuild.build({ entryPoints: ['tools/first-win/secondHour.ts'], outfile: out, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const saves = process.argv[2] ?? '60'; const N = Number(process.env.PROCS ?? 4);
const all = (await Promise.all(Array.from({ length: N }, (_, i) => new Promise((ok, no) => execFile(process.execPath, [out, String(i), String(N), saves], { env: { ...process.env, LIVES: '1', BOT_SPELLS: 'decree' }, maxBuffer: 1e8 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(so.trim().split('\n').filter((l) => l.startsWith('{')).map((l) => JSON.parse(l))))))))).flat().sort((a, b) => a.save - b.save);
const probes = all.flatMap((r) => r.runs.filter((x) => x.probe));
for (const r of all) r.runs = r.runs.filter((x) => !x.probe);
if (probes.length) {
  const table = (name, f) => { const m = new Map(); for (const x of probes) { const k = f(x); const o = m.get(k) ?? [0, 0, 0]; o[0]++; o[1] += +x.cleared; o[2] += x.won; m.set(k, o); } console.log(`the second army tried, by ${name}: ${[...m].sort((a, b) => (a[0] > b[0] ? 1 : -1)).map(([k, [n, w, s]]) => `${k}: ${Math.round((100 * w) / n)}% of ${n} (wave ${(s / n).toFixed(0)})`).join(' · ')}`); };
  const two = (n) => String(Math.floor(n / 2) * 2).padStart(2, '0');
  table('the party\'s average level', (x) => two(x.lv)); table('its three best heroes\' level', (x) => two(x.top3)); table('the estimate, strength over target', (x) => (Math.floor(x.ratio * 5) / 5).toFixed(1)); table('Mage Tower level', (x) => x.tower); table('runs won before', (x) => String(x.tries).padStart(2, '0'));
  table('tower and best three', (x) => `${x.tower ? 'tower' : 'no tower'} ${two(x.top3)}`);
}
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN; }; const p90 = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length * 0.9)]; };
const at = (r, army) => r.runs.findIndex((x) => x.army === army && x.tier === 0 && x.cleared);
const mins = (r, a, b) => r.runs.slice(a, b + 1).reduce((n, x) => n + x.min, 0);
for (const [name, army] of [['the first army', 'orcs'], ['the second army', 'undead'], ['the third army', ARMY3()]]) { const w = all.filter((r) => at(r, army) >= 0); console.log(`${name} (${army}): beaten by ${w.length} of ${all.length}, on run ${med(w.map((r) => at(r, army) + 1))} (nine in ten by ${p90(w.map((r) => at(r, army) + 1))}), after ${med(w.map((r) => mins(r, 0, at(r, army)))).toFixed(0)} minutes of fighting`); }
function ARMY3() { const c = {}; for (const r of all) for (const x of r.runs) if (x.army !== 'orcs' && x.army !== 'undead') c[x.army] = (c[x.army] ?? 0) + 1; return Object.entries(c).sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'none'; }
const by = new Map();
for (const r of all) for (const x of r.runs) { const k = `${x.army} tier ${x.tier}${x.young ? ' (a newcomer)' : ''}, called ${x.label}`; const o = by.get(k) ?? { n: 0, won: 0, waves: 0, lv: 0, min: 0 }; o.n++; o.won += +x.cleared; o.waves += x.won; o.lv += x.lv; o.min += x.min; by.set(k, o); }
for (const [k, o] of by) console.log(`${k.padEnd(52)} ${String(o.n).padStart(4)} runs, ${Math.round((100 * o.won) / o.n)}% won, last wave ${(o.waves / o.n).toFixed(1)}, level ${(o.lv / o.n).toFixed(1)}, ${(o.min / o.n).toFixed(1)} min`);
const streaks = all.map((r) => { let best = 0, cur = 0, where = ''; for (const x of r.runs) { cur = x.cleared ? 0 : cur + 1; if (cur > best) { best = cur; where = x.army; } } return [best, where]; });
console.log(`the longest run of losses in a row: median ${med(streaks.map((x) => x[0]))}, nine in ten ${p90(streaks.map((x) => x[0]))}; where: ${JSON.stringify(streaks.reduce((c, [n, w]) => (n ? ((c[w] = (c[w] ?? 0) + 1), c) : c), {}))}`);
if (process.env.SHOW) for (const r of all) console.log(`${r.save}: ${r.runs.map((x) => `${x.army.slice(0, 4)}${x.tier}@${x.lv}${x.cleared ? '✓' : `x${x.won}`}`).join(' ')}`);
