// FIX-LATE-GAME: how many fights reach the end of their time, by save, army and tier (`timeouts.ts`).
//   node tools/fix-late-game/timeouts.mjs [--who day30,day120,year,maxed] [--runs 8] [--ways base] [--cells yokai:4,ogres:4] [--jobs 3] [--save out/x.json]
import * as esbuild from 'esbuild';
import { spawn } from 'node:child_process';
import { writeFileSync } from 'node:fs';

const opt = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const JOBS = Number(opt('--jobs', '3'));
const file = `out/fix-late-game/timeouts-${process.pid}.cjs`;
await esbuild.build({ entryPoints: ['tools/fix-late-game/timeouts.ts'], outfile: file, bundle: true, platform: 'node', format: 'cjs', target: 'es2023', logLevel: 'warning', loader: { '.png': 'empty', '.webp': 'empty' } });
const play = (way, who, part) => new Promise((ok, no) => {
  const p = spawn(process.execPath, [file, way, who, opt('--runs', '8'), String(part), String(JOBS), opt('--cells', '')], { env: { ...process.env, LIVES: '1' }, stdio: ['ignore', 'pipe', 'inherit'] });
  let out = '';
  p.stdout.on('data', (d) => (out += d));
  p.on('close', (c) => (c ? no(new Error(`${way} ${who} stopped: ${c}`)) : ok(JSON.parse(out.trim().split('\n').pop()))));
});
const all = {};
const TIER = ['Normal', 'Hard', 'Elite', 'Legendary', 'Mythic'];
const mid = (xs) => (xs.length ? [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)] : 0);
const s = (ms) => `${Math.round(ms / 1000)} s`;
export const sum = (rs) => {
  const f = rs.flatMap((r) => r.fights);
  const late = f.filter((x) => x.bought);
  const lost = late.filter((x) => !x.won);
  const off = f.filter((x) => x.offer);
  return { runs: rs.length, cleared: rs.filter((r) => r.cleared).length, fights: f.length, late: late.length, lateWon: late.length - lost.length, runsLate: rs.filter((r) => r.fights.some((x) => x.bought)).length, watch: mid(lost.map((x) => x.after)), watchMax: Math.max(0, ...lost.map((x) => x.after)), offers: off.length, offersWon: off.filter((x) => x.won).length, longest: Math.max(...f.map((x) => x.t)) };
};
const line = (n, x) => `${n.padEnd(30)} cleared ${String(x.cleared).padStart(3)}/${String(x.runs).padEnd(3)} · out of time: ${x.late} of ${x.fights} fights, in ${x.runsLate} runs (${x.lateWon} won after) · lost ones watched ${s(x.watch)} after the last gain, ${s(x.watchMax)} at most · an offer to yield in ${x.offers}, ${x.offersWon} of them won · longest ${s(x.longest)}`;
for (const way of opt('--ways', 'base').split(','))
  for (const who of opt('--who', 'day30,day120,year,maxed').split(',')) {
    const rs = (await Promise.all(Array.from({ length: JOBS }, (_, i) => play(way, who, i)))).flat();
    all[`${way}/${who}`] = rs;
    console.log(line(`${way} · ${who} · all`, sum(rs)));
    const cells = [...new Set(rs.map((r) => r.cell))];
    if (process.argv.includes('--by-cell'))
      for (const c of cells) {
        const x = sum(rs.filter((r) => r.cell === c));
        if (x.late || opt('--cells', '')) console.log(line(`  ${c.split(':')[0]} ${TIER[c.split(':')[1]]}`, x));
      }
  }
if (opt('--save', '')) writeFileSync(opt('--save', ''), JSON.stringify(all));
