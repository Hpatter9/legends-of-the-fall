// FIX-LATE-GAME: the Yokai Mythic runs with a Fox Spirit's decoys as they were, fading, and on a 3 s timer (`decoys.ts`), side by side.
//   node tools/fix-late-game/decoys.mjs [--runs 24] [--who maxed|year]
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';

const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const N = Number(opt('--runs', '24'));
const FROM = Number(opt('--from', '1'));
const who = opt('--who', 'maxed');
const file = 'out/fix-late-game/decoys.cjs';
await esbuild.build({ entryPoints: ['tools/fix-late-game/decoys.ts'], outfile: file, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const play = (way) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [file, way, who, String(FROM), String(FROM + N - 1)], { env: { ...process.env, LIVES: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c ? no(new Error(`${way} stopped: ${c}`)) : ok(JSON.parse(out.trim().split('\n').pop()))));
});
const [old, fade, timer] = await Promise.all(['old', 'fade', 'timer'].map(play));
const say = (name, rows) => {
  const w = rows.flatMap((r) => r.waves);
  console.log(`${name.padEnd(6)} runs cleared ${rows.filter((r) => r.cleared).length}/${rows.length} · waves won ${w.filter((x) => x.won).length}/${w.length} · fights where lives bought time ${w.filter((x) => x.bought).length} · longest ${Math.round(Math.max(...w.map((x) => x.t)) / 1000)} s · mean ${(w.reduce((n, x) => n + x.t, 0) / w.length / 1000).toFixed(1)} s`);
};
console.log(`Yokai Night Parade, Mythic, ${who} save, ${N} runs`);
// (`--stuck`: who stood where each time lives bought time, with the fading on)
if (process.argv.includes('--stuck')) for (const x of fade.flatMap((r) => r.waves).flatMap((x) => x.stuck)) console.log(`  ${x}`);
say('old', old);
say('fade', fade);
say('timer', timer);
// (a run's waves hang on the ones before: the first fight that differs is the change's own, the ones after follow from it)
const differ = (a, b) => a.map((r, i) => ({ run: r.run, at: r.waves.findIndex((w, k) => w.print !== b[i].waves[k]?.print) })).filter((x) => x.at >= 0);
for (const [n, rows] of [['fade', fade], ['timer', timer]]) {
  const d = differ(old, rows);
  console.log(`${n}: ${d.length} of ${N} runs differ from the old${d.length ? `, first at ${d.slice(0, 12).map((x) => `run ${x.run} wave ${x.at + 1}`).join(', ')}` : ''}`);
}
