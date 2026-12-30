// Bundles measure.ts and plays the chapel's 27 trios and the three groups before it, shared out among the cores.
//   node tools/dark-chapel/measure.mjs [saves a trio, 30]
import * as esbuild from 'esbuild';
import { execFile } from 'node:child_process';
import { availableParallelism } from 'node:os';
const build = (entry, outfile) => esbuild.build({ entryPoints: [entry], outfile, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const out = 'out/dark-chapel/measure.cjs';
await build('tools/dark-chapel/measure.ts', out);
await build('src/sim/starter.ts', 'out/dark-chapel/starter.cjs');
const { CHAPEL_ROWS, FIXED_PACKS } = (await import('../../out/dark-chapel/starter.cjs')).default;
const saves = process.argv[2] ?? '30';
const [a, b, c] = CHAPEL_ROWS.map((r) => r.heroes);
const trios = a.flatMap((x) => b.flatMap((y) => c.map((z) => `${x},${y},${z}`)));
const groups = FIXED_PACKS.map((p) => p.heroes.join());
const all = [...trios, ...groups];
const n = availableParallelism();
const parts = Array.from({ length: n }, (_, i) => all.filter((_, j) => j % n === i)).filter((p) => p.length);
const rows = (await Promise.all(parts.map((p) => new Promise((ok, no) => execFile(process.execPath, [out, saves, ...p], { env: { ...process.env, LIVES: '1', BOT_SPELLS: process.env.BOT_SPELLS ?? 'tower' }, maxBuffer: 1e8 }, (e, so, se) => (e ? no(new Error(se || e.message)) : ok(JSON.parse(so.trim().split('\n').at(-1))))))))).flat();
const isGroup = (r) => groups.includes(r.trio.replaceAll(' ', ','));
const show = (r) => console.log(`${r.trio.padEnd(36)} first try: wave ${r.first.toFixed(1).padStart(4)}, won ${`${Math.round(r.atOnce * 100)}%`.padStart(4)}   tries ${r.tries.toFixed(2)}${r.never ? `   never in 8: ${r.never}` : ''}`);
console.log('The groups before:');
rows.filter(isGroup).forEach(show);
const mine = rows.filter((r) => !isGroup(r)).sort((x, y) => x.tries - y.tries);
console.log('\nThe chapel, easiest first:');
mine.forEach(show);
const mean = (l, f) => l.reduce((s, r) => s + f(r), 0) / l.length;
console.log(`\nmean: chapel wave ${mean(mine, (r) => r.first).toFixed(1)}, ${mean(mine, (r) => r.tries).toFixed(2)} tries; groups wave ${mean(rows.filter(isGroup), (r) => r.first).toFixed(1)}, ${mean(rows.filter(isGroup), (r) => r.tries).toFixed(2)} tries`);
for (const row of CHAPEL_ROWS) for (const k of row.heroes) console.log(`${k.padEnd(12)} ${mean(mine.filter((r) => r.trio.split(' ').includes(k)), (r) => r.tries).toFixed(2)} tries`);
