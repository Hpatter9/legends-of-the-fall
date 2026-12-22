import { BLOW_EVEN, save, wear } from './lib';
import { fight, stepBattle } from '../../../../../src/sim/battle';
import { armyRun, startStage, type Run } from '../../../../../src/sim/run';
import { autoDeploy, autoRound } from '../../../../../src/sim/autoplay';
import { HEROES } from '../../../../../src/sim/units';
const m = save();
const N = Number(process.argv[2] ?? 100); const F = (process.argv[3] ?? '3').split(',').map(Number);
const WHO = (process.argv[4] ?? 'knight,archer').split(',');
const LV = Number(process.argv[5] ?? 3);
function one(seed: number, f: number, runes: boolean): { won: boolean; t: number } {
  const run = armyRun(seed, 'beasts', HEROES); run.gold += 3000; autoRound(run, m, false);
  if (runes) for (const h of WHO) wear(run, h, 'gale', LV);
  const b = startStage(run); autoDeploy(b, run, m);
  for (const u of b.units) if (u.side === 'foe') { u.maxHp = u.hp = Math.round(u.hp * f); u.power = (u.power ?? 1) * f; }
  fight(b);
  while (b.phase === 'fight') stepBattle(b);
  return { won: b.phase === 'won', t: b.t };
}
for (const f of F) {
  const row: string[] = ['foes x' + f];
  for (const [name, even, runes] of [['no rune', false, false], ['Gale before', false, true], ['Gale after', true, true]] as const) {
    BLOW_EVEN.on = even;
    let w = 0, t = 0;
    for (let s = 1; s <= N; s++) { const r = one(1000 + s, f, runes); if (r.won) w++; t += r.t; }
    row.push(`${name}: ${w}/${N} (${(w / N * 100).toFixed(1)}%) mean ${(t / N / 1000).toFixed(1)}s`);
  }
  console.log(row.join(' | '));
}
