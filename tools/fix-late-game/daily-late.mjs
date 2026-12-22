// FIX-LATE-GAME: the daily's clear rate by save and by its foes' strength (`daily-late.ts`).
//   node tools/fix-late-game/daily-late.mjs [--who new,day30,year,maxed] [--dates 60] [--x 1,1.2] [--jobs 2] [--themes]
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';

const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const JOBS = Number(opt('--jobs', '2'));
const file = `out/fix-late-game/daily-late-${process.pid}.cjs`;
await esbuild.build({ entryPoints: ['tools/fix-late-game/daily-late.ts'], outfile: file, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const play = (who, i) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [file, who, opt('--dates', '60'), opt('--x', '1'), String(i), String(JOBS)], { env: { ...process.env, LIVES: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c ? no(new Error(`${who} stopped: ${c}`)) : ok(JSON.parse(out.trim().split('\n').pop()))));
});
for (const who of opt('--who', 'new,day30,year,maxed').split(',')) {
  const rs = (await Promise.all(Array.from({ length: JOBS }, (_, i) => play(who, i)))).flat();
  for (const x of opt('--x', '1').split(',').map(Number)) {
    const r = rs.filter((y) => y.x === x);
    const won = r.filter((y) => y.cleared);
    console.log(`${who.padEnd(7)} foes x${x.toFixed(2)}: cleared ${won.length}/${r.length} (${Math.round((100 * won.length) / r.length)}%) · foes' strength ${(r.reduce((n, y) => n + y.scale, 0) / r.length).toFixed(1)} · the day's five level ${(r.reduce((n, y) => n + y.level, 0) / r.length).toFixed(0)} · fell at ${r.filter((y) => !y.cleared).map((y) => y.at).sort((a, b) => a - b).join(' ') || '-'}`);
    if (process.argv.includes('--themes')) {
      const by = {};
      for (const y of r) (by[y.theme] ??= []).push(y.cleared);
      console.log('   ' + Object.entries(by).map(([k, v]) => `${k} ${v.filter(Boolean).length}/${v.length}`).join(' · '));
    }
  }
}
